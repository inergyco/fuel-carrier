import type { HTMLAttributes } from 'react'
import { CheckCircle2, CircleAlert, Info } from '../icons'
import { cn } from '../utils'
import { ICON_STROKE_WIDTH, iconSmClassName } from './IconButton'

type AlertVariant = 'info' | 'success' | 'error'

const alertVariantClassName: Record<AlertVariant, string> = {
  info: 'border-primary/20 bg-primary/8 text-base-content/75',
  success: 'border-success/20 bg-success/10 text-base-content',
  error: 'border-error/20 bg-error/8 text-error',
}

const alertIconClassName: Record<AlertVariant, string> = {
  info: 'text-primary',
  success: 'text-success',
  error: 'text-error',
}

const alertIcon = {
  info: Info,
  success: CheckCircle2,
  error: CircleAlert,
} as const

export type AlertProps = HTMLAttributes<HTMLDivElement> & {
  variant?: AlertVariant
}

export function Alert({
  variant = 'info',
  className,
  children,
  ...props
}: AlertProps) {
  const Icon = alertIcon[variant]

  return (
    <div
      {...props}
      role={variant === 'error' ? 'alert' : 'status'}
      className={cn(
        'flex items-start gap-3 rounded-2xl border px-4 py-3 text-sm backdrop-blur-xl',
        alertVariantClassName[variant],
        className,
      )}
    >
      <Icon
        className={cn(iconSmClassName, 'mt-0.5', alertIconClassName[variant])}
        strokeWidth={ICON_STROKE_WIDTH}
        aria-hidden
      />
      <p className="min-w-0">{children}</p>
    </div>
  )
}
