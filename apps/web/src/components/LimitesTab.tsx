import { useState, type FormEvent } from 'react'
import { ShieldAlert, Trash2, AlertTriangle, Flame, CheckCircle2, Tag } from 'lucide-react'
import { api } from '../lib/api'
import type { LimiteComConsumo } from '../types'
import { capitalizar, formatarMoeda } from '../lib/format'
import { NumberInput, SelectInput } from './ui'

interface LimitesTabProps {
  limites: LimiteComConsumo[]
  categorias: string[]
  onAdicionarCategoria: (categoria: string) => void
  onAtualizar: () => Promise<void>
}

export function LimitesTab({
  limites,
  categorias,
  onAdicionarCategoria,
  onAtualizar,
}: LimitesTabProps) {
  const [tipo, setTipo] = useState<'global' | 'categoria'>('global')
  const [categoria, setCategoria] = useState(categorias[0] || 'alimentação')
  const [valorLimite, setValorLimite] = useState('')
  const [alertaPercentual, setAlertaPercentual] = useState('80')
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  async function handleSalvar(e: FormEvent) {
    e.preventDefault()
    setErro(null)
    setSalvando(true)
    try {
      await api.definirLimite({
        categoria: tipo === 'global' ? null : categoria,
        valorLimite: Number(valorLimite.replace(',', '.')),
        alertaPercentual: Number(alertaPercentual),
      })
      setValorLimite('')
      await onAtualizar()
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao salvar limite.')
    } finally {
      setSalvando(false)
    }
  }

  async function handleRemover(id: string) {
    setErro(null)
    try {
      await api.removerLimite(id)
      await onAtualizar()
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao remover limite.')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-2xl font-bold tracking-[-0.025em] text-ink">
          Limites mensais
        </h1>
        <p className="text-[0.8125rem] text-ink-muted">
          Defina tetos de gasto e receba alertas antes de ultrapassar sua meta
        </p>
      </div>

      <form
        onSubmit={handleSalvar}
        className="rounded-2xl border border-border bg-surface p-6 space-y-5"
      >
        <h2 className="text-[1.125rem] font-semibold text-ink flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-primary" />
          Criar ou atualizar limite mensal
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <SelectInput
            label="Tipo de limite"
            value={tipo}
            onChange={(valor) => setTipo(valor as 'global' | 'categoria')}
            options={[
              { value: 'global', label: 'Limite mensal global' },
              { value: 'categoria', label: 'Limite por categoria' },
            ]}
          />

          {tipo === 'categoria' && (
            <SelectInput
              label="Categoria"
              required
              searchable
              creatable
              leftIcon={<Tag className="h-4 w-4" />}
              placeholder="Selecione ou crie"
              searchPlaceholder="Buscar ou criar categoria..."
              createButtonLabel="Nova categoria"
              value={categoria}
              onChange={setCategoria}
              onCreateOption={onAdicionarCategoria}
              options={categorias.map((c) => ({
                value: c,
                label: capitalizar(c),
              }))}
            />
          )}

          <NumberInput
            label="Valor limite"
            prefix="R$"
            min={1}
            required
            placeholder="0,00"
            value={valorLimite}
            onValueChange={setValorLimite}
          />

          <NumberInput
            label="Alertar ao atingir"
            allowDecimal={false}
            min={1}
            max={100}
            suffix="%"
            required
            placeholder="80"
            value={alertaPercentual}
            onValueChange={setAlertaPercentual}
            title="Percentual para emitir alerta no dashboard e WhatsApp"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
          <p className="text-[0.8125rem] text-ink-muted max-w-2xl">
            O limite mensal soma seus gastos do mês junto com a fatura atual dos seus cartões de
            crédito. Ao atingir o alerta ou ultrapassar 100%, você também recebe um aviso.
          </p>
          <button
            type="submit"
            disabled={salvando}
            className="rounded-xl bg-primary px-5 py-2.5 text-[0.9375rem] font-semibold text-white transition-colors duration-150 hover:bg-primary-hover disabled:opacity-50 shrink-0"
          >
            {salvando ? 'Salvando...' : 'Salvar limite'}
          </button>
        </div>

        {erro && (
          <p className="rounded-xl border border-expense-border bg-expense-soft px-3.5 py-2.5 text-[0.8125rem] font-medium text-expense-text">
            {erro}
          </p>
        )}
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {limites.length === 0 ? (
          <div className="md:col-span-2 rounded-2xl border border-border bg-surface p-10 text-center text-[0.9375rem] text-ink-muted">
            Nenhum limite configurado ainda.
          </div>
        ) : (
          limites.map((limite) => {
            const corBarra =
              limite.status === 'excedido'
                ? 'bg-expense'
                : limite.status === 'alerta'
                  ? 'bg-alert'
                  : 'bg-income'

            const bordaCard =
              limite.status === 'excedido'
                ? 'border-expense-border'
                : limite.status === 'alerta'
                  ? 'border-alert-border'
                  : 'border-border'

            return (
              <div
                key={limite.id}
                className={`rounded-2xl border ${bordaCard} bg-surface p-5 space-y-3.5`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-[1.125rem] font-semibold text-ink flex items-center gap-2">
                      {limite.status === 'excedido' ? (
                        <Flame className="h-4 w-4 text-expense" />
                      ) : limite.status === 'alerta' ? (
                        <AlertTriangle className="h-4 w-4 text-alert" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4 text-income" />
                      )}
                      {limite.categoria ? capitalizar(limite.categoria) : 'Limite mensal global'}
                    </h3>
                    <p className="text-[0.8125rem] text-ink-muted mt-0.5 tabular-nums">
                      Alerta configurado em {limite.alertaPercentual}%
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemover(limite.id)}
                    className="rounded-lg p-1.5 text-ink-muted transition-[background-color,color] duration-150 hover:bg-expense-soft hover:text-expense-text"
                    title="Remover limite"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="h-2.5 w-full rounded-full bg-canvas overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${corBarra}`}
                    style={{ width: `${Math.min(100, limite.percentualConsumido)}%` }}
                  />
                </div>

                <div className="flex justify-between text-[0.8125rem] text-ink-secondary tabular-nums">
                  <span>
                    Gasto: <strong className="text-ink">{formatarMoeda(limite.gastoAtual)}</strong> (
                    {limite.percentualConsumido}%)
                  </span>
                  <span>
                    Limite: <strong className="text-ink">{formatarMoeda(limite.valorLimite)}</strong>
                  </span>
                </div>

                <p
                  className={`text-[0.8125rem] font-semibold tabular-nums ${
                    limite.restante >= 0 ? 'text-income-text' : 'text-expense-text'
                  }`}
                >
                  {limite.restante >= 0
                    ? `+ ${formatarMoeda(limite.restante)} disponíveis`
                    : `− ${formatarMoeda(Math.abs(limite.restante))} além do limite`}
                </p>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
