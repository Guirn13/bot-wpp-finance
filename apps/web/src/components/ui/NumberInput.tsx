import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  type InputHTMLAttributes,
} from 'react'

export interface NumberInputProps
  extends Omit<
    InputHTMLAttributes<HTMLInputElement>,
    'type' | 'value' | 'onChange' | 'size' | 'min' | 'max'
  > {
  label?: string
  value: string
  onValueChange: (value: string) => void
  allowDecimal?: boolean
  maxDecimals?: number
  min?: number
  max?: number
  prefix?: string
  suffix?: string
  size?: 'sm' | 'md'
  containerClassName?: string
}

function sanitizarNumero(
  raw: string,
  allowDecimal: boolean,
  maxDecimals: number
): string {
  if (!allowDecimal) {
    return raw.replace(/\D/g, '')
  }

  // Permite dígitos, vírgula e ponto; mantém apenas o primeiro separador decimal
  const limpo = raw.replace(/[^\d.,]/g, '')
  const matchSeparador = limpo.match(/[.,]/)
  if (!matchSeparador || matchSeparador.index === undefined) {
    return limpo
  }

  const idx = matchSeparador.index
  const separador = matchSeparador[0]
  const parteInteira = limpo.slice(0, idx)
  const parteDecimal = limpo
    .slice(idx + 1)
    .replace(/[.,]/g, '')
    .slice(0, maxDecimals)

  return `${parteInteira}${separador}${parteDecimal}`
}

export const NumberInput = forwardRef<HTMLInputElement, NumberInputProps>(
  function NumberInput(
    {
      label,
      value,
      onValueChange,
      allowDecimal = true,
      maxDecimals = 2,
      min,
      max,
      prefix,
      suffix,
      size = 'md',
      className = '',
      containerClassName = '',
      id,
      ...props
    },
    forwardedRef
  ) {
    const innerRef = useRef<HTMLInputElement>(null)
    useImperativeHandle(forwardedRef, () => innerRef.current as HTMLInputElement)

    useEffect(() => {
      const el = innerRef.current
      if (!el) return

      if (!value) {
        el.setCustomValidity('')
        return
      }

      const numero = Number(value.replace(',', '.'))
      if (!Number.isFinite(numero)) {
        el.setCustomValidity('Informe um número válido.')
      } else if (min !== undefined && numero < min) {
        el.setCustomValidity(`O valor mínimo é ${min}.`)
      } else if (max !== undefined && numero > max) {
        el.setCustomValidity(`O valor máximo é ${max}.`)
      } else {
        el.setCustomValidity('')
      }
    }, [value, min, max])

    const paddingY = size === 'sm' ? 'py-1.5 text-[0.8125rem]' : 'py-2.5 text-[0.9375rem]'
    const paddingLeft = prefix ? 'pl-10' : 'pl-3.5'
    const paddingRight = suffix ? 'pr-9' : 'pr-3.5'

    const inputElement = (
      <div className="relative flex items-center">
        {prefix && (
          <span className="pointer-events-none absolute left-3.5 select-none text-[0.8125rem] font-semibold text-ink-muted">
            {prefix}
          </span>
        )}
        <input
          ref={innerRef}
          id={id}
          type="text"
          inputMode={allowDecimal ? 'decimal' : 'numeric'}
          autoComplete="off"
          value={value}
          onChange={(e) => {
            const sanitizado = sanitizarNumero(
              e.target.value,
              allowDecimal,
              maxDecimals
            )
            onValueChange(sanitizado)
          }}
          {...props}
          className={`w-full rounded-xl border border-border-strong bg-surface ${paddingLeft} ${paddingRight} ${paddingY} tabular-nums text-ink placeholder:text-ink-muted/70 transition-[border-color,box-shadow,background-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-primary/50 focus:border-primary focus:ring-2 focus:ring-primary/15 focus:outline-none disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:opacity-60 ${className}`}
        />
        {suffix && (
          <span className="pointer-events-none absolute right-3.5 select-none text-[0.8125rem] font-semibold text-ink-muted">
            {suffix}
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
  }
)
