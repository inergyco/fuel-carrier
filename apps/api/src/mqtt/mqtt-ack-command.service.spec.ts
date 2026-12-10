import type Redis from 'ioredis';
import type { MqttBrokerService } from './mqtt-broker.service';
import { MqttAckCommandService } from './mqtt-ack-command.service';

type TestAck = {
  carId: string;
  commandId: number;
  success: boolean;
};

class MemoryBroker {
  private handler: ((topic: string, payload: Buffer) => void) | null = null;

  addMessageHandler(
    handler: (topic: string, payload: Buffer) => void,
  ): () => void {
    this.handler = handler;
    return () => {
      this.handler = null;
    };
  }

  emit(topic: string, payload: Buffer): void {
    this.handler?.(topic, payload);
  }
}

class MemoryRedis {
  private messageHandler: ((channel: string, message: string) => void) | null =
    null;

  duplicate(): this {
    return this;
  }

  on(event: string, handler: (channel: string, message: string) => void): void {
    if (event === 'message') {
      this.messageHandler = handler;
    }
  }

  subscribe(): Promise<void> {
    return Promise.resolve();
  }

  publish(channel: string, message: string): Promise<void> {
    this.messageHandler?.(channel, message);
    return Promise.resolve();
  }

  quit(): Promise<void> {
    return Promise.resolve();
  }
}

class TestAckService extends MqttAckCommandService<TestAck> {
  applyCount = 0;
  claim = true;
  failApply = false;

  constructor(broker: MemoryBroker, redis: MemoryRedis) {
    super(broker as unknown as MqttBrokerService, redis as unknown as Redis, {
      channel: 'test-ack',
      timeoutMs: 20_000,
      timeoutMessage: 'timeout',
      cancelledMessage: 'cancelled',
      label: 'test-ack',
      isAckTopic: (topic) => topic.endsWith('/ack'),
      parseAck: (_topic, payload) => JSON.parse(payload.toString()) as TestAck,
      parseEvent: (raw) => (raw ? (JSON.parse(raw) as TestAck) : null),
    });
  }

  wait(carId: string, commandId: number): Promise<TestAck> {
    return this.waitForAck({ carId, commandId });
  }

  protected applyAck(): Promise<boolean> {
    this.applyCount += 1;
    if (this.failApply) {
      return Promise.reject(new Error('apply failed'));
    }
    return Promise.resolve(this.claim);
  }
}

const CAR_ID = '04543c49-a0df-4816-abad-884b5928983e';

describe('MqttAckCommandService', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('commits a matching ack once, then resolves the HTTP waiter', async () => {
    const broker = new MemoryBroker();
    const redis = new MemoryRedis();
    const service = new TestAckService(broker, redis);
    await service.onModuleInit();

    const pending = service.wait(CAR_ID, 7);
    broker.emit(
      `telemetry/${CAR_ID}/ack`,
      Buffer.from(
        JSON.stringify({ carId: CAR_ID, commandId: 7, success: true }),
      ),
    );

    await expect(pending).resolves.toEqual({
      carId: CAR_ID,
      commandId: 7,
      success: true,
    });
    expect(service.applyCount).toBe(1);

    await service.onModuleDestroy();
  });

  it('leaves the HTTP waiter running when the ack is not the saved command', async () => {
    const broker = new MemoryBroker();
    const redis = new MemoryRedis();
    const service = new TestAckService(broker, redis);
    service.claim = false;
    await service.onModuleInit();

    const pending = service.wait(CAR_ID, 7);
    const settled = pending.then(
      () => 'resolved',
      () => 'rejected',
    );
    broker.emit(
      `telemetry/${CAR_ID}/ack`,
      Buffer.from(
        JSON.stringify({ carId: CAR_ID, commandId: 7, success: true }),
      ),
    );
    await Promise.resolve();

    await jest.advanceTimersByTimeAsync(20_000);
    await expect(settled).resolves.toBe('rejected');
    expect(service.applyCount).toBe(1);

    await service.onModuleDestroy();
  });

  it('times out the HTTP waiter without committing when no ack arrives', async () => {
    const broker = new MemoryBroker();
    const redis = new MemoryRedis();
    const service = new TestAckService(broker, redis);
    await service.onModuleInit();

    const pending = service.wait(CAR_ID, 7);
    const expectation = expect(pending).rejects.toThrow('timeout');
    await jest.advanceTimersByTimeAsync(20_000);
    await expectation;
    expect(service.applyCount).toBe(0);

    await service.onModuleDestroy();
  });
});
