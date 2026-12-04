import { useMemo, useState, type FormEvent } from 'react'
import {
  Plus,
  Pencil,
  Trash2,
  Check,
  X,
  Tag,
  CreditCard,
  Banknote,
  QrCode,
  WalletCards,
  AlertTriangle,
} from 'lucide-react'
import { api } from '../lib/api'
import type {
  CartaoComFaturas,
  FormaPagamento,
  GastoItem,
  LimiteComConsumo,
  TipoPeriodo,
} from '../types'
import { capitalizar, formatarDataHora, formatarMoeda } from '../lib/format'
import { DateInput, NumberInput, SelectInput, TextInput } from './ui'

interface GastosTabProps {
  gastos: GastoItem[]
  categorias: string[]
  cartoes: CartaoComFaturas[]
  periodo: TipoPeriodo
  categoriaFiltro: string
  onChangePeriodo: (p: TipoPeriodo) => void
  onChangeCategoriaFiltro: (c: string) => void
  onAdicionarCategoria: (categoria: string) => void
  onIrParaCartoes: () => void
  onAtualizar: () => Promise<void>
}

const OPCOES_PAGAMENTO: Array<{
  id: FormaPagamento
  label: string
  icone: typeof CreditCard
}> = [
  { id: 'debito', label: 'Débito', icone: WalletCards },
  { id: 'pix', label: 'Pix', icone: QrCode },
  { id: 'dinheiro', label: 'Dinheiro', icone: Banknote },
  { id: 'credito', label: 'Crédito', icone: CreditCard },
]

function labelFormaPagamento(forma?: FormaPagamento | null): string {
  if (forma === 'debito') return 'Débito'
  if (forma === 'pix') return 'Pix'
  if (forma === 'dinheiro') return 'Dinheiro'
  if (forma === 'credito') return 'Crédito'
  return 'Não informado'
}

export function GastosTab({
  gastos,
  categorias,
  cartoes,
  periodo,
  categoriaFiltro,
  onChangePeriodo,
  onChangeCategoriaFiltro,
  onAdicionarCategoria,
  onIrParaCartoes,
  onAtualizar,
}: GastosTabProps) {
  const [formaPagamento, setFormaPagamento] = useState<FormaPagamento>('pix')
  const [novaCategoria, setNovaCategoria] = useState('')
  const [novoValor, setNovoValor] = useState('')
  const [dataGasto, setDataGasto] = useState(() => new Date().toISOString().slice(0, 10))

  // Campos exclusivos para crédito
  const [cartaoId, setCartaoId] = useState('')
  const [descricaoCredito, setDescricaoCredito] = useState('')
  const [modalidadeCredito, setModalidadeCredito] = useState<'avista' | 'parcelado'>('avista')
  const [quantidadeParcelas, setQuantidadeParcelas] = useState('2')

  const [erro, setErro] = useState<string | null>(null)
  const [mensagemSucesso, setMensagemSucesso] = useState<string | null>(null)
  const [alertasLimite, setAlertasLimite] = useState<LimiteComConsumo[]>([])
  const [salvando, setSalvando] = useState(false)

  const [editandoId, setEditandoId] = useState<string | null>(null)
  const [editCategoria, setEditCategoria] = useState('')
  const [editValor, setEditValor] = useState('')
  const [editFormaPagamento, setEditFormaPagamento] = useState<string>('')

  const cartaoSelecionadoId = cartaoId || cartoes[0]?.id || ''

  const valorParcelaPreview = useMemo(() => {
    if (formaPagamento !== 'credito' || modalidadeCredito !== 'parcelado') return null
    const total = Number(novoValor.replace(',', '.'))
    const qtd = Number(quantidadeParcelas)
    if (!Number.isFinite(total) || total <= 0 || !Number.isInteger(qtd) || qtd < 2) {
      return null
    }
    return total / qtd
  }, [formaPagamento, modalidadeCredito, novoValor, quantidadeParcelas])

  async function handleCriar(e: FormEvent) {
    e.preventDefault()
    setErro(null)
    setMensagemSucesso(null)
    setAlertasLimite([])
    setSalvando(true)

    try {
      const valorNumerico = Number(novoValor.replace(',', '.'))

      if (formaPagamento === 'credito') {
        if (!cartaoSelecionadoId) {
          setErro('Cadastre um cartão de crédito na aba Cartões para lançar no crédito.')
          return
        }

        const totalParcelas =
          modalidadeCredito === 'parcelado' ? Number(quantidadeParcelas) : 1
        const descricaoFinal =
          descricaoCredito.trim() || capitalizar(novaCategoria || 'Compra no cartão')

        const resultado = await api.registrarCompraCartao(cartaoSelecionadoId, {
          descricao: descricaoFinal,
          categoria: novaCategoria || undefined,
          valorTotal: valorNumerico,
          totalParcelas,
          dataCompra: dataGasto ? `${dataGasto}T12:00:00` : undefined,
        })

        setAlertasLimite(resultado.alertasLimite || [])
        setMensagemSucesso(
          totalParcelas > 1
            ? `Compra registrada no cartão ${resultado.cartaoNome} (${totalParcelas}x de ${formatarMoeda(resultado.valorParcela)}).`
            : `Compra à vista registrada no cartão ${resultado.cartaoNome} (${formatarMoeda(resultado.valorTotal)}).`
        )
        setNovaCategoria('')
        setNovoValor('')
        setDescricaoCredito('')
        setModalidadeCredito('avista')
        setQuantidadeParcelas('2')
      } else {
        const resultado = await api.criarGasto({
          categoria: novaCategoria,
          valor: valorNumerico,
          formaPagamento,
          data: dataGasto ? `${dataGasto}T12:00:00` : undefined,
        })
        setAlertasLimite(resultado.alertasLimite || [])
        setNovaCategoria('')
        setNovoValor('')
      }

      await onAtualizar()
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao registrar gasto.')
    } finally {
      setSalvando(false)
    }
  }

  function iniciarEdicao(gasto: GastoItem) {
    setEditandoId(gasto.id)
    setEditCategoria(gasto.categoria)
    setEditValor(String(gasto.valor))
    setEditFormaPagamento(gasto.formaPagamento || '')
  }

  async function salvarEdicao(id: string) {
    setErro(null)
    try {
      await api.editarGasto(id, {
        categoria: editCategoria,
        valor: Number(editValor.replace(',', '.')),
        formaPagamento: (editFormaPagamento || null) as FormaPagamento | null,
      })
      setEditandoId(null)
      await onAtualizar()
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao editar gasto.')
    }
  }

  async function handleExcluir(id: string) {
    setErro(null)
    try {
      await api.excluirGasto(id)
      await onAtualizar()
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao excluir gasto.')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-2xl font-bold tracking-[-0.025em] text-ink">
          Lançamentos e histórico
        </h1>
        <p className="text-[0.8125rem] text-ink-muted">
          Registre novas saídas e consulte seus gastos por período
        </p>
      </div>

      <form
        onSubmit={handleCriar}
        className="rounded-2xl border border-border bg-surface p-6 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[1.125rem] font-semibold text-ink flex items-center gap-2">
            <Plus className="h-4 w-4 text-primary" />
            Novo gasto
          </h2>

          <div
            role="group"
            aria-label="Forma de pagamento"
            className="inline-flex flex-wrap rounded-xl border border-border bg-surface-subtle p-1 gap-1"
          >
            {OPCOES_PAGAMENTO.map((opcao) => {
              const Icone = opcao.icone
              const ativo = formaPagamento === opcao.id
              return (
                <button
                  key={opcao.id}
                  type="button"
                  onClick={() => {
                    setFormaPagamento(opcao.id)
                    setErro(null)
                    setMensagemSucesso(null)
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[0.8125rem] font-semibold transition-[background-color,color] duration-150 ${
                    ativo
                      ? 'bg-primary text-white shadow-xs'
                      : 'text-ink-muted hover:text-ink hover:bg-surface'
                  }`}
                >
                  <Icone className="h-3.5 w-3.5" />
                  {opcao.label}
                </button>
              )
            })}
          </div>
        </div>

        {formaPagamento === 'credito' && cartoes.length === 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary-border bg-primary-soft p-4 text-[0.9375rem] text-primary">
            <p>
              Você ainda não tem nenhum cartão de crédito cadastrado. Cadastre um cartão para
              lançar compras à vista ou parceladas no crédito.
            </p>
            <button
              type="button"
              onClick={onIrParaCartoes}
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-[0.8125rem] font-semibold text-white transition-colors duration-150 hover:bg-primary-hover shrink-0"
            >
              <CreditCard className="h-3.5 w-3.5" />
              Ir para Cartões
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <SelectInput
                label="Categoria"
                required
                searchable
                creatable
                leftIcon={<Tag className="h-4 w-4" />}
                placeholder="Selecione ou crie"
                searchPlaceholder="Buscar ou criar categoria..."
                createButtonLabel="Nova categoria"
                value={novaCategoria}
                onChange={setNovaCategoria}
                onCreateOption={onAdicionarCategoria}
                options={categorias.map((c) => ({
                  value: c,
                  label: capitalizar(c),
                }))}
              />

              <NumberInput
                label={formaPagamento === 'credito' ? 'Valor total' : 'Valor'}
                prefix="R$"
                min={0.01}
                required
                placeholder="0,00"
                value={novoValor}
                onValueChange={setNovoValor}
              />

              <DateInput
                label="Data"
                value={dataGasto}
                onChange={setDataGasto}
              />

              {formaPagamento === 'credito' ? (
                <SelectInput
                  label="Cartão de crédito"
                  value={cartaoSelecionadoId}
                  onChange={setCartaoId}
                  options={cartoes.map((c) => ({
                    value: c.id,
                    label: c.nome,
                  }))}
                />
              ) : (
                <div className="flex items-end">
                  <button
                    type="submit"
                    disabled={salvando}
                    className="w-full rounded-xl bg-primary px-4 py-2.5 text-[0.9375rem] font-semibold text-white transition-colors duration-150 hover:bg-primary-hover disabled:opacity-50"
                  >
                    {salvando ? 'Salvando...' : 'Adicionar gasto'}
                  </button>
                </div>
              )}
            </div>

            {formaPagamento === 'credito' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 items-end rounded-xl bg-surface-subtle p-4">
                <TextInput
                  label="Descrição (opcional)"
                  type="text"
                  placeholder="Ex.: Notebook, Mercado"
                  value={descricaoCredito}
                  onChange={(e) => setDescricaoCredito(e.target.value)}
                />

                <div className="space-y-1.5">
                  <span className="block text-[0.8125rem] font-medium text-ink-secondary">
                    Condição no crédito
                  </span>
                  <div className="grid grid-cols-2 rounded-xl border border-border bg-surface p-1">
                    <button
                      type="button"
                      onClick={() => setModalidadeCredito('avista')}
                      className={`rounded-lg py-1.5 text-[0.8125rem] font-semibold transition-[background-color,color] duration-150 ${
                        modalidadeCredito === 'avista'
                          ? 'bg-primary text-white'
                          : 'text-ink-muted hover:text-ink'
                      }`}
                    >
                      À vista
                    </button>
                    <button
                      type="button"
                      onClick={() => setModalidadeCredito('parcelado')}
                      className={`rounded-lg py-1.5 text-[0.8125rem] font-semibold transition-[background-color,color] duration-150 ${
                        modalidadeCredito === 'parcelado'
                          ? 'bg-primary text-white'
                          : 'text-ink-muted hover:text-ink'
                      }`}
                    >
                      Parcelado
                    </button>
                  </div>
                </div>

                {modalidadeCredito === 'parcelado' ? (
                  <NumberInput
                    label="Quantas vezes (2x a 60x)"
                    allowDecimal={false}
                    min={2}
                    max={60}
                    suffix="x"
                    required
                    value={quantidadeParcelas}
                    onValueChange={setQuantidadeParcelas}
                  />
                ) : (
                  <div className="hidden lg:block" />
                )}

                <button
                  type="submit"
                  disabled={salvando}
                  className="w-full rounded-xl bg-primary px-4 py-2.5 text-[0.9375rem] font-semibold text-white transition-colors duration-150 hover:bg-primary-hover disabled:opacity-50"
                >
                  {salvando ? 'Registrando...' : 'Registrar no crédito'}
                </button>

                {valorParcelaPreview !== null && (
                  <p className="sm:col-span-2 lg:col-span-4 text-[0.8125rem] text-primary tabular-nums">
                    Parcelamento: <strong>{quantidadeParcelas}x</strong> de{' '}
                    <strong>{formatarMoeda(valorParcelaPreview)}</strong> (a parcela da fatura atual
                    já entra no seu limite mensal).
                  </p>
                )}
              </div>
            )}
          </>
        )}

        {mensagemSucesso && (
          <p className="rounded-xl border border-income-border bg-income-soft px-3.5 py-2.5 text-[0.8125rem] font-medium text-income-text">
            {mensagemSucesso}
          </p>
        )}

        {alertasLimite.length > 0 && (
          <div className="rounded-xl border border-alert-border bg-alert-soft px-4 py-3 text-[0.8125rem] text-alert-text space-y-1">
            <p className="font-semibold flex items-center gap-1.5">
              <AlertTriangle className="h-4 w-4 text-alert" />
              Atenção ao limite mensal:
            </p>
            {alertasLimite.map((alerta) => (
              <p key={alerta.id} className="tabular-nums">
                {alerta.categoria ? capitalizar(alerta.categoria) : 'Limite mensal global'}:{' '}
                <strong>{formatarMoeda(alerta.gastoAtual)}</strong> /{' '}
                {formatarMoeda(alerta.valorLimite)} ({alerta.percentualConsumido}%)
              </p>
            ))}
          </div>
        )}

        {erro && (
          <p className="rounded-xl border border-expense-border bg-expense-soft px-3.5 py-2.5 text-[0.8125rem] font-medium text-expense-text">
            {erro}
          </p>
        )}
      </form>

      <section className="rounded-2xl border border-border bg-surface p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <h2 className="text-[1.125rem] font-semibold text-ink">Histórico de gastos</h2>
          <div className="flex flex-wrap items-center gap-2.5">
            <div
              role="group"
              aria-label="Período"
              className="inline-flex rounded-xl border border-border bg-surface-subtle p-0.5"
            >
              {(['dia', 'semana', 'mes'] as TipoPeriodo[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => onChangePeriodo(p)}
                  className={`rounded-lg px-3 py-1.5 text-[0.8125rem] font-semibold transition-[background-color,color] duration-150 ${
                    periodo === p
                      ? 'bg-primary text-white'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {p === 'dia' ? 'Hoje' : p === 'semana' ? 'Semana' : 'Mês'}
                </button>
              ))}
            </div>

            <SelectInput
              size="sm"
              align="right"
              containerClassName="min-w-44"
              value={categoriaFiltro}
              onChange={onChangeCategoriaFiltro}
              options={[
                { value: '', label: 'Todas as categorias' },
                ...categorias.map((c) => ({ value: c, label: capitalizar(c) })),
              ]}
            />
          </div>
        </div>

        {gastos.length === 0 ? (
          <p className="py-10 text-center text-[0.9375rem] text-ink-muted">
            Nenhum gasto encontrado para o filtro selecionado.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[0.9375rem]">
              <thead className="border-b border-border text-[0.8125rem] font-semibold text-ink-muted">
                <tr>
                  <th className="py-3 pr-4 font-semibold">Data</th>
                  <th className="py-3 pr-4 font-semibold">Categoria</th>
                  <th className="py-3 pr-4 font-semibold">Pagamento</th>
                  <th className="py-3 pr-4 text-right font-semibold">Valor</th>
                  <th className="py-3 text-right font-semibold">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {gastos.map((gasto) => (
                  <tr
                    key={gasto.id}
                    className="transition-colors duration-150 hover:bg-surface-subtle"
                  >
                    <td className="py-3.5 pr-4 text-[0.8125rem] text-ink-muted whitespace-nowrap tabular-nums">
                      {formatarDataHora(gasto.data)}
                    </td>
                    <td className="py-3.5 pr-4">
                      {editandoId === gasto.id ? (
                        <SelectInput
                          size="sm"
                          searchable
                          creatable
                          searchPlaceholder="Buscar ou criar..."
                          value={editCategoria}
                          onChange={setEditCategoria}
                          onCreateOption={onAdicionarCategoria}
                          containerClassName="min-w-44"
                          options={categorias.map((c) => ({
                            value: c,
                            label: capitalizar(c),
                          }))}
                        />
                      ) : (
                        <span className="font-semibold text-ink">
                          {capitalizar(gasto.categoria)}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 pr-4 whitespace-nowrap">
                      {editandoId === gasto.id ? (
                        <SelectInput
                          size="sm"
                          value={editFormaPagamento}
                          onChange={setEditFormaPagamento}
                          containerClassName="min-w-32"
                          options={[
                            { value: '', label: 'Não informado' },
                            { value: 'debito', label: 'Débito' },
                            { value: 'pix', label: 'Pix' },
                            { value: 'dinheiro', label: 'Dinheiro' },
                            { value: 'credito', label: 'Crédito' },
                          ]}
                        />
                      ) : (
                        <span className="text-[0.8125rem] text-ink-secondary">
                          {labelFormaPagamento(gasto.formaPagamento)}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 pr-4 text-right font-semibold whitespace-nowrap tabular-nums">
                      {editandoId === gasto.id ? (
                        <NumberInput
                          size="sm"
                          prefix="R$"
                          value={editValor}
                          onValueChange={setEditValor}
                          className="text-right"
                          containerClassName="w-32 ml-auto"
                        />
                      ) : (
                        <span className="text-expense-text">
                          − {formatarMoeda(gasto.valor)}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 text-right whitespace-nowrap">
                      {editandoId === gasto.id ? (
                        <div className="inline-flex gap-1">
                          <button
                            type="button"
                            onClick={() => salvarEdicao(gasto.id)}
                            className="rounded-lg p-1.5 text-income-text transition-colors duration-150 hover:bg-income-soft"
                            title="Salvar"
                          >
                            <Check className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditandoId(null)}
                            className="rounded-lg p-1.5 text-ink-muted transition-colors duration-150 hover:bg-surface-subtle hover:text-ink"
                            title="Cancelar"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex gap-1">
                          <button
                            type="button"
                            onClick={() => iniciarEdicao(gasto)}
                            className="rounded-lg p-1.5 text-ink-muted transition-[background-color,color] duration-150 hover:bg-surface-subtle hover:text-ink"
                            title="Editar"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleExcluir(gasto.id)}
                            className="rounded-lg p-1.5 text-ink-muted transition-[background-color,color] duration-150 hover:bg-expense-soft hover:text-expense-text"
                            title="Excluir"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
