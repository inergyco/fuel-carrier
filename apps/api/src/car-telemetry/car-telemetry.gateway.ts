import { Inject, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import Redis from 'ioredis';
import {
  ConnectedSocket,
  OnGatewayConnection,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { AuthSession } from '@fuel-carrier/shared-types/auth-session';
import {
  CarTelemetrySocketEvents,
  type CarTelemetryRealtimeEvent,
} from '@fuel-carrier/shared-types/car-telemetry';
import { UserRole } from '@fuel-carrier/shared-types/user-role';
import { Server, Socket } from 'socket.io';
import { AUTH_SESSION_ENDED_CHANNEL } from '../auth/access-token.constants';
import { AuthService } from '../auth/auth.service';
import type { JwtPayload } from '../auth/auth.types';
import { getCookieValue } from '../common/cookie-header.utils';
import { REDIS } from '../redis/redis.tokens';
import {
  CarTelemetryRealtimeService,
  INTERNAL_CAR_TELEMETRY_ROOM,
  companyCarTelemetryRoom,
} from './car-telemetry-realtime.service';

type CarTelemetrySocketData = {
  session?: AuthSession;
};

type SocketWithSession = Socket<
  Record<string, never>,
  Record<string, never>,
  Record<string, never>,
  CarTelemetrySocketData
>;

@WebSocketGateway({
  namespace: '/car-telemetry',
  path: '/api/socket.io',
})
export class CarTelemetryGateway
  implements OnGatewayConnection, OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(CarTelemetryGateway.name);
  private unsubscribeRealtime: (() => void) | null = null;
  private sessionEndedSubscriber: Redis | null = null;

  @WebSocketServer()
  server!: Server;

  constructor(
    private readonly jwtService: JwtService,
    private readonly authService: AuthService,
    private readonly realtime: CarTelemetryRealtimeService,
    @Inject(REDIS) private readonly redis: Redis,
  ) {}

  async onModuleInit(): Promise<void> {
    this.unsubscribeRealtime = this.realtime.onEvent((event) => {
      this._fanOut(event);
    });

    this.sessionEndedSubscriber = this.redis.duplicate();
    this.sessionEndedSubscriber.on('message', (channel, message) =>
      this._handleSessionEndedMessage(channel, message),
    );
    await this.sessionEndedSubscriber.subscribe(AUTH_SESSION_ENDED_CHANNEL);
  }

  async onModuleDestroy(): Promise<void> {
    this.unsubscribeRealtime?.();
    this.unsubscribeRealtime = null;

    if (!this.sessionEndedSubscriber) {
      return;
    }

    await this.sessionEndedSubscriber.quit();
    this.sessionEndedSubscriber = null;
  }

  async handleConnection(
    @ConnectedSocket() client: SocketWithSession,
  ): Promise<void> {
    const session = await this._authenticate(client);
    if (!session) {
      client.disconnect(true);
      return;
    }

    client.data.session = session;

    if (session.role === UserRole.INTERNAL_ADMIN) {
      await client.join(INTERNAL_CAR_TELEMETRY_ROOM);
      this.logger.debug(`WS client ${client.id} joined internal telemetry`);
      return;
    }

    if (session.role !== UserRole.COMPANY_USER || !session.companyId) {
      client.disconnect(true);
      return;
    }

    await client.join(companyCarTelemetryRoom(session.companyId));
    this.logger.debug(
      `WS client ${client.id} joined company ${session.companyId}`,
    );
  }

  private _handleSessionEndedMessage(channel: string, message: string): void {
    if (channel !== AUTH_SESSION_ENDED_CHANNEL) {
      return;
    }

    const userId = readEndedSessionUserId(message);
    if (!userId || !this.server) {
      return;
    }

    for (const socket of getConnectedSockets(this.server)) {
      if (socket.data.session?.userId !== userId) {
        continue;
      }

      socket.disconnect(true);
    }
  }

  private _fanOut(event: CarTelemetryRealtimeEvent): void {
    const rooms = [
      companyCarTelemetryRoom(event.companyId),
      INTERNAL_CAR_TELEMETRY_ROOM,
    ];

    if (event.type === CarTelemetrySocketEvents.TELEMETRY_UPDATED) {
      this.server
        .to(rooms)
        .emit(CarTelemetrySocketEvents.TELEMETRY_UPDATED, event.marker);
      return;
    }

    this.server.to(rooms).emit(CarTelemetrySocketEvents.TELEMETRY_REMOVED, {
      carId: event.carId,
    });
  }

  private async _authenticate(client: Socket): Promise<AuthSession | null> {
    const cookieHeader = client.handshake.headers.cookie;
    const portal = firstQueryValue(client.handshake.query.portal);
    const internalToken = getCookieValue(
      cookieHeader,
      this.authService.getInternalAuthCookieName(),
    );
    const externalToken = getCookieValue(
      cookieHeader,
      this.authService.getExternalAuthCookieName(),
    );

    const tokens = tokensForHandshake(portal, internalToken, externalToken);

    for (const token of tokens) {
      const session = await this._sessionFromToken(token);
      if (session) {
        return session;
      }
    }

    return null;
  }

  private async _sessionFromToken(
    token: string | null,
  ): Promise<AuthSession | null> {
    if (!token) {
      return null;
    }

    try {
      const payload = await this.jwtService.verifyAsync<JwtPayload>(token);
      const session =
        await this.authService.resolveSessionFromJwtPayload(payload);

      if (!session) {
        return null;
      }

      if (session.role === UserRole.INTERNAL_ADMIN) {
        return session;
      }

      if (
        session.role !== UserRole.COMPANY_USER ||
        !session.companyId ||
        session.mustChangePassword
      ) {
        return null;
      }

      return session;
    } catch {
      return null;
    }
  }
}

function readEndedSessionUserId(message: string): string | null {
  try {
    const body = JSON.parse(message) as { userId?: unknown };
    return typeof body.userId === 'string' && body.userId.length > 0
      ? body.userId
      : null;
  } catch {
    return null;
  }
}

function getConnectedSockets(server: Server): SocketWithSession[] {
  const sockets = server.sockets as
    | Map<string, SocketWithSession>
    | { sockets?: Map<string, SocketWithSession> };

  if (sockets instanceof Map) {
    return [...sockets.values()];
  }

  if (sockets.sockets instanceof Map) {
    return [...sockets.sockets.values()];
  }

  return [];
}

function firstQueryValue(value: string | string[] | undefined): string | null {
  if (Array.isArray(value)) {
    return value[0] ?? null;
  }

  return value ?? null;
}

/**
 * Cookies are host-scoped, not port-scoped. Both panels on localhost send
 * both cookies. Preferring the internal token would put a company session
 * in the all-fleet room. If both are present, require `portal=`.
 */
function tokensForHandshake(
  portal: string | null,
  internalToken: string | null,
  externalToken: string | null,
): Array<string | null> {
  if (portal === 'internal') {
    return [internalToken];
  }

  if (portal === 'external') {
    return [externalToken];
  }

  if (internalToken && externalToken) {
    return [];
  }

  return [internalToken, externalToken];
}
