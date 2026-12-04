import { useMemo, useState } from 'react'
import {
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  ReferenceLine,
} from 'recharts'
import {
  CreditCard,
  Plus,
  Trash2,
  Pencil,
  CalendarClock,
  ShoppingBag,
  AlertTriangle,
  Flame,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react'
import { api } from '../lib/api'
import { capitalizar, formatarCompetencia, formatarMoeda } from '../lib/format'
import { DateInput, NumberInput, SelectInput, TextInput } from './ui'
import type {
  AlertaFaturaCompra,
  CartaoComFaturas,
  RespostaCartoesFaturas,
  StatusLimite,
} from '../types'

interface CartoesTabProps {
  dadosCartoes: RespostaCartoesFaturas | null
  categorias: string[]
  horizonteMeses: number
  onChangeHorizonte: (meses: number) => void
  onAdicionarCategoria: (categoria: string) => void
  onAtualizar: () => Promise<void>
}

function corPorStatus(status: StatusLimite): string {
  if (status === 'excedido') return '#E24B4A'
  if (status === 'alerta') return '#EF9F27'
  return '#1D9E75'
}

function classeBarraPorStatus(status: StatusLimite): string {
  if (status === 'excedido') return 'bg-expense'
  if (status === 'alerta') return 'bg-alert'
  return 'bg-income'
}

export function CartoesTab({
  dadosCartoes,
  categorias,
  horizonteMeses,
  onChangeHorizonte,
  onAdicionarCategoria,
  onAtualizar,
}: CartoesTabProps) {
  const cartoes = dadosCartoes?.cartoes || []
  const consolidado = dadosCartoes?.consolidadoMensal || []
  const comprasAtivas = dadosCartoes?.comprasAtivas || []

  const [editandoCartaoId, setEditandoCartaoId] = useState<string | null>(null)
  const [nomeCartao, setNomeCartao] = useState('')
  const [limiteFatura, setLimiteFatura] = useState('')
  const [diaFechamento, setDiaFechamento] = useState('25')
  const [diaVencimento, setDiaVencimento] = useState('5')
  const [alertaPercentual, setAlertaPercentual] = useState('80')
  const [salvandoCartao, setSalvandoCartao] = useState(false)

  const [cartaoCompraId, setCartaoCompraId] = useState('')
  const [descricaoCompra, setDescricaoCompra] = useState('')
  const [categoriaCompra, setCategoriaCompra] = useState('')
  const [valorCompra, setValorCompra] = useState('')
  const [parcelasCompra, setParcelasCompra] = useState('1')
  const [dataCompra, setDataCompra] = useState(() => new Date().toISOString().slice(0, 10))
  const [salvandoCompra, setSalvandoCompra] = useState(false)

  const [cartaoFiltroId, setCartaoFiltroId] = useState<string>('todos')
  const [competenciaExpandida, setCompetenciaExpandida] = useState<string | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [alertasCompra, setAlertasCompra] = useState<AlertaFaturaCompra[]>([])

  const cartaoSelecionadoParaCompra = cartaoCompraId || cartoes[0]?.id || ''
  const cartaoFiltrado: CartaoComFaturas | null =
    cartaoFiltroId === 'todos'
      ? null
      : cartoes.find((c) => c.id === cartaoFiltroId) || null

  const valorParcelaPreview = useMemo(() => {
    const total = Number(valorCompra.replace(',', '.'))
    const qtd = Number(parcelasCompra)
    if (!Number.isFinite(total) || total <= 0 || !Number.isInteger(qtd) || qtd < 1) {
      return null
    }
    return total / qtd
  }, [valorCompra, parcelasCompra])

  const dadosGrafico = useMemo(() => {
    if (cartaoFiltrado) {
      return cartaoFiltrado.faturas.map((f) => ({
        competencia: f.competencia,
        label: formatarCompetencia(f.competencia),
        total: f.total,
        limite: f.limiteFatura,
        status: f.status,
      }))
    }

    return consolidado.map((item) => {
      const status: StatusLimite =
        item.limiteTotal > 0 && item.total >= item.limiteTotal
          ? 'excedido'
          : item.percentualConsumido >= 80
            ? 'alerta'
            : 'ok'
      return {
        competencia: item.competencia,
        label: formatarCompetencia(item.competencia),
        total: item.total,
        limite: item.limiteTotal,
        status,
      }
    })
  }, [cartaoFiltrado, consolidado])

  const limiteReferenciaGrafico = useMemo(() => {
    if (cartaoFiltrado) return cartaoFiltrado.limiteFatura
    return consolidado[0]?.limiteTotal || 0
  }, [cartaoFiltrado, consolidado])

  function iniciarEdicaoCartao(cartao: CartaoComFaturas) {
    setEditandoCartaoId(cartao.id)
    setNomeCartao(cartao.nome)
    setLimiteFatura(String(cartao.limiteFatura))
    setDiaFechamento(String(cartao.diaFechamento))
    setDiaVencimento(String(cartao.diaVencimento))
    setAlertaPercentual(String(cartao.alertaPercentual))
    setErro(null)
  }

  function limparFormularioCartao() {
    setEditandoCartaoId(null)
    setNomeCartao('')
    setLimiteFatura('')
    setDiaFechamento('25')
    setDiaVencimento('5')
    setAlertaPercentual('80')
  }

  async function handleSalvarCartao(e: React.FormEvent) {
    e.preventDefault()
    setErro(null)
    setSalvandoCartao(true)
    try {
      const payload = {
        nome: nomeCartao.trim(),
        limiteFatura: Number(limiteFatura.replace(',', '.')),
        diaFechamento: Number(diaFechamento),
        diaVencimento: Number(diaVencimento),
        alertaPercentual: Number(alertaPercentual),
      }

      if (editandoCartaoId) {
        await api.atualizarCartao(editandoCartaoId, payload)
      } else {
        await api.cadastrarCartao(payload)
      }

      limparFormularioCartao()
      await onAtualizar()
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao salvar cartão.')
    } finally {
      setSalvandoCartao(false)
    }
  }

  async function handleRemoverCartao(id: string) {
    setErro(null)
    try {
      await api.removerCartao(id)
      if (cartaoFiltroId === id) setCartaoFiltroId('todos')
      if (editandoCartaoId === id) limparFormularioCartao()
      await onAtualizar()
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao remover cartão.')
    }
  }

  async function handleRegistrarCompra(e: React.FormEvent) {
    e.preventDefault()
    if (!cartaoSelecionadoParaCompra) {
      setErro('Cadastre um cartão antes de registrar compras.')
      return
    }

    setErro(null)
    setAlertasCompra([])
    setSalvandoCompra(true)
    try {
      const resultado = await api.registrarCompraCartao(cartaoSelecionadoParaCompra, {
        descricao: descricaoCompra.trim(),
        categoria: categoriaCompra || undefined,
        valorTotal: Number(valorCompra.replace(',', '.')),
        totalParcelas: Number(parcelasCompra),
        dataCompra: dataCompra ? `${dataCompra}T12:00:00` : undefined,
      })
      setAlertasCompra(resultado.alertasFatura || [])
      setDescricaoCompra('')
      setValorCompra('')
      setParcelasCompra('1')
      await onAtualizar()
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao registrar compra no cartão.')
    } finally {
      setSalvandoCompra(false)
    }
  }

  async function handleExcluirCompra(id: string) {
    setErro(null)
    try {
      await api.excluirCompraCartao(id)
      await onAtualizar()
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao excluir compra.')
    }
  }

  const mapaNomeCartao = useMemo(
    () => new Map(cartoes.map((c) => [c.id, c.nome])),
    [cartoes]
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-2xl font-bold tracking-[-0.025em] text-ink">
          Cartões e faturas
        </h1>
        <p className="text-[0.8125rem] text-ink-muted">
          Gerencie seus cartões, parcelas e projeção mensal
        </p>
      </div>

      {erro && (
        <div className="rounded-xl border border-expense-border bg-expense-soft px-4 py-3 text-[0.8125rem] font-medium text-expense-text">
          {erro}
        </div>
      )}

      {alertasCompra.length > 0 && (
        <div className="rounded-xl border border-alert-border bg-alert-soft px-4 py-3 text-[0.8125rem] text-alert-text space-y-1">
          <p className="font-semibold flex items-center gap-1.5">
            <AlertTriangle className="h-4 w-4 text-alert" />
            Atenção: esta compra impactou o limite de fatura futura.
          </p>
          {alertasCompra.slice(0, 4).map((alerta) => (
            <p key={`${alerta.cartaoNome}-${alerta.competencia}`} className="tabular-nums">
              {alerta.cartaoNome} ({formatarCompetencia(alerta.competencia)}):{' '}
              <strong>{formatarMoeda(alerta.total)}</strong> /{' '}
              {formatarMoeda(alerta.limiteFatura)} ({alerta.percentualConsumido}%)
            </p>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={handleSalvarCartao}
          className="rounded-2xl border border-border bg-surface p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[1.125rem] font-semibold text-ink flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-primary" />
              {editandoCartaoId ? 'Editar cartão de crédito' : 'Cadastrar cartão de crédito'}
            </h2>
            {editandoCartaoId && (
              <button
                type="button"
                onClick={limparFormularioCartao}
                className="text-[0.8125rem] font-medium text-ink-muted transition-colors duration-150 hover:text-ink"
              >
                Cancelar edição
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <TextInput
              label="Nome do cartão"
              type="text"
              required
              placeholder="Ex.: Nubank, Inter"
              value={nomeCartao}
              onChange={(e) => setNomeCartao(e.target.value)}
            />

            <NumberInput
              label="Limite de fatura"
              prefix="R$"
              min={1}
              required
              placeholder="3000,00"
              value={limiteFatura}
              onValueChange={setLimiteFatura}
            />

            <NumberInput
              label="Dia de fechamento"
              allowDecimal={false}
              min={1}
              max={31}
              required
              placeholder="25"
              value={diaFechamento}
              onValueChange={setDiaFechamento}
            />

            <NumberInput
              label="Dia de vencimento"
              allowDecimal={false}
              min={1}
              max={31}
              required
              placeholder="5"
              value={diaVencimento}
              onValueChange={setDiaVencimento}
            />
          </div>

          <div className="flex flex-wrap items-end justify-between gap-3 pt-1">
            <NumberInput
              label="Alertar ao atingir"
              allowDecimal={false}
              min={1}
              max={100}
              suffix="%"
              required
              value={alertaPercentual}
              onValueChange={setAlertaPercentual}
              containerClassName="w-40"
            />

            <button
              type="submit"
              disabled={salvandoCartao}
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-5 py-2.5 text-[0.9375rem] font-semibold text-white transition-colors duration-150 hover:bg-primary-hover disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              {salvandoCartao
                ? 'Salvando...'
                : editandoCartaoId
                  ? 'Atualizar cartão'
                  : 'Adicionar cartão'}
            </button>
          </div>
        </form>

        <form
          onSubmit={handleRegistrarCompra}
          className="rounded-2xl border border-border bg-surface p-6 space-y-4"
        >
          <h2 className="text-[1.125rem] font-semibold text-ink flex items-center gap-2">
            <ShoppingBag className="h-4 w-4 text-primary" />
            Lançar compra no cartão
          </h2>

          {cartoes.length === 0 ? (
            <p className="text-[0.9375rem] text-ink-muted">
              Cadastre primeiro um cartão de crédito ao lado para lançar compras e projetar
              suas faturas futuras.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <SelectInput
                  label="Cartão"
                  value={cartaoSelecionadoParaCompra}
                  onChange={setCartaoCompraId}
                  options={cartoes.map((cartao) => ({
                    value: cartao.id,
                    label: cartao.nome,
                  }))}
                />

                <TextInput
                  label="Descrição"
                  type="text"
                  required
                  placeholder="Ex.: Notebook, Passagem aérea"
                  value={descricaoCompra}
                  onChange={(e) => setDescricaoCompra(e.target.value)}
                />

                <NumberInput
                  label="Valor total"
                  prefix="R$"
                  min={0.01}
                  required
                  placeholder="1200,00"
                  value={valorCompra}
                  onValueChange={setValorCompra}
                />

                <NumberInput
                  label="Parcelas (1x a 60x)"
                  allowDecimal={false}
                  min={1}
                  max={60}
                  suffix="x"
                  required
                  value={parcelasCompra}
                  onValueChange={setParcelasCompra}
                />

                <SelectInput
                  label="Categoria (opcional)"
                  searchable
                  creatable
                  searchPlaceholder="Buscar ou criar categoria..."
                  createButtonLabel="Nova categoria"
                  value={categoriaCompra}
                  onChange={setCategoriaCompra}
                  onCreateOption={onAdicionarCategoria}
                  options={[
                    { value: '', label: 'Classificar automaticamente' },
                    ...categorias.map((cat) => ({
                      value: cat,
                      label: capitalizar(cat),
                    })),
                  ]}
                />

                <DateInput
                  label="Data da compra"
                  value={dataCompra}
                  onChange={setDataCompra}
                  align="right"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <p className="text-[0.8125rem] text-ink-muted tabular-nums">
                  {valorParcelaPreview !== null
                    ? `${parcelasCompra}x de ${formatarMoeda(valorParcelaPreview)}`
                    : 'Informe valor e parcelas para ver o resumo'}
                </p>

                <button
                  type="submit"
                  disabled={salvandoCompra}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-5 py-2.5 text-[0.9375rem] font-semibold text-white transition-colors duration-150 hover:bg-primary-hover disabled:opacity-50"
                >
                  <Plus className="h-4 w-4" />
                  {salvandoCompra ? 'Lançando...' : 'Registrar compra'}
                </button>
              </div>
            </>
          )}
        </form>
      </div>

      {cartoes.length > 0 && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {cartoes.map((cartao) => {
              const fatura = cartao.faturaAtual
              const largura = Math.min(100, fatura.percentualConsumido)
              const corPercentual =
                fatura.status === 'excedido'
                  ? 'text-expense-text'
                  : fatura.status === 'alerta'
                    ? 'text-alert-text'
                    : 'text-income-text'

              return (
                <div
                  key={cartao.id}
                  className="rounded-2xl border border-border bg-surface p-5 space-y-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-[1.125rem] font-semibold text-ink flex items-center gap-2">
                        <CreditCard className="h-4 w-4 text-primary" />
                        {cartao.nome}
                      </h3>
                      <p className="text-[0.8125rem] text-ink-muted mt-0.5 tabular-nums">
                        Fecha dia {cartao.diaFechamento} · Vence dia {cartao.diaVencimento}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => iniciarEdicaoCartao(cartao)}
                        className="rounded-lg p-1.5 text-ink-muted transition-[background-color,color] duration-150 hover:bg-surface-subtle hover:text-ink"
                        title="Editar cartão"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoverCartao(cartao.id)}
                        className="rounded-lg p-1.5 text-ink-muted transition-[background-color,color] duration-150 hover:bg-expense-soft hover:text-expense-text"
                        title="Remover cartão"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[0.8125rem]">
                      <span className="text-ink-secondary font-medium flex items-center gap-1.5">
                        {fatura.status === 'excedido' ? (
                          <Flame className="h-3.5 w-3.5 text-expense" />
                        ) : fatura.status === 'alerta' ? (
                          <AlertTriangle className="h-3.5 w-3.5 text-alert" />
                        ) : (
                          <CheckCircle2 className="h-3.5 w-3.5 text-income" />
                        )}
                        Fatura {formatarCompetencia(fatura.competencia)}
                      </span>
                      <span className={`font-semibold tabular-nums ${corPercentual}`}>
                        {fatura.percentualConsumido}%
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-canvas overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${classeBarraPorStatus(
                          fatura.status
                        )}`}
                        style={{ width: `${largura}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[0.8125rem] text-ink-muted tabular-nums">
                      <span className="font-semibold text-ink">
                        {formatarMoeda(fatura.total)}
                      </span>
                      <span>Limite: {formatarMoeda(cartao.limiteFatura)}</span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-border flex items-center justify-between text-[0.8125rem]">
                    <span className="text-ink-muted">Total futuro comprometido</span>
                    <span className="font-semibold text-ink tabular-nums">
                      {formatarMoeda(cartao.totalComprometidoFuturo)}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>

          <section className="rounded-2xl border border-border bg-surface p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-[1.125rem] font-semibold text-ink flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-primary" />
                Projeção de faturas futuras
              </h2>

              <div className="flex flex-wrap items-center gap-2.5">
                <SelectInput
                  size="sm"
                  align="right"
                  containerClassName="min-w-52"
                  value={cartaoFiltroId}
                  onChange={(valor) => {
                    setCartaoFiltroId(valor)
                    setCompetenciaExpandida(null)
                  }}
                  options={[
                    { value: 'todos', label: 'Todos os cartões (consolidado)' },
                    ...cartoes.map((c) => ({ value: c.id, label: c.nome })),
                  ]}
                />

                <div
                  role="group"
                  aria-label="Horizonte da projeção"
                  className="inline-flex rounded-xl border border-border bg-surface-subtle p-0.5 text-[0.8125rem]"
                >
                  {[6, 12].map((meses) => (
                    <button
                      key={meses}
                      type="button"
                      onClick={() => onChangeHorizonte(meses)}
                      className={`rounded-lg px-3 py-1.5 font-semibold transition-[background-color,color] duration-150 ${
                        horizonteMeses === meses
                          ? 'bg-primary text-white'
                          : 'text-ink-muted hover:text-ink'
                      }`}
                    >
                      {meses} meses
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dadosGrafico} margin={{ top: 12, right: 12, left: 0, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E7E5DC" />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: '#566978', fontSize: 12 }}
                    axisLine={{ stroke: '#DFDDD4' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: '#566978', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `R$${v}`}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(15, 61, 94, 0.05)' }}
                    formatter={(value: number) => [formatarMoeda(value), 'Fatura prevista']}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #DFDDD4',
                      borderRadius: '0.75rem',
                      color: '#102332',
                      boxShadow: '0 8px 24px rgba(15, 61, 94, 0.08)',
                    }}
                  />
                  {limiteReferenciaGrafico > 0 && (
                    <ReferenceLine
                      y={limiteReferenciaGrafico}
                      stroke="#E24B4A"
                      strokeDasharray="4 4"
                    />
                  )}
                  <Bar dataKey="total" radius={[8, 8, 0, 0]} maxBarSize={48}>
                    {dadosGrafico.map((entry) => (
                      <Cell key={entry.competencia} fill={corPorStatus(entry.status)} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="divide-y divide-border border-t border-border">
              {dadosGrafico.map((mes) => {
                const expandido = competenciaExpandida === mes.competencia
                const parcelasDoMes = cartaoFiltrado
                  ? cartaoFiltrado.faturas.find((f) => f.competencia === mes.competencia)
                      ?.parcelas || []
                  : cartoes.flatMap(
                      (c) =>
                        c.faturas.find((f) => f.competencia === mes.competencia)?.parcelas ||
                        []
                    )
                const percentual =
                  mes.limite > 0 ? Number(((mes.total / mes.limite) * 100).toFixed(1)) : 0

                return (
                  <div key={mes.competencia}>
                    <button
                      type="button"
                      onClick={() =>
                        setCompetenciaExpandida(expandido ? null : mes.competencia)
                      }
                      className="w-full py-3.5 px-2 flex items-center justify-between gap-4 transition-colors duration-150 hover:bg-surface-subtle text-left"
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-[0.9375rem] font-semibold text-ink w-24 tabular-nums">
                          {mes.label}
                        </span>
                        <span className="text-[0.8125rem] text-ink-muted tabular-nums">
                          {parcelasDoMes.length} parcela(s)
                        </span>
                      </div>

                      <div className="flex items-center gap-4">
                        <div className="text-right tabular-nums">
                          <p className="text-[0.9375rem] font-semibold text-ink">
                            {formatarMoeda(mes.total)}
                          </p>
                          <p className="text-[0.8125rem] text-ink-muted">
                            {percentual}% de {formatarMoeda(mes.limite)}
                          </p>
                        </div>
                        {expandido ? (
                          <ChevronUp className="h-4 w-4 text-ink-muted" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-ink-muted" />
                        )}
                      </div>
                    </button>

                    {expandido && (
                      <div className="bg-surface-subtle px-4 py-3 space-y-2 border-t border-border">
                        {parcelasDoMes.length === 0 ? (
                          <p className="text-[0.8125rem] text-ink-muted">
                            Nenhuma parcela prevista para esta fatura.
                          </p>
                        ) : (
                          parcelasDoMes.map((parcela) => (
                            <div
                              key={`${parcela.compraId}-${parcela.numeroParcela}`}
                              className="flex items-center justify-between text-[0.8125rem] py-1 gap-4"
                            >
                              <div className="min-w-0">
                                <span className="text-ink font-semibold">
                                  {parcela.descricao}
                                </span>
                                <span className="text-ink-muted ml-2">
                                  ({parcela.numeroParcela}/{parcela.totalParcelas}) ·{' '}
                                  {capitalizar(parcela.categoria)}
                                  {!cartaoFiltrado &&
                                    ` · ${mapaNomeCartao.get(parcela.cartaoId) || ''}`}
                                </span>
                              </div>
                              <span className="font-semibold text-expense-text tabular-nums shrink-0">
                                − {formatarMoeda(parcela.valor)}
                              </span>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </section>

          {comprasAtivas.length > 0 && (
            <section className="rounded-2xl border border-border bg-surface p-6 space-y-4">
              <h2 className="text-[1.125rem] font-semibold text-ink">
                Compras registradas no cartão
              </h2>
              <div className="divide-y divide-border">
                {comprasAtivas.map((compra) => (
                  <div
                    key={compra.id}
                    className="py-3.5 flex items-center justify-between gap-4 text-[0.9375rem]"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-ink truncate">{compra.descricao}</p>
                      <p className="text-[0.8125rem] text-ink-muted tabular-nums">
                        {mapaNomeCartao.get(compra.cartaoId) || 'Cartão'} ·{' '}
                        {capitalizar(compra.categoria)} · {compra.totalParcelas}x · 1ª fatura{' '}
                        {formatarCompetencia(compra.competenciaPrimeiraFatura)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-semibold text-expense-text tabular-nums">
                        − {formatarMoeda(compra.valorTotal)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleExcluirCompra(compra.id)}
                        className="rounded-lg p-1.5 text-ink-muted transition-[background-color,color] duration-150 hover:bg-expense-soft hover:text-expense-text"
                        title="Excluir compra"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  )
}
