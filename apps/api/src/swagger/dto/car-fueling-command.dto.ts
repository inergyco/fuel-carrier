import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CarFuelingActions } from '@fuel-carrier/shared-types';

export class CarFuelingCommandRequestDto {
  @ApiProperty({
    enum: [CarFuelingActions.ENABLE, CarFuelingActions.DISABLE],
    example: CarFuelingActions.ENABLE,
  })
  action!: 'enable' | 'disable';
}

export class CarFuelingPinsDto {
  @ApiProperty({
    example: true,
    description: 'Current GPIO22 level. true means the fueling system is on.',
  })
  gpio22!: boolean;
}

export class CarFuelingCommandResultDto {
  @ApiProperty({ example: true })
  success!: boolean;

  @ApiProperty({
    enum: [CarFuelingActions.ENABLE, CarFuelingActions.DISABLE],
    example: CarFuelingActions.ENABLE,
  })
  action!: 'enable' | 'disable';

  @ApiProperty({ example: 45 })
  commandId!: number;

  @ApiProperty({ example: 'output enabled' })
  message!: string;

  @ApiPropertyOptional({ type: CarFuelingPinsDto })
  pins?: CarFuelingPinsDto;

  @ApiPropertyOptional({ example: '2026-12-10T14:30:00+03:30' })
  deviceTime?: string;
}
