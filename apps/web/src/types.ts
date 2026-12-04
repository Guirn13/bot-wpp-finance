export interface PerfilUsuario {
  id: string
  firebaseUid: string
  email: string | null
  nome: string
  whatsappId: string | null
  whatsappVinculado: boolean
}

export type FormaPagamento = 'debito' | 'pix' | 'dinheiro' | 'credito'

export interface GastoItem {
  id: string
  categoria: string
  valor: number
  data: string
  formaPagamento?: FormaPagamento | null
}

export interface ResumoGastos {
  tipoPeriodo: 'dia' | 'semana' | 'mes'
  inicio: string
  fim: string
  usuarioCadastrado: boolean
  total: number
  quantidade: number
  porCategoria: Record<string, number>
  itens: GastoItem[]
}

export type StatusLimite = 'ok' | 'alerta' | 'excedido'

export interface LimiteComConsumo {
  id: string
  categoria: string | null
  periodo: 'mensal'
  valorLimite: number
  alertaPercentual: number
  gastoAtual: number
  restante: number
  percentualConsumido: number
  status: StatusLimite
}

export interface CodigoVinculacao {
  codigo: string
  expiraEm: string
}

export type TipoPeriodo = 'dia' | 'semana' | 'mes'

export interface ParcelaFatura {
  compraId: string
  cartaoId: string
  descricao: string
  categoria: string
  numeroParcela: number
  totalParcelas: number
  valor: number
  competencia: string
  dataCompra: string
}

export interface FaturaMensal {
  competencia: string
  limiteFatura: number
  total: number
  restante: number
  percentualConsumido: number
  status: StatusLimite
  quantidadeParcelas: number
  parcelas: ParcelaFatura[]
}

export interface CartaoComFaturas {
  id: string
  nome: string
  limiteFatura: number
  diaFechamento: number
  diaVencimento: number
  alertaPercentual: number
  competenciaAtual: string
  faturaAtual: FaturaMensal
  totalComprometidoFuturo: number
  faturas: FaturaMensal[]
}

export interface ConsolidadoFaturaMensal {
  competencia: string
  total: number
  limiteTotal: number
  restante: number
  percentualConsumido: number
  quantidadeParcelas: number
  porCartao: Array<{
    cartaoId: string
    nome: string
    total: number
    limiteFatura: number
    status: StatusLimite
  }>
}

export interface CompraCartaoItem {
  id: string
  cartaoId: string
  descricao: string
  categoria: string
  valorTotal: number
  totalParcelas: number
  dataCompra: string
  competenciaPrimeiraFatura: string
}

export interface RespostaCartoesFaturas {
  usuarioCadastrado: boolean
  cartoes: CartaoComFaturas[]
  consolidadoMensal: ConsolidadoFaturaMensal[]
  comprasAtivas: CompraCartaoItem[]
}

export interface AlertaFaturaCompra {
  cartaoNome: string
  competencia: string
  total: number
  limiteFatura: number
  percentualConsumido: number
  status: StatusLimite
}

export interface CompraCartaoRegistrada {
  id: string
  cartaoId: string
  cartaoNome: string
  descricao: string
  categoria: string
  valorTotal: number
  totalParcelas: number
  valorParcela: number
  dataCompra: string
  competenciaPrimeiraFatura: string
  competenciaUltimaFatura: string
  alertasFatura: AlertaFaturaCompra[]
  alertasLimite?: LimiteComConsumo[]
}
