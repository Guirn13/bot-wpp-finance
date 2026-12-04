import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { Check, ChevronDown, Plus, Search } from 'lucide-react'

export interface SelectOption {
  value: string
  label: string
  description?: string
}

export interface SelectInputProps {
  label?: string
  value: string
  onChange: (value: string) => void
  options: SelectOption[]
  placeholder?: string
  disabled?: boolean
  required?: boolean
  size?: 'sm' | 'md'
  className?: string
  containerClassName?: string
  align?: 'left' | 'right'
  leftIcon?: ReactNode
  searchable?: boolean
  searchPlaceholder?: string
  creatable?: boolean
  createButtonLabel?: string
  onCreateOption?: (novoValor: string) => void
}

function normalizarComparacao(texto: string): string {
  return texto
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

export function SelectInput({
  label,
  value,
  onChange,
  options,
  placeholder = 'Selecione...',
  disabled = false,
  required = false,
  size = 'md',
  className = '',
  containerClassName = '',
  align = 'left',
  leftIcon,
  searchable = false,
  searchPlaceholder = 'Buscar...',
  creatable = false,
  createButtonLabel = 'Nova categoria',
  onCreateOption,
}: SelectInputProps) {
  const [aberto, setAberto] = useState(false)
  const [busca, setBusca] = useState('')
  const [indiceDestaque, setIndiceDestaque] = useState(0)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const listboxId = useId()

  const temBusca = searchable || creatable

  const opcaoSelecionada = useMemo(
    () => options.find((opt) => opt.value === value),
    [options, value]
  )

  const textoTrigger = useMemo(() => {
    if (opcaoSelecionada) return opcaoSelecionada.label
    if (value) {
      return value.charAt(0).toUpperCase() + value.slice(1)
    }
    return ''
  }, [opcaoSelecionada, value])

  const opcoesFiltradas = useMemo(() => {
    const termo = normalizarComparacao(busca)
    if (!termo) return options
    return options.filter(
      (opt) =>
        normalizarComparacao(opt.label).includes(termo) ||
        normalizarComparacao(opt.value).includes(termo)
    )
  }, [options, busca])

  const termoLimpo = busca.trim()
  const podeCriar = useMemo(() => {
    if (!creatable || !termoLimpo) return false
    const termoNorm = normalizarComparacao(termoLimpo)
    return !options.some(
      (opt) =>
        normalizarComparacao(opt.value) === termoNorm ||
        normalizarComparacao(opt.label) === termoNorm
    )
  }, [creatable, termoLimpo, options])

  useEffect(() => {
    if (!aberto) {
      setBusca('')
      return
    }

    if (temBusca) {
      requestAnimationFrame(() => searchInputRef.current?.focus())
    }

    function handleClickFora(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setAberto(false)
      }
    }

    document.addEventListener('mousedown', handleClickFora)
    return () => document.removeEventListener('mousedown', handleClickFora)
  }, [aberto, temBusca])

  useEffect(() => {
    setIndiceDestaque(0)
  }, [busca])

  function abrirMenu() {
    if (disabled) return
    const idxAtual = options.findIndex((opt) => opt.value === value)
    setIndiceDestaque(idxAtual >= 0 ? idxAtual : 0)
    setAberto(true)
  }

  function selecionarOpcao(valorOpcao: string) {
    onChange(valorOpcao)
    setAberto(false)
    setBusca('')
  }

  function criarESelecionar() {
    if (!termoLimpo) return
    const valorNormalizado = termoLimpo.toLowerCase()
    onCreateOption?.(valorNormalizado)
    onChange(valorNormalizado)
    setAberto(false)
    setBusca('')
  }

  function handleNavigationKeyDown(
    e: KeyboardEvent<HTMLButtonElement | HTMLInputElement>
  ) {
    if (disabled) return

    if (!aberto) {
      if (
        e.key === 'ArrowDown' ||
        e.key === 'ArrowUp' ||
        e.key === 'Enter' ||
        e.key === ' '
      ) {
        e.preventDefault()
        abrirMenu()
      }
      return
    }

    if (e.key === 'Escape') {
      e.preventDefault()
      setAberto(false)
      return
    }

    const totalItens = opcoesFiltradas.length + (podeCriar ? 1 : 0)

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (totalItens > 0) {
        setIndiceDestaque((prev) => (prev + 1) % totalItens)
      }
      return
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault()
      if (totalItens > 0) {
        setIndiceDestaque((prev) => (prev <= 0 ? totalItens - 1 : prev - 1))
      }
      return
    }

    if (e.key === 'Enter') {
      e.preventDefault()
      if (podeCriar && indiceDestaque === opcoesFiltradas.length) {
        criarESelecionar()
        return
      }
      const alvo = opcoesFiltradas[indiceDestaque]
      if (alvo) {
        selecionarOpcao(alvo.value)
      } else if (podeCriar) {
        criarESelecionar()
      }
    }
  }

  const triggerSizeClass =
    size === 'sm'
      ? 'px-3 py-1.5 text-[0.8125rem] rounded-lg'
      : 'px-3.5 py-2.5 text-[0.9375rem] rounded-xl'

  const menuAlignClass = align === 'right' ? 'right-0' : 'left-0'

  return (
    <div
      ref={wrapperRef}
      className={`relative ${label ? 'space-y-1.5' : ''} ${containerClassName}`}
    >
      {label && (
        <span className="block text-[0.8125rem] font-medium text-ink-secondary">{label}</span>
      )}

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
        role="combobox"
        aria-expanded={aberto}
        aria-controls={listboxId}
        aria-haspopup="listbox"
        disabled={disabled}
        onClick={() => (aberto ? setAberto(false) : abrirMenu())}
        onKeyDown={handleNavigationKeyDown}
        className={`group flex w-full items-center justify-between gap-2 border bg-surface text-left transition-[border-color,box-shadow,background-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus:outline-none disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:opacity-60 ${triggerSizeClass} ${
          aberto
            ? 'border-primary ring-2 ring-primary/15'
            : 'border-border-strong hover:border-primary/50'
        } ${className}`}
      >
        <span className="flex min-w-0 items-center gap-2">
          {leftIcon && (
            <span
              className={`shrink-0 transition-colors duration-150 ${
                aberto ? 'text-primary' : 'text-ink-muted group-hover:text-ink-secondary'
              }`}
            >
              {leftIcon}
            </span>
          )}
          <span
            className={`truncate ${
              textoTrigger ? 'font-medium text-ink' : 'text-ink-muted/75'
            }`}
          >
            {textoTrigger || placeholder}
          </span>
        </span>

        <ChevronDown
          className={`h-4 w-4 shrink-0 text-ink-muted transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            aberto ? 'rotate-180 text-primary' : 'group-hover:text-ink-secondary'
          }`}
        />
      </button>

      {aberto && (
        <div
          className={`absolute z-50 mt-2 min-w-full overflow-hidden rounded-2xl border border-border-strong bg-surface shadow-xl shadow-primary/10 ${menuAlignClass}`}
        >
          {temBusca && (
            <div className="border-b border-border p-2">
              <div className="relative flex items-center">
                <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-ink-muted" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  onKeyDown={handleNavigationKeyDown}
                  placeholder={searchPlaceholder}
                  className="w-full rounded-xl border border-border bg-surface-subtle py-1.5 pl-8 pr-3 text-[0.8125rem] text-ink placeholder:text-ink-muted/75 transition-[border-color,background-color] duration-150 focus:border-primary focus:bg-surface focus:outline-none"
                />
              </div>
            </div>
          )}

          <ul
            id={listboxId}
            role="listbox"
            className="custom-scrollbar max-h-60 overflow-y-auto p-1.5 space-y-0.5"
          >
            {opcoesFiltradas.length === 0 && !podeCriar ? (
              <li className="px-3 py-4 text-center text-[0.8125rem] text-ink-muted">
                Nenhuma opção encontrada
              </li>
            ) : (
              opcoesFiltradas.map((opcao, index) => {
                const selecionada = opcao.value === value
                const destacada = index === indiceDestaque

                return (
                  <li
                    key={opcao.value}
                    role="option"
                    aria-selected={selecionada}
                    onMouseEnter={() => setIndiceDestaque(index)}
                    onMouseDown={(e) => {
                      e.preventDefault()
                      selecionarOpcao(opcao.value)
                    }}
                    className={`flex cursor-pointer items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-[0.8125rem] transition-[background-color,color] duration-150 ${
                      selecionada
                        ? 'bg-primary-soft font-semibold text-primary'
                        : destacada
                          ? 'bg-surface-subtle text-ink'
                          : 'text-ink-secondary hover:bg-surface-subtle'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`h-1.5 w-1.5 shrink-0 rounded-full transition-colors duration-150 ${
                          selecionada
                            ? 'bg-primary'
                            : destacada
                              ? 'bg-ink-muted'
                              : 'bg-border-strong'
                        }`}
                      />
                      <div className="min-w-0">
                        <p className="truncate">{opcao.label}</p>
                        {opcao.description && (
                          <p className="truncate text-[0.8125rem] text-ink-muted">
                            {opcao.description}
                          </p>
                        )}
                      </div>
                    </div>

                    {selecionada && (
                      <Check className="h-4 w-4 shrink-0 text-primary" />
                    )}
                  </li>
                )
              })
            )}

            {podeCriar && (
              <li
                role="option"
                aria-selected={false}
                onMouseEnter={() => setIndiceDestaque(opcoesFiltradas.length)}
                onMouseDown={(e) => {
                  e.preventDefault()
                  criarESelecionar()
                }}
                className={`mt-1 flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-primary-border px-3 py-2 text-[0.8125rem] transition-[background-color,color] duration-150 ${
                  indiceDestaque === opcoesFiltradas.length
                    ? 'bg-primary-soft text-primary'
                    : 'bg-surface-subtle text-primary hover:bg-primary-soft'
                }`}
              >
                <span className="flex min-w-0 items-center gap-2 font-semibold">
                  <Plus className="h-4 w-4 shrink-0 text-primary" />
                  <span className="truncate">
                    Adicionar &ldquo;{termoLimpo}&rdquo;
                  </span>
                </span>
              </li>
            )}
          </ul>

          {creatable && !termoLimpo && (
            <div className="border-t border-border bg-surface-subtle p-1.5">
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault()
                  searchInputRef.current?.focus()
                }}
                className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-[0.8125rem] font-medium text-primary transition-colors duration-150 hover:bg-primary-soft"
              >
                <Plus className="h-3.5 w-3.5" />
                {createButtonLabel}: digite acima para criar
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
