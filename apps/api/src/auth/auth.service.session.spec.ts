import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { UserRole } from '@fuel-carrier/shared-types';
import { ImageUrlService } from '../uploads/image-url.service';
import { AccessTokenService } from './access-token.service';
import { AuthService } from './auth.service';
import { AuthSessionService } from './auth-session.service';
import type { JwtPayload } from './auth.types';

describe('AuthService.resolveSessionFromJwtPayload', () => {
  let service: AuthService;
  let findCompanyUser: jest.Mock;
  let findAdmin: jest.Mock;
  let isRevoked: jest.Mock;
  let readVersion: jest.Mock;

  beforeEach(() => {
    findCompanyUser = jest.fn();
    findAdmin = jest.fn();
    isRevoked = jest.fn().mockResolvedValue(false);
    readVersion = jest.fn().mockResolvedValue(4);

    service = new AuthService(
      {
        query: {
          companyUsers: { findFirst: findCompanyUser },
          admins: { findFirst: findAdmin },
        },
      } as never,
      {
        getOrThrow: jest.fn(),
      } as unknown as ConfigService,
      {
        sign: jest.fn().mockReturnValue('signed-token'),
      } as unknown as JwtService,
      {
        isRevoked,
        revoke: jest.fn(),
      } as unknown as AccessTokenService,
      {
        signStored: jest.fn((url: string | null) => url),
      } as unknown as ImageUrlService,
      {
        readVersion,
        endAllSessions: jest.fn(),
      } as unknown as AuthSessionService,
    );
  });

  function companyPayload(overrides: Partial<JwtPayload> = {}): JwtPayload {
    return {
      sub: 'user-1',
      role: UserRole.COMPANY_USER,
      companyId: 'company-stale',
      companyUserLevel: 'admin',
      username: 'stale_admin',
      firstName: 'Stale',
      lastName: 'Admin',
      mustChangePassword: false,
      jti: 'jti-1',
      sv: 4,
      ...overrides,
    };
  }

  it('returns null when the access token is revoked', async () => {
    isRevoked.mockResolvedValue(true);

    await expect(
      service.resolveSessionFromJwtPayload(companyPayload()),
    ).resolves.toBeNull();
    expect(findCompanyUser).not.toHaveBeenCalled();
    expect(findAdmin).not.toHaveBeenCalled();
    expect(readVersion).not.toHaveBeenCalled();
  });

  it('returns null when the session version does not match', async () => {
    await expect(
      service.resolveSessionFromJwtPayload(companyPayload({ sv: 1 })),
    ).resolves.toBeNull();
    expect(findCompanyUser).not.toHaveBeenCalled();
    expect(findAdmin).not.toHaveBeenCalled();
  });

  it('returns null when the token has no session version', async () => {
    await expect(
      service.resolveSessionFromJwtPayload({
        ...companyPayload(),
        sv: undefined as unknown as number,
      }),
    ).resolves.toBeNull();
    expect(findCompanyUser).not.toHaveBeenCalled();
    expect(findAdmin).not.toHaveBeenCalled();
  });

  it('reloads company-user level and mustChangePassword from the DB', async () => {
    findCompanyUser.mockResolvedValue({
      userId: 'user-1',
      companyId: 'company-live',
      level: 'viewer',
      username: 'live_viewer',
      mustChangePassword: true,
      deletedAt: null,
      user: { firstName: 'Live', lastName: 'Viewer' },
      company: { logoUrl: null, deletedAt: null },
    });

    const session =
      await service.resolveSessionFromJwtPayload(companyPayload());

    expect(session).toEqual({
      userId: 'user-1',
      role: UserRole.COMPANY_USER,
      companyId: 'company-live',
      companyUserLevel: 'viewer',
      username: 'live_viewer',
      firstName: 'Live',
      lastName: 'Viewer',
      mustChangePassword: true,
      companyLogoUrl: null,
    });
  });

  it('returns null when the company user row is missing', async () => {
    findCompanyUser.mockResolvedValue(undefined);

    await expect(
      service.resolveSessionFromJwtPayload(companyPayload()),
    ).resolves.toBeNull();
  });

  it('reloads the internal admin profile from the live row', async () => {
    findAdmin.mockResolvedValue({
      userId: 'admin-1',
      username: 'live_admin',
      user: { firstName: 'Live', lastName: 'Operator' },
    });

    const session = await service.resolveSessionFromJwtPayload({
      sub: 'admin-1',
      role: UserRole.INTERNAL_ADMIN,
      username: 'stale_admin',
      firstName: 'Stale',
      lastName: 'Admin',
      jti: 'jti-admin',
      sv: 4,
    });

    expect(session).toEqual({
      userId: 'admin-1',
      role: UserRole.INTERNAL_ADMIN,
      username: 'live_admin',
      firstName: 'Live',
      lastName: 'Operator',
    });
    expect(findCompanyUser).not.toHaveBeenCalled();
  });

  it('returns null when the internal admin row is gone', async () => {
    findAdmin.mockResolvedValue(undefined);

    await expect(
      service.resolveSessionFromJwtPayload({
        sub: 'admin-1',
        role: UserRole.INTERNAL_ADMIN,
        username: 'removed_admin',
        firstName: 'Removed',
        lastName: 'Admin',
        jti: 'jti-admin',
        sv: 4,
      }),
    ).resolves.toBeNull();
  });
});

describe('AuthSessionService.endAllSessions', () => {
  let service: AuthSessionService;
  let updateWhere: jest.Mock;
  let publish: jest.Mock;

  beforeEach(() => {
    updateWhere = jest.fn().mockResolvedValue(undefined);
    publish = jest.fn().mockResolvedValue(1);
    const set = jest.fn().mockReturnValue({ where: updateWhere });
    const update = jest.fn().mockReturnValue({ set });

    service = new AuthSessionService({ update } as never, { publish } as never);
  });

  it('ends every session for the account when the password changes', async () => {
    await service.endAllSessions('user-1');

    expect(updateWhere).toHaveBeenCalled();
    expect(publish).toHaveBeenCalledWith(
      'auth-session-ended',
      JSON.stringify({ userId: 'user-1' }),
    );
  });

  it('still ends sessions when the socket notice fails', async () => {
    publish.mockRejectedValue(new Error('redis down'));

    await expect(service.endAllSessions('user-1')).resolves.toBeUndefined();
    expect(updateWhere).toHaveBeenCalled();
  });
});
