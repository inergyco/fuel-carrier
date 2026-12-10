import { CarFuelingActions } from '@fuel-carrier/shared-types';
import { z } from 'zod';

export const carFuelingCommandDtoSchema = z.object({
  action: z.enum([CarFuelingActions.ENABLE, CarFuelingActions.DISABLE]),
});

export type CarFuelingCommandDto = z.infer<typeof carFuelingCommandDtoSchema>;
