import { auth } from './firebase'
import type {
  CodigoVinculacao,
  CompraCartaoRegistrada,
  FormaPagamento,
  GastoItem,
  LimiteComConsumo,
  PerfilUsuario,
  RespostaCartoesFaturas,
  ResumoGastos,
  TipoPeriodo,
} from '../types'

const API_BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')

async function requisitar<T>(caminho: string, opcoes: RequestInit = {}): Promise<T> {
  const usuarioAtual = auth?.currentUser
  const token = usuarioAtual ? await usuarioAtual.getIdToken() : null

  if (!token) {
    throw new Error('Usuário não autenticado.')
  }

  const resposta = await fetch(`${API_BASE_URL}${caminho}`, {
    ...opcoes,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(opcoes.headers || {}),
    },
  })

  const corpo = await resposta.json().catch(() => ({}))
  if (!resposta.ok) {
    throw new Error(corpo.erro || `Erro na requisição (${resposta.status})`)
  }

  return corpo as T
}

export const api = {
  obterPerfil: () => requisitar<PerfilUsuario>('/api/me'),

  listarCategorias: () =>
    requisitar<{ categorias: string[] }>('/api/categorias').then((r) => r.categorias),

  obterResumo: (periodo: TipoPeriodo) =>
    requisitar<ResumoGastos>(`/api/resumo?periodo=${periodo}`),

  listarGastos: (periodo: TipoPeriodo, categoria?: string) => {
    const params = new URLSearchParams({ periodo })
    if (categoria) params.set('categoria', categoria)
    return requisitar<{ itens: GastoItem[] }>(`/api/gastos?${params.toString()}`).then(
      (r) => r.itens
    )
  },

  criarGasto: (payload: {
    categoria: string
    valor: number
    data?: string
    formaPagamento?: FormaPagamento | null
  }) =>
    requisitar<GastoItem & { alertasLimite?: LimiteComConsumo[] }>('/api/gastos', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  editarGasto: (
    id: string,
    payload: {
      categoria?: string
      valor?: number
      data?: string
      formaPagamento?: FormaPagamento | null
    }
  ) =>
    requisitar<GastoItem>(`/api/gastos/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  excluirGasto: (id: string) =>
    requisitar<{ removido: boolean; id: string }>(`/api/gastos/${id}`, {
      method: 'DELETE',
    }),

  listarLimites: () =>
    requisitar<{ itens: LimiteComConsumo[] }>('/api/limites').then((r) => r.itens),

  definirLimite: (payload: {
    categoria: string | null
    valorLimite: number
    alertaPercentual: number
  }) =>
    requisitar('/api/limites', {
      method: 'PUT',
      body: JSON.stringify({ ...payload, periodo: 'mensal' }),
    }),

  removerLimite: (id: string) =>
    requisitar<{ removido: boolean; id: string }>(`/api/limites/${id}`, {
      method: 'DELETE',
    }),

  gerarCodigoVinculacao: () =>
    requisitar<CodigoVinculacao>('/api/whatsapp/codigo-vinculacao', {
      method: 'POST',
    }),

  listarCartoes: (meses = 6) =>
    requisitar<RespostaCartoesFaturas>(`/api/cartoes?meses=${meses}`),

  cadastrarCartao: (payload: {
    nome: string
    limiteFatura: number
    diaFechamento: number
    diaVencimento: number
    alertaPercentual?: number
  }) =>
    requisitar('/api/cartoes', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  atualizarCartao: (
    id: string,
    payload: {
      nome?: string
      limiteFatura?: number
      diaFechamento?: number
      diaVencimento?: number
      alertaPercentual?: number
    }
  ) =>
    requisitar(`/api/cartoes/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  removerCartao: (id: string) =>
    requisitar<{ removido: boolean; id: string }>(`/api/cartoes/${id}`, {
      method: 'DELETE',
    }),

  registrarCompraCartao: (
    cartaoId: string,
    payload: {
      descricao: string
      categoria?: string
      valorTotal: number
      totalParcelas: number
      dataCompra?: string
    }
  ) =>
    requisitar<CompraCartaoRegistrada>(`/api/cartoes/${cartaoId}/compras`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  excluirCompraCartao: (id: string) =>
    requisitar<{ removido: boolean; id: string }>(`/api/compras-cartao/${id}`, {
      method: 'DELETE',
    }),
}
