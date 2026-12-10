import type { UpdateCarPricingResult } from '@fuel-carrier/shared-types'
import type { UpdateCarPricingDto } from '@fuel-carrier/shared-validation/car/pricing'
import { useMutation } from '../query'
import { useToast } from '../ui'

/** Saves a truck price, refreshes the car, and toasts whether the truck confirmed. */
export function useCarPricingSave(options: {
  save: (dto: UpdateCarPricingDto) => Promise<UpdateCarPricingResult>
  refresh: () => Promise<unknown>
  savedMessage: string
  sentMessage: string
}) {
  const toast = useToast()
  const { save, refresh, savedMessage, sentMessage } = options

  const mutation = useMutation({
    mutationFn: save,
    onSuccess: async function onPricingSaved(result) {
      await refresh()
      toast.success(result.awaitingTruckAck ? sentMessage : savedMessage)
    },
  })

  async function savePricing(dto: UpdateCarPricingDto) {
    await mutation.mutateAsync(dto)
  }

  return savePricing
}
