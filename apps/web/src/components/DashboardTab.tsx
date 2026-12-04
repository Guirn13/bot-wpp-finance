import {
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts'
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  CreditCard,
  Flame,
  TrendingUp,
} from 'lucide-react'
import type { LimiteComConsumo, RespostaCartoesFaturas, ResumoGastos } from '../types'
import { capitalizar, formatarCompetencia, formatarMoeda } from '../lib/format'

interface DashboardTabProps {
  resumoDia: ResumoGastos | null
  resumoSemana: ResumoGastos | null
  resumoMes: ResumoGastos | null
  limites: LimiteComConsumo[]
  dadosCartoes?: RespostaCartoesFaturas | null
}

const CORES_GRAFICO = [
  '#0F3D5E',
  '#1D9E75',
  '#EF9F27',
  '#E24B4A',
  '#2A648C',
  '#3B8B77',
  '#C97F18',
  '#567D99',
]

export function DashboardTab({
  resumoDia,
  resumoSemana,
  resumoMes,
  limites,
  dadosCartoes = null,
}: DashboardTabProps) {
  const limiteGlobal = limites.find((l) => l.categoria === null)
  const faturaAtualConsolidada = dadosCartoes?.consolidadoMensal?.[0] || null
  const proximaFaturaConsolidada = dadosCartoes?.consolidadoMensal?.[1] || null

  const dadosGrafico = Object.entries(resumoMes?.porCategoria || {})
    .map(([categoria, valor]) => ({
      categoria: capitalizar(categoria),
      valor,
    }))
    .sort((a, b) => b.valor - a.valor)

  const totalDia = resumoDia?.total || 0
  const totalSemana = resumoSemana?.total || 0
  const totalMes = resumoMes?.total || 0

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-2xl font-bold tracking-[-0.025em] text-ink">
          Resumo financeiro
        </h1>
        <p className="text-[0.8125rem] text-ink-muted">
          Acompanhe suas saídas, faturas e metas do mês
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <CardKpi
          titulo="Gastos hoje"
          valor={totalDia > 0 ? `− ${formatarMoeda(totalDia)}` : formatarMoeda(0)}
          detalhe={`${resumoDia?.quantidade || 0} lançamento(s)`}
          tipo={totalDia > 0 ? 'despesa' : 'neutro'}
        />
        <CardKpi
          titulo="Gastos na semana"
          valor={totalSemana > 0 ? `− ${formatarMoeda(totalSemana)}` : formatarMoeda(0)}
          detalhe={`${resumoSemana?.quantidade || 0} lançamento(s)`}
          tipo={totalSemana > 0 ? 'despesa' : 'neutro'}
        />
        <CardKpi
          titulo="Gastos no mês"
          valor={totalMes > 0 ? `− ${formatarMoeda(totalMes)}` : formatarMoeda(0)}
          detalhe={`${resumoMes?.quantidade || 0} lançamento(s)`}
          tipo={totalMes > 0 ? 'despesa' : 'neutro'}
        />
        <CardKpi
          titulo="Limite mensal global"
          valor={limiteGlobal ? formatarMoeda(limiteGlobal.valorLimite) : 'Não definido'}
          detalhe={
            limiteGlobal
              ? limiteGlobal.restante >= 0
                ? `${limiteGlobal.percentualConsumido}% usado · + ${formatarMoeda(
                    limiteGlobal.restante
                  )} disponíveis`
                : `${limiteGlobal.percentualConsumido}% usado · Excedido em ${formatarMoeda(
                    Math.abs(limiteGlobal.restante)
                  )}`
              : 'Configure na aba Limites'
          }
          tipo={
            !limiteGlobal
              ? 'neutro'
              : limiteGlobal.status === 'excedido'
                ? 'despesa'
                : limiteGlobal.status === 'alerta'
                  ? 'alerta'
                  : 'receita'
          }
        />
      </div>

      {dadosCartoes && dadosCartoes.cartoes.length > 0 && faturaAtualConsolidada && (
        <div className="rounded-2xl border border-border bg-surface p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <CreditCard className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[0.8125rem] font-medium text-ink-muted">
                Cartões de crédito ({dadosCartoes.cartoes.length}), fatura atual incluída no limite mensal
              </p>
              <p className="text-[0.9375rem] text-ink-secondary mt-0.5 tabular-nums">
                Fatura {formatarCompetencia(faturaAtualConsolidada.competencia)}:{' '}
                <strong className="font-bold text-ink">
                  {formatarMoeda(faturaAtualConsolidada.total)}
                </strong>{' '}
                de {formatarMoeda(faturaAtualConsolidada.limiteTotal)} (
                <span
                  className={
                    faturaAtualConsolidada.percentualConsumido >= 100
                      ? 'font-semibold text-expense-text'
                      : faturaAtualConsolidada.percentualConsumido >= 80
                        ? 'font-semibold text-alert-text'
                        : 'font-semibold text-income-text'
                  }
                >
                  {faturaAtualConsolidada.percentualConsumido}%
                </span>
                )
              </p>
            </div>
          </div>

          {proximaFaturaConsolidada && (
            <div className="sm:text-right">
              <p className="text-[0.8125rem] text-ink-muted">
                Próxima fatura ({formatarCompetencia(proximaFaturaConsolidada.competencia)})
              </p>
              <p className="text-[0.9375rem] font-bold text-ink tabular-nums">
                {formatarMoeda(proximaFaturaConsolidada.total)}
              </p>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <section className="lg:col-span-3 rounded-2xl border border-border bg-surface p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-[1.125rem] font-semibold text-ink flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" />
              Gastos do mês por categoria
            </h2>
          </div>

          {dadosGrafico.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-[0.9375rem] text-ink-muted">
              Nenhum gasto registrado neste mês ainda.
            </div>
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dadosGrafico} margin={{ top: 8, right: 12, left: 0, bottom: 24 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E7E5DC" />
                  <XAxis
                    dataKey="categoria"
                    tick={{ fill: '#566978', fontSize: 12 }}
                    axisLine={{ stroke: '#DFDDD4' }}
                    tickLine={false}
                    angle={-15}
                    textAnchor="end"
                  />
                  <YAxis
                    tick={{ fill: '#566978', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `R$${v}`}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(15, 61, 94, 0.05)' }}
                    formatter={(value: number) => [formatarMoeda(value), 'Total']}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #DFDDD4',
                      borderRadius: '0.75rem',
                      color: '#102332',
                      boxShadow: '0 8px 24px rgba(15, 61, 94, 0.08)',
                    }}
                  />
                  <Bar dataKey="valor" radius={[8, 8, 0, 0]} maxBarSize={48}>
                    {dadosGrafico.map((entry, idx) => (
                      <Cell
                        key={entry.categoria}
                        fill={CORES_GRAFICO[idx % CORES_GRAFICO.length]}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="lg:col-span-2 rounded-2xl border border-border bg-surface p-6">
          <h2 className="text-[1.125rem] font-semibold text-ink mb-5">
            Acompanhamento de limites
          </h2>

          {limites.length === 0 ? (
            <p className="text-[0.9375rem] text-ink-muted">
              Você ainda não criou limites de gasto. Acesse a aba <strong className="text-ink">Limites</strong> para
              definir metas mensais.
            </p>
          ) : (
            <div className="space-y-5">
              {limites.map((limite) => {
                const largura = Math.min(100, limite.percentualConsumido)
                const corBarra =
                  limite.status === 'excedido'
                    ? 'bg-expense'
                    : limite.status === 'alerta'
                      ? 'bg-alert'
                      : 'bg-income'

                const corPercentual =
                  limite.status === 'excedido'
                    ? 'text-expense-text'
                    : limite.status === 'alerta'
                      ? 'text-alert-text'
                      : 'text-income-text'

                return (
                  <div key={limite.id} className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-[0.9375rem]">
                      <span className="font-semibold text-ink flex items-center gap-1.5 min-w-0 truncate">
                        {limite.status === 'excedido' ? (
                          <Flame className="h-4 w-4 shrink-0 text-expense" />
                        ) : limite.status === 'alerta' ? (
                          <AlertTriangle className="h-4 w-4 shrink-0 text-alert" />
                        ) : (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-income" />
                        )}
                        <span className="truncate">
                          {limite.categoria ? capitalizar(limite.categoria) : 'Limite mensal global'}
                        </span>
                      </span>
                      <span className={`text-[0.8125rem] font-semibold tabular-nums shrink-0 ${corPercentual}`}>
                        {limite.percentualConsumido}%
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-canvas overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${corBarra}`}
                        style={{ width: `${largura}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[0.8125rem] text-ink-muted tabular-nums">
                      <span>{formatarMoeda(limite.gastoAtual)} gastos</span>
                      <span>Meta: {formatarMoeda(limite.valorLimite)}</span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

function CardKpi({
  titulo,
  valor,
  detalhe,
  tipo = 'neutro',
}: {
  titulo: string
  valor: string
  detalhe: string
  tipo?: 'neutro' | 'receita' | 'despesa' | 'alerta'
}) {
  const borda =
    tipo === 'despesa'
      ? 'border-border'
      : tipo === 'alerta'
        ? 'border-alert-border'
        : tipo === 'receita'
          ? 'border-income-border'
          : 'border-border'

  const corValor =
    tipo === 'despesa'
      ? 'text-expense-text'
      : tipo === 'alerta'
        ? 'text-alert-text'
        : tipo === 'receita'
          ? 'text-income-text'
          : 'text-ink'

  return (
    <div className={`rounded-2xl border ${borda} bg-surface p-5`}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-[0.8125rem] font-medium text-ink-muted">{titulo}</p>
        {tipo === 'despesa' && (
          <ArrowDownRight className="h-4 w-4 text-expense shrink-0" aria-hidden="true" />
        )}
        {tipo === 'receita' && (
          <ArrowUpRight className="h-4 w-4 text-income shrink-0" aria-hidden="true" />
        )}
        {tipo === 'alerta' && (
          <AlertTriangle className="h-4 w-4 text-alert shrink-0" aria-hidden="true" />
        )}
      </div>
      <p className={`mt-2 text-2xl font-bold tracking-[-0.025em] tabular-nums ${corValor}`}>
        {valor}
      </p>
      <p className="mt-1.5 text-[0.8125rem] text-ink-muted tabular-nums">{detalhe}</p>
    </div>
  )
}
