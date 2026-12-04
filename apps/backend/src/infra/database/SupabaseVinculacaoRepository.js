const { IVinculacaoRepository } = require('../../application/ports/out/IVinculacaoRepository')
const { traduzirErroSupabase } = require('./supabaseErrors')

const TABELA_CODIGOS = 'codigos_vinculacao_whatsapp'
const COLUNAS_SELECIONADAS = 'id, usuario_id, codigo, expira_em, usado_em'

function mapearRegistro(registro) {
  return {
    id: registro.id,
    usuarioId: registro.usuario_id,
    codigo: registro.codigo,
    expiraEm: new Date(registro.expira_em),
    usadoEm: registro.usado_em ? new Date(registro.usado_em) : null,
  }
}

class SupabaseVinculacaoRepository extends IVinculacaoRepository {
  constructor(supabaseClient) {
    super()
    this.supabaseClient = supabaseClient
  }

  async criarCodigo({ usuarioId, codigo, expiraEm }) {
    const { data, error } = await this.supabaseClient
      .from(TABELA_CODIGOS)
      .insert({
        usuario_id: usuarioId,
        codigo,
        expira_em: expiraEm.toISOString(),
      })
      .select(COLUNAS_SELECIONADAS)
      .single()

    if (error) throw traduzirErroSupabase('criar código de vinculação', error)
    return mapearRegistro(data)
  }

  async buscarCodigoAtivo(codigo, agora) {
    const { data, error } = await this.supabaseClient
      .from(TABELA_CODIGOS)
      .select(COLUNAS_SELECIONADAS)
      .eq('codigo', codigo)
      .is('usado_em', null)
      .gt('expira_em', agora.toISOString())
      .maybeSingle()

    if (error) throw traduzirErroSupabase('buscar código de vinculação', error)
    return data ? mapearRegistro(data) : null
  }

  async marcarComoUsado(id, usadoEm) {
    const { error } = await this.supabaseClient
      .from(TABELA_CODIGOS)
      .update({ usado_em: usadoEm.toISOString() })
      .eq('id', id)

    if (error) throw traduzirErroSupabase('marcar código como usado', error)
  }
}

module.exports = { SupabaseVinculacaoRepository }
