import { Module } from '@nestjs/common';
import { CarTelemetryModule } from '../car-telemetry/car-telemetry.module';
import { CarsReaderModule } from '../cars/cars-reader.module';
import { MqttBrokerService } from './mqtt-broker.service';
import { MqttCredentialsService } from './mqtt-credentials.service';
import { MqttDevicePowerCommandService } from './mqtt-device-power-command.service';
import { MqttFuelConfigCommandService } from './mqtt-fuel-config-command.service';
import { MqttFuelingCommandService } from './mqtt-fueling-command.service';
import { MqttPendingCommandService } from './mqtt-pending-command.service';
import { MqttTelemetrySubscriber } from './mqtt-telemetry.subscriber';

@Module({
  imports: [CarTelemetryModule, CarsReaderModule],
  providers: [
    MqttBrokerService,
    MqttCredentialsService,
    MqttDevicePowerCommandService,
    MqttFuelConfigCommandService,
    MqttFuelingCommandService,
    MqttPendingCommandService,
    MqttTelemetrySubscriber,
  ],
  exports: [
    MqttCredentialsService,
    MqttDevicePowerCommandService,
    MqttFuelConfigCommandService,
    MqttFuelingCommandService,
  ],
})
export class MqttModule {}
