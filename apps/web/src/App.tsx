import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  LayoutDashboard,
  Receipt,
  CreditCard,
  ShieldAlert,
  MessageSquare,
  LogOut,
  Wallet,
  RefreshCw,
} from 'lucide-react'
import { useAuth } from './contexts/AuthContext'
import { api } from './lib/api'
import { LoginPage } from './components/LoginPage'
import { DashboardTab } from './components/DashboardTab'
import { GastosTab } from './components/GastosTab'
import { CartoesTab } from './components/CartoesTab'
import { LimitesTab } from './components/LimitesTab'
import { WhatsappTab } from './components/WhatsappTab'
import type {
  GastoItem,
  LimiteComConsumo,
  RespostaCartoesFaturas,
  ResumoGastos,
  TipoPeriodo,
} from './types'

type AbaAtiva = 'dashboard' | 'gastos' | 'cartoes' | 'limites' | 'whatsapp'

const STORAGE_CATEGORIAS_CUSTOM = 'finance-wpp:categorias-custom'

function lerCategoriasCustom(): string[] {
  try {
    const bruto = localStorage.getItem(STORAGE_CATEGORIAS_CUSTOM)
    if (!bruto) return []
    const parsed = JSON.parse(bruto)
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      : []
  } catch {
    return []
  }
}

export function App() {
  const { firebaseUser, perfil, carregando, erroPerfil, recarregarPerfil, logout } =
    useAuth()

  const [aba, setAba] = useState<AbaAtiva>('dashboard')
  const [periodoGastos, setPeriodoGastos] = useState<TipoPeriodo>('mes')
  const [categoriaFiltro, setCategoriaFiltro] = useState('')
  const [categoriasApi, setCategoriasApi] = useState<string[]>([])
  const [categoriasCustom, setCategoriasCustom] = useState<string[]>(() =>
    lerCategoriasCustom()
  )
  const [resumoDia, setResumoDia] = useState<ResumoGastos | null>(null)
  const [resumoSemana, setResumoSemana] = useState<ResumoGastos | null>(null)
  const [resumoMes, setResumoMes] = useState<ResumoGastos | null>(null)
  const [gastos, setGastos] = useState<GastoItem[]>([])
  const [limites, setLimites] = useState<LimiteComConsumo[]>([])
  const [dadosCartoes, setDadosCartoes] = useState<RespostaCartoesFaturas | null>(null)
  const [horizonteCartoes, setHorizonteCartoes] = useState<number>(6)
  const [atualizando, setAtualizando] = useState(false)
  const [erroDados, setErroDados] = useState<string | null>(null)

  const carregarDados = useCallback(async () => {
    if (!perfil) return
    setAtualizando(true)
    setErroDados(null)
    try {
      const [cats, dia, semana, mes, listaGastos, listaLimites, cartoesResp] =
        await Promise.all([
          api.listarCategorias(),
          api.obterResumo('dia'),
          api.obterResumo('semana'),
          api.obterResumo('mes'),
          api.listarGastos(periodoGastos, categoriaFiltro || undefined),
          api.listarLimites(),
          api.listarCartoes(horizonteCartoes),
        ])
      setCategoriasApi(cats)
      setResumoDia(dia)
      setResumoSemana(semana)
      setResumoMes(mes)
      setGastos(listaGastos)
      setLimites(listaLimites)
      setDadosCartoes(cartoesResp)
    } catch (e) {
      setErroDados(e instanceof Error ? e.message : 'Erro ao carregar dados.')
    } finally {
      setAtualizando(false)
    }
  }, [perfil, periodoGastos, categoriaFiltro, horizonteCartoes])

  useEffect(() => {
    carregarDados()
  }, [carregarDados])

  const categorias = useMemo(() => {
    const mapa = new Map<string, string>()
    const adicionar = (cat?: string | null) => {
      if (!cat) return
      const limpa = cat.trim().toLowerCase()
      if (!limpa) return
      if (!mapa.has(limpa)) {
        mapa.set(limpa, limpa)
      }
    }

    categoriasApi.forEach(adicionar)
    categoriasCustom.forEach(adicionar)
    gastos.forEach((g) => adicionar(g.categoria))
    limites.forEach((l) => adicionar(l.categoria))

    return Array.from(mapa.values())
  }, [categoriasApi, categoriasCustom, gastos, limites])

  const handleAdicionarCategoria = useCallback((novaCategoria: string) => {
    const limpa = novaCategoria.trim().toLowerCase()
    if (!limpa) return
    setCategoriasCustom((prev) => {
      if (prev.includes(limpa)) return prev
      const atualizadas = [...prev, limpa]
      try {
        localStorage.setItem(STORAGE_CATEGORIAS_CUSTOM, JSON.stringify(atualizadas))
      } catch {
        // Ignora erro de quota do localStorage
      }
      return atualizadas
    })
  }, [])

  if (carregando) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-canvas text-ink-muted text-[0.9375rem]">
        Carregando...
      </div>
    )
  }

  if (!firebaseUser) {
    return <LoginPage />
  }

  if (!perfil) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-canvas p-6">
        <div className="max-w-md w-full rounded-2xl border border-border bg-surface p-8 space-y-5 text-center shadow-sm">
          <p className="text-[0.9375rem] text-expense-text">
            {erroPerfil || 'Conectando à API do servidor...'}
          </p>
          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={recarregarPerfil}
              className="rounded-xl bg-primary px-5 py-2.5 text-[0.9375rem] font-semibold text-white transition-colors duration-150 hover:bg-primary-hover"
            >
              Tentar novamente
            </button>
            <button
              type="button"
              onClick={logout}
              className="rounded-xl border border-border-strong px-5 py-2.5 text-[0.9375rem] font-medium text-ink-secondary transition-colors duration-150 hover:bg-surface-subtle"
            >
              Sair
            </button>
          </div>
        </div>
      </div>
    )
  }

  const itensMenu: Array<{ id: AbaAtiva; label: string; icone: typeof LayoutDashboard }> = [
    { id: 'dashboard', label: 'Dashboard', icone: LayoutDashboard },
    { id: 'gastos', label: 'Gastos', icone: Receipt },
    { id: 'cartoes', label: 'Cartões', icone: CreditCard },
    { id: 'limites', label: 'Limites', icone: ShieldAlert },
    { id: 'whatsapp', label: 'WhatsApp', icone: MessageSquare },
  ]

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <header className="sticky top-0 z-20 bg-primary text-white shadow-sm">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 shrink-0">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/12 text-white">
              <Wallet className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold tracking-[-0.02em] text-white">
              Finance WPP
            </span>
          </div>

          <nav aria-label="Navegação principal" className="hidden md:flex items-center gap-1">
            {itensMenu.map((item) => {
              const Icone = item.icone
              const ativo = aba === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setAba(item.id)}
                  className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-[0.875rem] font-medium transition-[background-color,color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    ativo
                      ? 'bg-white text-primary font-semibold shadow-xs'
                      : 'text-white/80 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <Icone className="h-4 w-4" />
                  {item.label}
                </button>
              )
            })}
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={carregarDados}
              disabled={atualizando}
              className="rounded-xl p-2 text-white/80 transition-[background-color,color] duration-150 hover:bg-white/10 hover:text-white disabled:opacity-50"
              title="Atualizar dados"
            >
              <RefreshCw className={`h-4 w-4 ${atualizando ? 'animate-spin' : ''}`} />
            </button>
            <span className="hidden sm:inline text-[0.8125rem] text-white/80 max-w-36 truncate">
              {perfil.nome}
            </span>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 px-3 py-1.5 text-[0.8125rem] font-medium text-white transition-[background-color,border-color] duration-150 hover:bg-white/12 hover:border-white/40"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sair
            </button>
          </div>
        </div>

        <nav
          aria-label="Navegação móvel"
          className="md:hidden flex border-t border-white/12 bg-primary-hover px-2 py-1.5 gap-1 overflow-x-auto"
        >
          {itensMenu.map((item) => {
            const Icone = item.icone
            const ativo = aba === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setAba(item.id)}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-[0.8125rem] font-medium whitespace-nowrap transition-[background-color,color] duration-150 ${
                  ativo ? 'bg-white text-primary font-semibold' : 'text-white/80'
                }`}
              >
                <Icone className="h-3.5 w-3.5" />
                {item.label}
              </button>
            )
          })}
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-4 sm:px-6 py-7 space-y-6">
        {erroDados && (
          <div className="rounded-xl border border-expense-border bg-expense-soft px-4 py-3 text-[0.8125rem] font-medium text-expense-text">
            {erroDados}
          </div>
        )}

        {aba === 'dashboard' && (
          <DashboardTab
            resumoDia={resumoDia}
            resumoSemana={resumoSemana}
            resumoMes={resumoMes}
            limites={limites}
            dadosCartoes={dadosCartoes}
          />
        )}

        {aba === 'gastos' && (
          <GastosTab
            gastos={gastos}
            categorias={categorias}
            cartoes={dadosCartoes?.cartoes || []}
            periodo={periodoGastos}
            categoriaFiltro={categoriaFiltro}
            onChangePeriodo={setPeriodoGastos}
            onChangeCategoriaFiltro={setCategoriaFiltro}
            onAdicionarCategoria={handleAdicionarCategoria}
            onIrParaCartoes={() => setAba('cartoes')}
            onAtualizar={carregarDados}
          />
        )}

        {aba === 'cartoes' && (
          <CartoesTab
            dadosCartoes={dadosCartoes}
            categorias={categorias}
            horizonteMeses={horizonteCartoes}
            onChangeHorizonte={setHorizonteCartoes}
            onAdicionarCategoria={handleAdicionarCategoria}
            onAtualizar={carregarDados}
          />
        )}

        {aba === 'limites' && (
          <LimitesTab
            limites={limites}
            categorias={categorias}
            onAdicionarCategoria={handleAdicionarCategoria}
            onAtualizar={carregarDados}
          />
        )}

        {aba === 'whatsapp' && (
          <WhatsappTab perfil={perfil} onRecarregarPerfil={recarregarPerfil} />
        )}
      </main>
    </div>
  )
}
