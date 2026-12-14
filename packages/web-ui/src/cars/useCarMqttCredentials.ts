import { useState } from 'react'
import type { Car, CarMqttCredentials } from '@fuel-carrier/shared-types'
import { useMutation } from '../query'
import { useToast } from '../ui'
import { provisionCarMqttCredentials } from './api'

export type CarMqttCredentialsToastLabels = {
  rotated: () => string
  provisioned: () => string
  failed: () => string
}

export function useCarMqttCredentials(options: {
  labels: CarMqttCredentialsToastLabels
}) {
  const toast = useToast()
  const { labels } = options
  const [mqttTarget, setMqttTarget] = useState<Car | null>(null)
  const [mqttCredentials, setMqttCredentials] =
    useState<CarMqttCredentials | null>(null)

  const mqttMutation = useMutation({
    mutationFn: provisionCarMqttCredentials,
    onSuccess: function onMqttCredentialsProvisioned(result) {
      setMqttCredentials(result)
      toast.success(
        result.rotated ? labels.rotated() : labels.provisioned(),
      )
    },
    onError: function onMqttCredentialsError() {
      toast.error(labels.failed())
    },
  })

  function openMqttCredentials(car: Car) {
    mqttMutation.reset()
    setMqttCredentials(null)
    setMqttTarget(car)
  }

  function closeMqttConfirm() {
    if (!mqttCredentials) {
      setMqttTarget(null)
    }
  }

  function closeMqttCredentials() {
    mqttMutation.reset()
    setMqttCredentials(null)
    setMqttTarget(null)
  }

  return {
    mqttTarget,
    mqttCredentials,
    mqttMutation,
    openMqttCredentials,
    closeMqttConfirm,
    closeMqttCredentials,
  }
}
