const { IGastoRepository } = require('../../application/ports/out/IGastoRepository')
const { traduzirErroSupabase } = require('./supabaseErrors')
const { Gasto } = require('../../domain/entities/Gasto')

const TABELA_GASTOS = 'gastos'
const COLUNAS_SELECIONADAS = 'id, usuario_id, categoria, valor, data, forma_pagamento'

function mapearRegistroParaEntidade(registro) {
  return new Gasto({
    id: registro.id,
    usuarioId: registro.usuario_id,
    categoria: registro.categoria,
    valor: Number(registro.valor),
    data: new Date(registro.data),
    formaPagamento: registro.forma_pagamento ?? null,
  })
}

function mapearEntidadeParaRegistro(gasto) {
  return {
    usuario_id: gasto.usuarioId,
    categoria: gasto.categoria,
    valor: gasto.valor,
    data: gasto.data.toISOString(),
    forma_pagamento: gasto.formaPagamento,
  }
}

class SupabaseGastoRepository extends IGastoRepository {
  constructor(supabaseClient) {
    super()
    this.supabaseClient = supabaseClient
  }

  async salvar(gasto) {
    const { data, error } = await this.supabaseClient
      .from(TABELA_GASTOS)
      .insert(mapearEntidadeParaRegistro(gasto))
      .select(COLUNAS_SELECIONADAS)
      .single()

    if (error) throw traduzirErroSupabase('salvar gasto', error)
    return mapearRegistroParaEntidade(data)
  }

  async buscarPorId(id) {
    const { data, error } = await this.supabaseClient
      .from(TABELA_GASTOS)
      .select(COLUNAS_SELECIONADAS)
      .eq('id', id)
      .maybeSingle()

    if (error) throw traduzirErroSupabase('buscar gasto por id', error)
    return data ? mapearRegistroParaEntidade(data) : null
  }

  async buscarPorPeriodo(usuarioId, dataInicio, dataFim) {
    const { data, error } = await this.supabaseClient
      .from(TABELA_GASTOS)
      .select(COLUNAS_SELECIONADAS)
      .eq('usuario_id', usuarioId)
      .gte('data', dataInicio.toISOString())
      .lt('data', dataFim.toISOString())
      .order('data', { ascending: true })

    if (error) throw traduzirErroSupabase('buscar gastos por período', error)
    return data.map(mapearRegistroParaEntidade)
  }

  async listar(usuarioId, { dataInicio, dataFim, categoria } = {}) {
    let consulta = this.supabaseClient
      .from(TABELA_GASTOS)
      .select(COLUNAS_SELECIONADAS)
      .eq('usuario_id', usuarioId)

    if (dataInicio) consulta = consulta.gte('data', dataInicio.toISOString())
    if (dataFim) consulta = consulta.lt('data', dataFim.toISOString())
    if (categoria) consulta = consulta.eq('categoria', categoria)

    const { data, error } = await consulta.order('data', { ascending: false })

    if (error) throw traduzirErroSupabase('listar gastos', error)
    return data.map(mapearRegistroParaEntidade)
  }

  async atualizar(gasto) {
    const { data, error } = await this.supabaseClient
      .from(TABELA_GASTOS)
      .update({
        categoria: gasto.categoria,
        valor: gasto.valor,
        data: gasto.data.toISOString(),
        forma_pagamento: gasto.formaPagamento,
      })
      .eq('id', gasto.id)
      .select(COLUNAS_SELECIONADAS)
      .single()

    if (error) throw traduzirErroSupabase('atualizar gasto', error)
    return mapearRegistroParaEntidade(data)
  }

  async remover(id) {
    const { error } = await this.supabaseClient
      .from(TABELA_GASTOS)
      .delete()
      .eq('id', id)

    if (error) throw traduzirErroSupabase('remover gasto', error)
  }

  async transferirPorUsuario(usuarioOrigemId, usuarioDestinoId) {
    const { error } = await this.supabaseClient
      .from(TABELA_GASTOS)
      .update({ usuario_id: usuarioDestinoId })
      .eq('usuario_id', usuarioOrigemId)

    if (error) throw traduzirErroSupabase('transferir gastos entre usuários', error)
  }
}

module.exports = { SupabaseGastoRepository }
