import { useEffect, useMemo, useRef, useState } from 'react'
import { Calendar, ChevronLeft, ChevronRight, X } from 'lucide-react'

export interface DateInputProps {
  label?: string
  value: string // YYYY-MM-DD
  onChange: (value: string) => void
  placeholder?: string
  required?: boolean
  disabled?: boolean
  size?: 'sm' | 'md'
  align?: 'left' | 'right'
  className?: string
  containerClassName?: string
}

const MESES_PT = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
]

const DIAS_SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

function parseIsoDate(iso: string): { ano: number; mes: number; dia: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  if (!match) return null
  const ano = Number(match[1])
  const mes = Number(match[2]) - 1
  const dia = Number(match[3])
  if (mes < 0 || mes > 11 || dia < 1 || dia > 31) return null
  return { ano, mes, dia }
}

function formatarParaIso(ano: number, mes: number, dia: number): string {
  const mm = String(mes + 1).padStart(2, '0')
  const dd = String(dia).padStart(2, '0')
  return `${ano}-${mm}-${dd}`
}

function formatarExibicao(iso: string): string {
  const parsed = parseIsoDate(iso)
  if (!parsed) return ''
  const dd = String(parsed.dia).padStart(2, '0')
  const mm = String(parsed.mes + 1).padStart(2, '0')
  return `${dd}/${mm}/${parsed.ano}`
}

function obterHojeIso(): string {
  const hoje = new Date()
  return formatarParaIso(hoje.getFullYear(), hoje.getMonth(), hoje.getDate())
}

export function DateInput({
  label,
  value,
  onChange,
  placeholder = 'DD/MM/AAAA',
  required = false,
  disabled = false,
  size = 'md',
  align = 'left',
  className = '',
  containerClassName = '',
}: DateInputProps) {
  const [aberto, setAberto] = useState(false)
  const wrapperRef = useRef<HTMLDivElement>(null)

  const hojeIso = useMemo(() => obterHojeIso(), [])
  const parsedAtual = useMemo(() => parseIsoDate(value), [value])

  const [mesVisivel, setMesVisivel] = useState(() => {
    if (parsedAtual) return { ano: parsedAtual.ano, mes: parsedAtual.mes }
    const agora = new Date()
    return { ano: agora.getFullYear(), mes: agora.getMonth() }
  })

  useEffect(() => {
    if (aberto && parsedAtual) {
      setMesVisivel({ ano: parsedAtual.ano, mes: parsedAtual.mes })
    }
  }, [aberto, parsedAtual])

  useEffect(() => {
    if (!aberto) return

    function handleClickFora(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setAberto(false)
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setAberto(false)
      }
    }

    document.addEventListener('mousedown', handleClickFora)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickFora)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [aberto])

  const diasDoCalendario = useMemo(() => {
    const primeiroDiaSemana = new Date(mesVisivel.ano, mesVisivel.mes, 1).getDay()
    const totalDiasMes = new Date(mesVisivel.ano, mesVisivel.mes + 1, 0).getDate()

    const celulas: Array<{ dia: number; iso: string } | null> = []
    for (let i = 0; i < primeiroDiaSemana; i++) {
      celulas.push(null)
    }
    for (let dia = 1; dia <= totalDiasMes; dia++) {
      celulas.push({
        dia,
        iso: formatarParaIso(mesVisivel.ano, mesVisivel.mes, dia),
      })
    }
    return celulas
  }, [mesVisivel])

  function navegarMes(delta: number) {
    setMesVisivel((prev) => {
      const data = new Date(prev.ano, prev.mes + delta, 1)
      return { ano: data.getFullYear(), mes: data.getMonth() }
    })
  }

  function selecionarData(iso: string) {
    onChange(iso)
    setAberto(false)
  }

  const textoExibido = formatarExibicao(value)
  const triggerSizeClass =
    size === 'sm'
      ? 'px-3 py-1.5 text-[0.8125rem] rounded-lg'
      : 'px-3.5 py-2.5 text-[0.9375rem] rounded-xl'
  const popoverAlignClass = align === 'right' ? 'right-0' : 'left-0'

  return (
    <div ref={wrapperRef} className={`relative ${label ? 'space-y-1.5' : ''} ${containerClassName}`}>
      {label && (
        <span className="block text-[0.8125rem] font-medium text-ink-secondary">{label}</span>
      )}

      {/* Input oculto para preservar validação nativa de formulários quando required=true */}
      {required && (
        <input
          tabIndex={-1}
          aria-hidden="true"
          required
          value={value}
          onChange={() => {}}
          className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
        />
      )}

      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setAberto((prev) => !prev)}
        className={`flex w-full items-center justify-between gap-2 border bg-surface text-left transition-[border-color,box-shadow] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus:outline-none disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:opacity-60 ${triggerSizeClass} ${
          aberto
            ? 'border-primary ring-2 ring-primary/15'
            : 'border-border-strong hover:border-primary/50'
        } ${className}`}
      >
        <span
          className={`tabular-nums ${
            textoExibido ? 'font-medium text-ink' : 'text-ink-muted/75'
          }`}
        >
          {textoExibido || placeholder}
        </span>

        <span className="flex items-center gap-1">
          {!required && value && !disabled && (
            <span
              role="button"
              tabIndex={-1}
              title="Limpar data"
              onClick={(e) => {
                e.stopPropagation()
                onChange('')
              }}
              className="rounded p-0.5 text-ink-muted transition-colors duration-150 hover:bg-surface-subtle hover:text-ink"
            >
              <X className="h-3.5 w-3.5" />
            </span>
          )}
          <Calendar
            className={`h-4 w-4 shrink-0 transition-colors duration-150 ${
              aberto ? 'text-primary' : 'text-ink-muted'
            }`}
          />
        </span>
      </button>

      {aberto && (
        <div
          className={`absolute z-50 mt-2 w-72 rounded-2xl border border-border-strong bg-surface p-3.5 shadow-xl shadow-primary/10 ${popoverAlignClass}`}
        >
          <div className="mb-3 flex items-center justify-between">
            <button
              type="button"
              onClick={() => navegarMes(-1)}
              className="rounded-lg p-1.5 text-ink-muted transition-colors duration-150 hover:bg-surface-subtle hover:text-ink"
              title="Mês anterior"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <span className="text-[0.9375rem] font-semibold text-ink">
              {MESES_PT[mesVisivel.mes]} {mesVisivel.ano}
            </span>

            <button
              type="button"
              onClick={() => navegarMes(1)}
              className="rounded-lg p-1.5 text-ink-muted transition-colors duration-150 hover:bg-surface-subtle hover:text-ink"
              title="Próximo mês"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mb-1.5 grid grid-cols-7 gap-1 text-center">
            {DIAS_SEMANA.map((dia) => (
              <span
                key={dia}
                className="py-1 text-[0.8125rem] font-medium text-ink-muted"
              >
                {dia}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {diasDoCalendario.map((celula, idx) => {
              if (!celula) {
                return <div key={`vazio-${idx}`} className="h-8" />
              }

              const selecionado = celula.iso === value
              const ehHoje = celula.iso === hojeIso

              return (
                <button
                  key={celula.iso}
                  type="button"
                  onClick={() => selecionarData(celula.iso)}
                  className={`flex h-8 w-full items-center justify-center rounded-lg text-[0.8125rem] tabular-nums transition-[background-color,color] duration-150 ${
                    selecionado
                      ? 'bg-primary font-semibold text-white'
                      : ehHoje
                        ? 'border border-primary-border bg-primary-soft font-semibold text-primary hover:bg-primary/15'
                        : 'text-ink-secondary hover:bg-surface-subtle hover:text-ink'
                  }`}
                >
                  {celula.dia}
                </button>
              )
            })}
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-border pt-2.5">
            <button
              type="button"
              onClick={() => selecionarData(hojeIso)}
              className="rounded-lg px-2.5 py-1 text-[0.8125rem] font-semibold text-primary transition-colors duration-150 hover:bg-primary-soft"
            >
              Hoje
            </button>

            {!required && value && (
              <button
                type="button"
                onClick={() => selecionarData('')}
                className="rounded-lg px-2.5 py-1 text-[0.8125rem] text-ink-muted transition-colors duration-150 hover:bg-surface-subtle hover:text-ink"
              >
                Limpar
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
