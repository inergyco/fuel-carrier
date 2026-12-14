import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export {
  sanitizeRedirectPath,
  redirectToLoginPage,
} from './redirect'

export type { EntityModalState } from './entity-modal-state'

