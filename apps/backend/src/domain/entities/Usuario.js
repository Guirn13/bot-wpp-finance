const NOME_USUARIO_PADRAO = 'Desconhecido'

class Usuario {
  constructor({ id, whatsappId = null, firebaseUid = null, email = null, nome }) {
    if (!id) throw new Error('Usuario requer um id.')
    if (!whatsappId && !firebaseUid) {
      throw new Error('Usuario requer um whatsappId ou firebaseUid.')
    }

    this.id = id
    this.whatsappId = whatsappId || null
    this.firebaseUid = firebaseUid || null
    this.email = email ? String(email).trim().toLowerCase() : null
    this.nome = (nome || '').trim() || NOME_USUARIO_PADRAO
    Object.freeze(this)
  }
}

module.exports = { Usuario, NOME_USUARIO_PADRAO }
