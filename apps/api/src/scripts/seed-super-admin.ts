import 'dotenv/config';
import { eq } from 'drizzle-orm';
import bcrypt from 'bcryptjs';
import { drizzle } from 'drizzle-orm/node-postgres';
import Redis from 'ioredis';
import { Pool } from 'pg';
import { parseZodValue } from '../common/validation/zod.utils';
import { hashPassword } from '../auth/password.utils';
import { loginAttemptKeys } from '../auth/login-attempt.constants';
import { admins } from '../database/schema/admins.schema';
import { users } from '../database/schema/users.schema';
import * as schema from '../database/schema';
import {
  seedSuperAdminDtoSchema,
  type SeedSuperAdminDto,
} from './dto/seed-super-admin.dto';

async function seedSuperAdmin(): Promise<void> {
  const env = parseSeedEnv();
  const pool = new Pool({ connectionString: env.DATABASE_URL });
  const db = drizzle(pool, { schema });

  try {
    const [existingAdmin] = await db
      .select({
        id: admins.id,
        passwordHash: admins.passwordHash,
      })
      .from(admins)
      .where(eq(admins.username, env.SUPER_ADMIN_USERNAME))
      .limit(1);

    if (existingAdmin) {
      await syncExistingAdminPassword(db, existingAdmin, env);
    } else {
      const passwordHash = await hashPassword(env.SUPER_ADMIN_PASSWORD);
      await db.transaction(async (tx) => {
        const [user] = await tx
          .insert(users)
          .values({
            firstName: env.SUPER_ADMIN_FIRST_NAME,
            lastName: env.SUPER_ADMIN_LAST_NAME,
          })
          .returning({ id: users.id });

        await tx.insert(admins).values({
          userId: user.id,
          username: env.SUPER_ADMIN_USERNAME,
          passwordHash,
        });
      });

      console.log(
        `Super admin "${env.SUPER_ADMIN_USERNAME}" created successfully.`,
      );
    }

    await clearInternalLoginAttempts(env.SUPER_ADMIN_USERNAME);
  } finally {
    await pool.end();
  }
}

async function syncExistingAdminPassword(
  db: ReturnType<typeof drizzle<typeof schema>>,
  admin: { id: string; passwordHash: string },
  env: SeedSuperAdminDto,
): Promise<void> {
  const samePassword = await bcrypt.compare(
    env.SUPER_ADMIN_PASSWORD,
    admin.passwordHash,
  );

  if (samePassword) {
    console.log(
      `Super admin "${env.SUPER_ADMIN_USERNAME}" password already matches.`,
    );
    return;
  }

  const passwordHash = await hashPassword(env.SUPER_ADMIN_PASSWORD);

  await db.update(admins).set({ passwordHash }).where(eq(admins.id, admin.id));

  console.log(
    `Super admin "${env.SUPER_ADMIN_USERNAME}" password synced from environment. Existing sessions were ended.`,
  );
}

async function clearInternalLoginAttempts(username: string): Promise<void> {
  const redisUrl = process.env.REDIS_URL;
  if (!redisUrl) {
    return;
  }

  const redis = new Redis(redisUrl, { maxRetriesPerRequest: 3 });

  try {
    const keys = loginAttemptKeys('internal', null, username);
    if (keys.user) {
      await redis.del(keys.user);
      console.log(`Cleared internal login attempts for "${username}".`);
    }
  } finally {
    await redis.quit();
  }
}

function parseSeedEnv(): SeedSuperAdminDto {
  try {
    return parseZodValue(seedSuperAdminDtoSchema, process.env);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Invalid seed environment variables:\n${message}`);
  }
}

seedSuperAdmin().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Failed to seed super admin: ${message}`);
  process.exit(1);
});
