import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react'

export interface TextInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label?: string
  leftIcon?: ReactNode
  rightAddon?: ReactNode
  size?: 'sm' | 'md'
  containerClassName?: string
}

export const TextInput = forwardRef<HTMLInputElement, TextInputProps>(function TextInput(
  {
    label,
    leftIcon,
    rightAddon,
    size = 'md',
    className = '',
    containerClassName = '',
    id,
    ...props
  },
  ref
) {
  const paddingY = size === 'sm' ? 'py-1.5 text-[0.8125rem]' : 'py-2.5 text-[0.9375rem]'
  const paddingLeft = leftIcon ? 'pl-10' : 'pl-3.5'
  const paddingRight = rightAddon ? 'pr-10' : 'pr-3.5'

  const inputElement = (
    <div className="relative flex items-center">
      {leftIcon && (
        <span className="pointer-events-none absolute left-3.5 flex items-center text-ink-muted">
          {leftIcon}
        </span>
      )}
      <input
        ref={ref}
        id={id}
        {...props}
        className={`w-full rounded-xl border border-border-strong bg-surface ${paddingLeft} ${paddingRight} ${paddingY} text-ink placeholder:text-ink-muted/70 transition-[border-color,box-shadow,background-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-primary/50 focus:border-primary focus:ring-2 focus:ring-primary/15 focus:outline-none disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:opacity-60 ${className}`}
      />
      {rightAddon && (
        <span className="pointer-events-none absolute right-3.5 flex items-center text-[0.8125rem] text-ink-muted">
          {rightAddon}
        </span>
      )}
    </div>
  )

  if (!label) {
    return containerClassName ? (
      <div className={containerClassName}>{inputElement}</div>
    ) : (
      inputElement
    )
  }

  return (
    <label className={`block space-y-1.5 ${containerClassName}`}>
      <span className="block text-[0.8125rem] font-medium text-ink-secondary">{label}</span>
      {inputElement}
    </label>
  )
})
