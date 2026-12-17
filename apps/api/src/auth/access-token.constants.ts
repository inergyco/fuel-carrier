import type { FastifyRequest } from 'fastify';

export type AccessTokenClaims = {
  jti: string;
  exp?: number;
};

export function revokedAccessTokenKey(jti: string): string {
  return `auth-revoked:${jti}`;
}

/** Redis pub/sub so every API process drops live sockets for that user. */
export const AUTH_SESSION_ENDED_CHANNEL = 'auth-session-ended';

export function readEndedSessionUserId(message: string): string | null {
  try {
    const body = JSON.parse(message) as { userId?: unknown };
    return typeof body.userId === 'string' && body.userId.length > 0
      ? body.userId
      : null;
  } catch {
    return null;
  }
}

export function remainingTokenTtlSeconds(
  exp: number | undefined,
  fallbackSeconds: number,
): number {
  if (typeof exp !== 'number') {
    return Math.max(1, fallbackSeconds);
  }

  const remaining = exp - Math.floor(Date.now() / 1000);
  return Math.max(1, remaining);
}

export function getRequestAccessToken(
  request: FastifyRequest,
): AccessTokenClaims | undefined {
  return (request as FastifyRequest & { accessToken?: AccessTokenClaims })
    .accessToken;
}
