const { ICompraCartaoRepository } = require('../../application/ports/out/ICompraCartaoRepository')
const { traduzirErroSupabase } = require('./supabaseErrors')
const { CompraCartao } = require('../../domain/entities/CompraCartao')

const TABELA_COMPRAS = 'compras_cartao'
const COLUNAS_SELECIONADAS =
  'id, usuario_id, cartao_id, descricao, categoria, valor_total, total_parcelas, data_compra, competencia_primeira_fatura'

function mapearRegistroParaEntidade(registro) {
  return new CompraCartao({
    id: registro.id,
    usuarioId: registro.usuario_id,
    cartaoId: registro.cartao_id,
    descricao: registro.descricao,
    categoria: registro.categoria,
    valorTotal: Number(registro.valor_total),
    totalParcelas: Number(registro.total_parcelas),
    dataCompra: new Date(registro.data_compra),
    competenciaPrimeiraFatura: registro.competencia_primeira_fatura,
  })
}

class SupabaseCompraCartaoRepository extends ICompraCartaoRepository {
  constructor(supabaseClient) {
    super()
    this.supabaseClient = supabaseClient
  }

  async salvar(compra) {
    const { data, error } = await this.supabaseClient
      .from(TABELA_COMPRAS)
      .insert({
        usuario_id: compra.usuarioId,
        cartao_id: compra.cartaoId,
        descricao: compra.descricao,
        categoria: compra.categoria,
        valor_total: compra.valorTotal,
        total_parcelas: compra.totalParcelas,
        data_compra: compra.dataCompra.toISOString(),
        competencia_primeira_fatura: compra.competenciaPrimeiraFatura,
      })
      .select(COLUNAS_SELECIONADAS)
      .single()

    if (error) throw traduzirErroSupabase('salvar compra no cartão', error)
    return mapearRegistroParaEntidade(data)
  }

  async listarPorUsuario(usuarioId, { cartaoId = null } = {}) {
    let query = this.supabaseClient
      .from(TABELA_COMPRAS)
      .select(COLUNAS_SELECIONADAS)
      .eq('usuario_id', usuarioId)

    if (cartaoId) {
      query = query.eq('cartao_id', cartaoId)
    }

    const { data, error } = await query.order('data_compra', { ascending: false })
    if (error) throw traduzirErroSupabase('listar compras no cartão', error)
    return data.map(mapearRegistroParaEntidade)
  }

  async buscarPorId(id) {
    const { data, error } = await this.supabaseClient
      .from(TABELA_COMPRAS)
      .select(COLUNAS_SELECIONADAS)
      .eq('id', id)
      .maybeSingle()

    if (error) throw traduzirErroSupabase('buscar compra no cartão por id', error)
    return data ? mapearRegistroParaEntidade(data) : null
  }

  async remover(id) {
    const { error } = await this.supabaseClient
      .from(TABELA_COMPRAS)
      .delete()
      .eq('id', id)

    if (error) throw traduzirErroSupabase('remover compra no cartão', error)
  }
}

module.exports = { SupabaseCompraCartaoRepository }
