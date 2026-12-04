const { IUsuarioRepository } = require('../../application/ports/out/IUsuarioRepository')
const { traduzirErroSupabase } = require('./supabaseErrors')
const { Usuario, NOME_USUARIO_PADRAO } = require('../../domain/entities/Usuario')

const TABELA_USUARIOS = 'usuarios'
const COLUNAS_SELECIONADAS = 'id, whatsapp_id, firebase_uid, email, nome'
const CODIGO_VIOLACAO_UNICIDADE_POSTGRES = '23505'

function mapearRegistroParaEntidade(registro) {
  return new Usuario({
    id: registro.id,
    whatsappId: registro.whatsapp_id,
    firebaseUid: registro.firebase_uid,
    email: registro.email,
    nome: registro.nome,
  })
}

class SupabaseUsuarioRepository extends IUsuarioRepository {
  constructor(supabaseClient) {
    super()
    this.supabaseClient = supabaseClient
  }

  async obterOuCriarPorWhatsappId(whatsappId, nome) {
    const usuarioExistente = await this.buscarPorWhatsappId(whatsappId)
    if (usuarioExistente) return usuarioExistente

    const nomeNormalizado = (nome || '').trim() || NOME_USUARIO_PADRAO
    const { data, error } = await this.supabaseClient
      .from(TABELA_USUARIOS)
      .insert({ whatsapp_id: whatsappId, nome: nomeNormalizado })
      .select(COLUNAS_SELECIONADAS)
      .single()

    if (error?.code === CODIGO_VIOLACAO_UNICIDADE_POSTGRES) {
      const usuarioCriadoConcorrentemente = await this.buscarPorWhatsappId(whatsappId)
      if (usuarioCriadoConcorrentemente) return usuarioCriadoConcorrentemente
    }

    if (error) throw traduzirErroSupabase('criar usuário', error)
    return mapearRegistroParaEntidade(data)
  }

  async obterOuCriarPorFirebase({ firebaseUid, email, nome }) {
    const usuarioExistente = await this.buscarPorFirebaseUid(firebaseUid)
    if (usuarioExistente) return usuarioExistente

    const nomeNormalizado = (nome || '').trim() || email || NOME_USUARIO_PADRAO
    const { data, error } = await this.supabaseClient
      .from(TABELA_USUARIOS)
      .insert({
        firebase_uid: firebaseUid,
        email: email || null,
        nome: nomeNormalizado,
      })
      .select(COLUNAS_SELECIONADAS)
      .single()

    if (error?.code === CODIGO_VIOLACAO_UNICIDADE_POSTGRES) {
      const usuarioCriadoConcorrentemente = await this.buscarPorFirebaseUid(firebaseUid)
      if (usuarioCriadoConcorrentemente) return usuarioCriadoConcorrentemente
    }

    if (error) throw traduzirErroSupabase('criar usuário firebase', error)
    return mapearRegistroParaEntidade(data)
  }

  async buscarPorWhatsappId(whatsappId) {
    return this.buscarUnicoPorColuna('whatsapp_id', whatsappId)
  }

  async buscarPorFirebaseUid(firebaseUid) {
    return this.buscarUnicoPorColuna('firebase_uid', firebaseUid)
  }

  async buscarPorId(id) {
    return this.buscarUnicoPorColuna('id', id)
  }

  async vincularWhatsapp(usuarioId, whatsappId) {
    const { data, error } = await this.supabaseClient
      .from(TABELA_USUARIOS)
      .update({ whatsapp_id: whatsappId, updated_at: new Date().toISOString() })
      .eq('id', usuarioId)
      .select(COLUNAS_SELECIONADAS)
      .single()

    if (error) throw traduzirErroSupabase('vincular whatsapp ao usuário', error)
    return mapearRegistroParaEntidade(data)
  }

  async remover(id) {
    const { error } = await this.supabaseClient
      .from(TABELA_USUARIOS)
      .delete()
      .eq('id', id)

    if (error) throw traduzirErroSupabase('remover usuário', error)
  }

  async buscarUnicoPorColuna(nomeDaColuna, valorProcurado) {
    const { data, error } = await this.supabaseClient
      .from(TABELA_USUARIOS)
      .select(COLUNAS_SELECIONADAS)
      .eq(nomeDaColuna, valorProcurado)
      .maybeSingle()

    if (error) throw traduzirErroSupabase('buscar usuário', error)
    return data ? mapearRegistroParaEntidade(data) : null
  }
}

module.exports = { SupabaseUsuarioRepository }
