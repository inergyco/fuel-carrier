import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBody,
  ApiCookieAuth,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import type {
  AuthSession,
  Car,
  CarDriverAssignment,
  CarFleetStats,
  CarFuelingCommandResult,
  CarMqttCredentials,
  CarOutputCommandResult,
  PaginatedResult,
  UpdateCarPricingResult,
} from '@fuel-carrier/shared-types';
import { UserRole } from '@fuel-carrier/shared-types';
import {
  createInternalCarDtoSchema,
  type CreateInternalCarDto,
  updateInternalCarDtoSchema,
  type UpdateInternalCarDto,
} from '@fuel-carrier/shared-validation/car/create';
import {
  updateCarPricingDtoSchema,
  type UpdateCarPricingDto,
} from '@fuel-carrier/shared-validation/car/pricing';
import {
  carFuelingCommandDtoSchema,
  type CarFuelingCommandDto,
} from '@fuel-carrier/shared-validation/car/fueling-command';
import {
  carOutputCommandDtoSchema,
  type CarOutputCommandDto,
} from '@fuel-carrier/shared-validation/car/output-command';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import {
  companyScopedListQuerySchema,
  type CompanyScopedListQueryDto,
} from '../common/dto/company-scoped-list-query.dto';
import {
  paginationQuerySchema,
  type PaginationQueryDto,
} from '../common/dto/pagination-query.dto';
import { assertUuidParam } from '../common/validation/uuid.utils';
import { internalTenantContext } from '../database/tenant-context.utils';
import { MqttCredentialsService } from '../mqtt/mqtt-credentials.service';
import { MqttFuelingCommandService } from '../mqtt/mqtt-fueling-command.service';
import { MqttDevicePowerCommandService } from '../mqtt/mqtt-device-power-command.service';
import {
  ApiEnvelopeOkPaginatedResponse,
  ApiEnvelopeBadRequestResponse,
  ApiEnvelopeNotFoundResponse,
  ApiEnvelopeOkResponse,
  ApiEnvelopeUnauthorizedResponse,
} from '../swagger/decorators/api-envelope.decorator';
import { CarDriverAssignmentDto } from '../swagger/dto/car-driver-assignment.dto';
import { CarFleetStatsDto } from '../swagger/dto/car-fleet-stats.dto';
import { CarMqttCredentialsDto } from '../swagger/dto/car-mqtt-credentials.dto';
import {
  CarFuelingCommandRequestDto,
  CarFuelingCommandResultDto,
} from '../swagger/dto/car-fueling-command.dto';
import {
  CarOutputCommandRequestDto,
  CarOutputCommandResultDto,
} from '../swagger/dto/car-output-command.dto';
import { UpdateCarPricingRequestDto } from '../swagger/dto/car-pricing.dto';
import { AUTH_COOKIE_SCHEME } from '../swagger/swagger.constants';
import { CarDriverAssignmentsService } from './car-driver-assignments.service';
import { CarsService } from './cars.service';

@ApiTags('cars')
@ApiCookieAuth(AUTH_COOKIE_SCHEME)
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.INTERNAL_ADMIN)
@Controller('internal/cars')
export class InternalCarsController {
  constructor(
    private readonly carsService: CarsService,
    private readonly carDriverAssignmentsService: CarDriverAssignmentsService,
    private readonly mqttCredentialsService: MqttCredentialsService,
    private readonly mqttDevicePowerCommandService: MqttDevicePowerCommandService,
    private readonly mqttFuelingCommandService: MqttFuelingCommandService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'List cars (optionally filtered by company)',
  })
  @ApiQuery({ name: 'companyId', format: 'uuid', required: false })
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 10 })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({
    name: 'fuelGrade',
    required: false,
    enum: ['all', 'highGrade', 'normal'],
  })
  @ApiQuery({
    name: 'fuelLevel',
    required: false,
    enum: ['all', 'high', 'midHigh', 'midLow', 'low'],
  })
  @ApiEnvelopeOkPaginatedResponse(Object)
  @ApiEnvelopeUnauthorizedResponse()
  list(
    @Query(new ZodValidationPipe(companyScopedListQuerySchema))
    query: CompanyScopedListQueryDto,
  ): Promise<PaginatedResult<Car>> {
    return this.carsService.list(internalTenantContext(), query);
  }

  @Get('stats')
  @ApiOperation({
    summary: 'Fleet KPI stats for a company (totals, fuel bands, high-grade)',
  })
  @ApiQuery({ name: 'companyId', format: 'uuid', required: true })
  @ApiEnvelopeOkResponse(CarFleetStatsDto)
  @ApiEnvelopeBadRequestResponse()
  @ApiEnvelopeUnauthorizedResponse()
  getFleetStats(@Query('companyId') companyId: string): Promise<CarFleetStats> {
    assertUuidParam(companyId, 'companyId');
    return this.carsService.getFleetStats(internalTenantContext(), companyId);
  }

  @Post(':id/mqtt-credentials')
  @ApiOperation({
    summary:
      'Provision or rotate MQTT credentials for a car (plaintext password returned once)',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiEnvelopeOkResponse(CarMqttCredentialsDto)
  @ApiEnvelopeNotFoundResponse()
  @ApiEnvelopeUnauthorizedResponse()
  provisionMqttCredentials(
    @CurrentUser() user: AuthSession,
    @Param('id') id: string,
  ): Promise<CarMqttCredentials> {
    return this.mqttCredentialsService.provisionForCar(
      internalTenantContext(user),
      id,
    );
  }

  @Post(':id/outputs')
  @ApiOperation({
    summary:
      'Enable or disable truck GPIO outputs (fuel system) via MQTT and wait for device ACK',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiBody({ type: CarOutputCommandRequestDto })
  @ApiEnvelopeOkResponse(CarOutputCommandResultDto)
  @ApiEnvelopeBadRequestResponse()
  @ApiEnvelopeNotFoundResponse()
  @ApiEnvelopeUnauthorizedResponse()
  sendOutputCommand(
    @CurrentUser() user: AuthSession,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(carOutputCommandDtoSchema))
    dto: CarOutputCommandDto,
  ): Promise<CarOutputCommandResult> {
    return this.mqttDevicePowerCommandService.sendOutputCommand(
      internalTenantContext(user),
      id,
      dto.action,
    );
  }

  @Post(':id/fueling')
  @ApiOperation({
    summary:
      'Turn the truck fueling system on or off (GPIO22) via MQTT and wait for device ACK',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiBody({ type: CarFuelingCommandRequestDto })
  @ApiEnvelopeOkResponse(CarFuelingCommandResultDto)
  @ApiEnvelopeBadRequestResponse()
  @ApiEnvelopeNotFoundResponse()
  @ApiEnvelopeUnauthorizedResponse()
  sendFuelingCommand(
    @CurrentUser() user: AuthSession,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(carFuelingCommandDtoSchema))
    dto: CarFuelingCommandDto,
  ): Promise<CarFuelingCommandResult> {
    return this.mqttFuelingCommandService.sendFuelingCommand(
      internalTenantContext(user),
      id,
      dto.action,
    );
  }

  @Get(':id/driver-assignments')
  @ApiOperation({ summary: 'List driver custody history for a car' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 10 })
  @ApiEnvelopeOkPaginatedResponse(CarDriverAssignmentDto)
  @ApiEnvelopeNotFoundResponse()
  @ApiEnvelopeUnauthorizedResponse()
  listDriverAssignments(
    @Param('id') id: string,
    @Query(new ZodValidationPipe(paginationQuerySchema))
    query: PaginationQueryDto,
  ): Promise<PaginatedResult<CarDriverAssignment>> {
    return this.carDriverAssignmentsService.listByCar(
      internalTenantContext(),
      id,
      query,
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a car by ID' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiEnvelopeOkResponse(Object)
  @ApiEnvelopeNotFoundResponse()
  @ApiEnvelopeUnauthorizedResponse()
  getById(@Param('id') id: string): Promise<Car> {
    return this.carsService.getById(internalTenantContext(), id);
  }

  @Post()
  @ApiOperation({ summary: 'Create a car for any company' })
  @ApiBody({ schema: { type: 'object' } })
  @ApiEnvelopeOkResponse(Object)
  @ApiEnvelopeBadRequestResponse()
  @ApiEnvelopeUnauthorizedResponse()
  create(
    @CurrentUser() user: AuthSession,
    @Body(new ZodValidationPipe(createInternalCarDtoSchema))
    dto: CreateInternalCarDto,
  ): Promise<Car> {
    return this.carsService.create(internalTenantContext(user), dto);
  }

  @Patch(':id/pricing')
  @ApiOperation({
    summary: 'Save petrol price and fee ranges and program them on the truck',
  })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiBody({ type: UpdateCarPricingRequestDto })
  @ApiEnvelopeOkResponse(Object)
  @ApiEnvelopeBadRequestResponse()
  @ApiEnvelopeNotFoundResponse()
  @ApiEnvelopeUnauthorizedResponse()
  updatePricing(
    @CurrentUser() user: AuthSession,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateCarPricingDtoSchema))
    dto: UpdateCarPricingDto,
  ): Promise<UpdateCarPricingResult> {
    return this.carsService.updatePricing(internalTenantContext(user), id, dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a car' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiBody({ schema: { type: 'object' } })
  @ApiEnvelopeOkResponse(Object)
  @ApiEnvelopeBadRequestResponse()
  @ApiEnvelopeNotFoundResponse()
  @ApiEnvelopeUnauthorizedResponse()
  update(
    @CurrentUser() user: AuthSession,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateInternalCarDtoSchema))
    dto: UpdateInternalCarDto,
  ): Promise<Car> {
    return this.carsService.update(internalTenantContext(user), id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a car' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiEnvelopeNotFoundResponse()
  @ApiEnvelopeUnauthorizedResponse()
  delete(
    @CurrentUser() user: AuthSession,
    @Param('id') id: string,
  ): Promise<null> {
    return this.carsService.delete(internalTenantContext(user), id);
  }
}
