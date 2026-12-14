import type { CarMqttCredentials } from '@fuel-carrier/shared-types'
import { api } from '../../api'

export async function provisionCarMqttCredentials(
  id: string,
): Promise<CarMqttCredentials> {
  return api.post(`cars/${id}/mqtt-credentials`).json<CarMqttCredentials>()
}
