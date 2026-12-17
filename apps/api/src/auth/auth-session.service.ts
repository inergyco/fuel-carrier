import { Inject, Injectable, Logger } from '@nestjs/common';
import { eq, sql } from 'drizzle-orm';
import Redis from 'ioredis';
import { DATABASE } from '../database/database.tokens';
import type { Database } from '../database/database.types';
import { users } from '../database/schema/users.schema';
import { REDIS } from '../redis/redis.tokens';
import { AUTH_SESSION_ENDED_CHANNEL } from './access-token.constants';

@Injectable()
export class AuthSessionService {
  private readonly logger = new Logger(AuthSessionService.name);

  constructor(
    @Inject(DATABASE) private readonly db: Database,
    @Inject(REDIS) private readonly redis: Redis,
  ) {}

  async readVersion(userId: string): Promise<number | null> {
    const [row] = await this.db
      .select({ version: users.authSessionVersion })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    return row?.version ?? null;
  }

  /**
   * Ends every login for this account: other browsers, copied cookies, and
   * open fleet sockets. The caller issues a new token afterward when the
   * same browser should stay signed in (password change).
   */
  async endAllSessions(userId: string): Promise<void> {
    await this.db
      .update(users)
      .set({
        authSessionVersion: sql`${users.authSessionVersion} + 1`,
      })
      .where(eq(users.id, userId));

    try {
      await this.redis.publish(
        AUTH_SESSION_ENDED_CHANNEL,
        JSON.stringify({ userId }),
      );
    } catch (error) {
      this.logger.warn(
        'Failed to notify API processes that sessions ended',
        error instanceof Error ? error.stack : undefined,
      );
    }
  }
}
