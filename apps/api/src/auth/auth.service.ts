import { randomUUID } from 'node:crypto';
import { Inject, Injectable, HttpStatus } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { and, eq, isNull } from 'drizzle-orm';
import bcrypt from 'bcryptjs';
import { JwtService } from '@nestjs/jwt';
import { ApiErrorCode, UserRole } from '@fuel-carrier/shared-types';
import type { AuthSession } from '@fuel-carrier/shared-types/auth-session';
import { isValidUsername } from '@fuel-carrier/shared-validation/username';
import { DATABASE } from '../database/database.tokens';
import type { Database } from '../database/database.types';
import { admins } from '../database/schema/admins.schema';
import { companyUsers } from '../database/schema/company-users.schema';
import type { JwtPayload } from './auth.types';
import type { AccessTokenClaims } from './access-token.constants';
import { AuthSessionService } from './auth-session.service';
import { AccessTokenService } from './access-token.service';
import { getAuthCookieMaxAgeMs } from './cookie.utils';
import { createApiException } from '../common/exceptions/api.exception';
import { ImageUrlService } from '../uploads/image-url.service';
import { hashPassword } from './password.utils';

@Injectable()
export class AuthService {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    private readonly configService: ConfigService,
    private readonly jwtService: JwtService,
    private readonly accessTokens: AccessTokenService,
    private readonly imageUrls: ImageUrlService,
    private readonly authSessions: AuthSessionService,
  ) {}

  async validateAdminCredentials(
    username: string,
    password: string,
  ): Promise<AuthSession | null> {
    if (!isValidUsername(username)) {
      return null;
    }

    const admin = await this._findLiveAdmin(eq(admins.username, username));
    if (!admin) {
      return null;
    }

    const isValid = await bcrypt.compare(password, admin.passwordHash);
    if (!isValid) {
      return null;
    }

    return {
      userId: admin.userId,
      role: UserRole.INTERNAL_ADMIN,
      username: admin.username,
      firstName: admin.user.firstName,
      lastName: admin.user.lastName,
    };
  }

  async validateCompanyUserCredentials(
    username: string,
    password: string,
  ): Promise<AuthSession | null> {
    if (!isValidUsername(username)) {
      return null;
    }

    const companyUser = await this._findLiveCompanyUser(
      eq(companyUsers.username, username),
    );
    if (!companyUser) {
      return null;
    }

    const isValid = await bcrypt.compare(password, companyUser.passwordHash);
    if (!isValid) {
      return null;
    }

    return this._presentCompanyUserSession(mapCompanyUserSession(companyUser));
  }

  async getAdminSession(userId: string): Promise<AuthSession | null> {
    const admin = await this._findLiveAdmin(eq(admins.userId, userId));
    if (!admin) {
      return null;
    }

    return mapAdminSession(admin);
  }

  async getCompanyUserSession(userId: string): Promise<AuthSession | null> {
    const companyUser = await this._findLiveCompanyUser(
      eq(companyUsers.userId, userId),
    );
    if (!companyUser) {
      return null;
    }

    return this._presentCompanyUserSession(mapCompanyUserSession(companyUser));
  }

  /**
   * Builds the request session from a verified JWT.
   * Company-user authz claims (`companyUserLevel`, `mustChangePassword`,
   * `companyId`, profile) are always reloaded from the DB so demotion /
   * forced password change take effect before JWT expiry (SEC-01).
   * Internal admins are reloaded from the `admins` row. A removed admin
   * loses access immediately, even while the `users` row and `sv` still match.
   * `sv` must match `users.auth_session_version`. A password change bumps
   * that number and ends every token for the account. Logout revokes only
   * the current token's `jti`.
   */
  async resolveSessionFromJwtPayload(
    payload: JwtPayload,
  ): Promise<AuthSession | null> {
    if (await this.isAccessTokenRevoked(payload.jti)) {
      return null;
    }

    const sessionVersion = await this.authSessions.readVersion(payload.sub);
    if (sessionVersion == null || payload.sv !== sessionVersion) {
      return null;
    }

    if (payload.role === UserRole.COMPANY_USER) {
      return this.getCompanyUserSession(payload.sub);
    }

    if (payload.role === UserRole.INTERNAL_ADMIN) {
      return this.getAdminSession(payload.sub);
    }

    return null;
  }

  async changeCompanyUserPassword(
    session: AuthSession,
    currentPassword: string,
    newPassword: string,
  ): Promise<AuthSession> {
    const companyUser = await this._findLiveCompanyUser(
      eq(companyUsers.userId, session.userId),
    );

    if (!companyUser) {
      throw createApiException(
        HttpStatus.NOT_FOUND,
        ApiErrorCode.NOT_FOUND,
        'Company user not found',
      );
    }

    const isValid = await bcrypt.compare(
      currentPassword,
      companyUser.passwordHash,
    );
    if (!isValid) {
      throw createApiException(
        HttpStatus.UNAUTHORIZED,
        ApiErrorCode.UNAUTHORIZED,
        'Current password is incorrect',
      );
    }

    const passwordHash = await hashPassword(newPassword);

    await this.db
      .update(companyUsers)
      .set({ passwordHash, mustChangePassword: false })
      .where(
        and(
          eq(companyUsers.userId, session.userId),
          isNull(companyUsers.deletedAt),
        ),
      );

    await this.authSessions.endAllSessions(session.userId);

    return this._presentCompanyUserSession(
      mapCompanyUserSession({
        ...companyUser,
        mustChangePassword: false,
      }),
    );
  }

  private async _presentCompanyUserSession(
    session: AuthSession,
  ): Promise<AuthSession> {
    return {
      ...session,
      companyLogoUrl: await this.imageUrls.signStored(session.companyLogoUrl),
    };
  }

  /** Live internal admin with profile; null when the admin row is gone. */
  private async _findLiveAdmin(
    identity: ReturnType<typeof eq>,
  ): Promise<LiveAdmin | null> {
    const admin = await this.db.query.admins.findFirst({
      where: identity,
      with: { user: true },
    });

    if (!admin?.user) {
      return null;
    }

    return admin;
  }

  /** Live company user with profile + company; null if missing or soft-deleted. */
  private async _findLiveCompanyUser(
    identity: ReturnType<typeof eq>,
  ): Promise<LiveCompanyUser | null> {
    const companyUser = await this.db.query.companyUsers.findFirst({
      where: and(identity, isNull(companyUsers.deletedAt)),
      with: { user: true, company: true },
    });

    if (!companyUser?.user || companyUser.company?.deletedAt) {
      return null;
    }

    return companyUser;
  }

  getInternalAuthCookieName(): string {
    return this.configService.getOrThrow<string>('INTERNAL_AUTH_COOKIE_NAME');
  }

  getExternalAuthCookieName(): string {
    return this.configService.getOrThrow<string>('EXTERNAL_AUTH_COOKIE_NAME');
  }

  getAuthCookieSameSite(): 'lax' | 'strict' | 'none' {
    return this.configService.getOrThrow<'lax' | 'strict' | 'none'>(
      'AUTH_COOKIE_SAME_SITE',
    );
  }

  getJwtSecret(): string {
    return this.configService.getOrThrow<string>('JWT_SECRET');
  }

  private _getJwtExpiresIn(): string {
    return this.configService.getOrThrow<string>('JWT_EXPIRES_IN');
  }

  async signToken(session: AuthSession): Promise<string> {
    const sv = await this.authSessions.readVersion(session.userId);
    if (sv == null) {
      throw createApiException(
        HttpStatus.UNAUTHORIZED,
        ApiErrorCode.UNAUTHORIZED,
        'Session is no longer valid',
      );
    }

    const payload: JwtPayload = {
      sub: session.userId,
      role: session.role,
      companyId: session.companyId,
      companyUserLevel: parseCompanyUserLevel(session.companyUserLevel),
      username: session.username,
      firstName: session.firstName,
      lastName: session.lastName,
      mustChangePassword: session.mustChangePassword,
      jti: randomUUID(),
      sv,
    };

    return this.jwtService.sign(payload);
  }

  getAuthCookieMaxAgeMs(): number {
    return getAuthCookieMaxAgeMs(this._getJwtExpiresIn());
  }

  async revokeAccessToken(
    claims: AccessTokenClaims | undefined,
  ): Promise<void> {
    if (!claims?.jti) {
      return;
    }

    await this.accessTokens.revoke(
      claims.jti,
      claims.exp,
      getAuthCookieMaxAgeMs(this._getJwtExpiresIn()) / 1000,
    );
  }

  async isAccessTokenRevoked(jti: string | undefined): Promise<boolean> {
    return this.accessTokens.isRevoked(jti);
  }
}

const mapAdminSession = (admin: LiveAdmin): AuthSession => ({
  userId: admin.userId,
  role: UserRole.INTERNAL_ADMIN,
  username: admin.username,
  firstName: admin.user.firstName,
  lastName: admin.user.lastName,
});

function mapCompanyUserSession(companyUser: LiveCompanyUser): AuthSession {
  return {
    userId: companyUser.userId,
    role: UserRole.COMPANY_USER,
    companyId: companyUser.companyId,
    companyUserLevel: parseCompanyUserLevel(companyUser.level),
    username: companyUser.username,
    firstName: companyUser.user.firstName,
    lastName: companyUser.user.lastName,
    mustChangePassword: companyUser.mustChangePassword,
    companyLogoUrl: companyUser.company?.logoUrl ?? null,
  };
}

type LiveAdmin = typeof admins.$inferSelect & {
  user: { firstName: string; lastName: string };
};

type LiveCompanyUser = typeof companyUsers.$inferSelect & {
  user: { firstName: string; lastName: string };
  company?: { logoUrl: string | null; deletedAt?: Date | null } | null;
};

function parseCompanyUserLevel(value: unknown): JwtPayload['companyUserLevel'] {
  if (value === 'admin' || value === 'viewer') {
    return value;
  }

  return undefined;
}
