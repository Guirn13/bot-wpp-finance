const { ILimiteGastoRepository } = require('../../application/ports/out/ILimiteGastoRepository')
const { traduzirErroSupabase } = require('./supabaseErrors')
const { LimiteGasto } = require('../../domain/entities/LimiteGasto')

const TABELA_LIMITES = 'limites_gastos'
const COLUNAS_SELECIONADAS =
  'id, usuario_id, categoria, valor_limite, periodo, alerta_percentual'

function mapearRegistroParaEntidade(registro) {
  return new LimiteGasto({
    id: registro.id,
    usuarioId: registro.usuario_id,
    categoria: registro.categoria,
    valorLimite: Number(registro.valor_limite),
    periodo: registro.periodo,
    alertaPercentual: Number(registro.alerta_percentual),
  })
}

class SupabaseLimiteGastoRepository extends ILimiteGastoRepository {
  constructor(supabaseClient) {
    super()
    this.supabaseClient = supabaseClient
  }

  async salvarOuAtualizar(limite) {
    let consultaExistente = this.supabaseClient
      .from(TABELA_LIMITES)
      .select('id')
      .eq('usuario_id', limite.usuarioId)
      .eq('periodo', limite.periodo)

    consultaExistente = limite.ehGlobal
      ? consultaExistente.is('categoria', null)
      : consultaExistente.eq('categoria', limite.categoria)

    const { data: existente, error: erroBusca } = await consultaExistente.maybeSingle()
    if (erroBusca) throw traduzirErroSupabase('buscar limite existente', erroBusca)

    if (existente) {
      const { data, error } = await this.supabaseClient
        .from(TABELA_LIMITES)
        .update({
          valor_limite: limite.valorLimite,
          alerta_percentual: limite.alertaPercentual,
          updated_at: new Date().toISOString(),
        })
        .eq('id', existente.id)
        .select(COLUNAS_SELECIONADAS)
        .single()

      if (error) throw traduzirErroSupabase('atualizar limite de gasto', error)
      return mapearRegistroParaEntidade(data)
    }

    const { data, error } = await this.supabaseClient
      .from(TABELA_LIMITES)
      .insert({
        usuario_id: limite.usuarioId,
        categoria: limite.categoria,
        valor_limite: limite.valorLimite,
        periodo: limite.periodo,
        alerta_percentual: limite.alertaPercentual,
      })
      .select(COLUNAS_SELECIONADAS)
      .single()

    if (error) throw traduzirErroSupabase('salvar limite de gasto', error)
    return mapearRegistroParaEntidade(data)
  }

  async listarPorUsuario(usuarioId) {
    const { data, error } = await this.supabaseClient
      .from(TABELA_LIMITES)
      .select(COLUNAS_SELECIONADAS)
      .eq('usuario_id', usuarioId)
      .order('categoria', { ascending: true, nullsFirst: true })

    if (error) throw traduzirErroSupabase('listar limites de gasto', error)
    return data.map(mapearRegistroParaEntidade)
  }

  async buscarPorId(id) {
    const { data, error } = await this.supabaseClient
      .from(TABELA_LIMITES)
      .select(COLUNAS_SELECIONADAS)
      .eq('id', id)
      .maybeSingle()

    if (error) throw traduzirErroSupabase('buscar limite por id', error)
    return data ? mapearRegistroParaEntidade(data) : null
  }

  async remover(id) {
    const { error } = await this.supabaseClient
      .from(TABELA_LIMITES)
      .delete()
      .eq('id', id)

    if (error) throw traduzirErroSupabase('remover limite de gasto', error)
  }
}

module.exports = { SupabaseLimiteGastoRepository }
