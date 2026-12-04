const { ICartaoCreditoRepository } = require('../../application/ports/out/ICartaoCreditoRepository')
const { traduzirErroSupabase } = require('./supabaseErrors')
const { CartaoCredito } = require('../../domain/entities/CartaoCredito')

const TABELA_CARTOES = 'cartoes_credito'
const COLUNAS_SELECIONADAS =
  'id, usuario_id, nome, limite_fatura, dia_fechamento, dia_vencimento, alerta_percentual'

function mapearRegistroParaEntidade(registro) {
  return new CartaoCredito({
    id: registro.id,
    usuarioId: registro.usuario_id,
    nome: registro.nome,
    limiteFatura: Number(registro.limite_fatura),
    diaFechamento: Number(registro.dia_fechamento),
    diaVencimento: Number(registro.dia_vencimento),
    alertaPercentual: Number(registro.alerta_percentual),
  })
}

class SupabaseCartaoCreditoRepository extends ICartaoCreditoRepository {
  constructor(supabaseClient) {
    super()
    this.supabaseClient = supabaseClient
  }

  async salvar(cartao) {
    const { data, error } = await this.supabaseClient
      .from(TABELA_CARTOES)
      .insert({
        usuario_id: cartao.usuarioId,
        nome: cartao.nome,
        limite_fatura: cartao.limiteFatura,
        dia_fechamento: cartao.diaFechamento,
        dia_vencimento: cartao.diaVencimento,
        alerta_percentual: cartao.alertaPercentual,
      })
      .select(COLUNAS_SELECIONADAS)
      .single()

    if (error) throw traduzirErroSupabase('salvar cartão de crédito', error)
    return mapearRegistroParaEntidade(data)
  }

  async atualizar(cartao) {
    const { data, error } = await this.supabaseClient
      .from(TABELA_CARTOES)
      .update({
        nome: cartao.nome,
        limite_fatura: cartao.limiteFatura,
        dia_fechamento: cartao.diaFechamento,
        dia_vencimento: cartao.diaVencimento,
        alerta_percentual: cartao.alertaPercentual,
        updated_at: new Date().toISOString(),
      })
      .eq('id', cartao.id)
      .select(COLUNAS_SELECIONADAS)
      .single()

    if (error) throw traduzirErroSupabase('atualizar cartão de crédito', error)
    return mapearRegistroParaEntidade(data)
  }

  async listarPorUsuario(usuarioId) {
    const { data, error } = await this.supabaseClient
      .from(TABELA_CARTOES)
      .select(COLUNAS_SELECIONADAS)
      .eq('usuario_id', usuarioId)
      .order('nome', { ascending: true })

    if (error) throw traduzirErroSupabase('listar cartões de crédito', error)
    return data.map(mapearRegistroParaEntidade)
  }

  async buscarPorId(id) {
    const { data, error } = await this.supabaseClient
      .from(TABELA_CARTOES)
      .select(COLUNAS_SELECIONADAS)
      .eq('id', id)
      .maybeSingle()

    if (error) throw traduzirErroSupabase('buscar cartão de crédito por id', error)
    return data ? mapearRegistroParaEntidade(data) : null
  }

  async buscarPorNome(usuarioId, nome) {
    const { data, error } = await this.supabaseClient
      .from(TABELA_CARTOES)
      .select(COLUNAS_SELECIONADAS)
      .eq('usuario_id', usuarioId)
      .ilike('nome', nome)
      .maybeSingle()

    if (error) throw traduzirErroSupabase('buscar cartão de crédito por nome', error)
    return data ? mapearRegistroParaEntidade(data) : null
  }

  async remover(id) {
    const { error } = await this.supabaseClient
      .from(TABELA_CARTOES)
      .delete()
      .eq('id', id)

    if (error) throw traduzirErroSupabase('remover cartão de crédito', error)
  }
}

module.exports = { SupabaseCartaoCreditoRepository }
