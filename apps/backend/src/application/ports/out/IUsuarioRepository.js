class IUsuarioRepository {
  async obterOuCriarPorWhatsappId(whatsappId, nome) {
    throw new Error('IUsuarioRepository.obterOuCriarPorWhatsappId não implementado')
  }

  async obterOuCriarPorFirebase({ firebaseUid, email, nome }) {
    throw new Error('IUsuarioRepository.obterOuCriarPorFirebase não implementado')
  }

  async buscarPorWhatsappId(whatsappId) {
    throw new Error('IUsuarioRepository.buscarPorWhatsappId não implementado')
  }

  async buscarPorFirebaseUid(firebaseUid) {
    throw new Error('IUsuarioRepository.buscarPorFirebaseUid não implementado')
  }

  async buscarPorId(id) {
    throw new Error('IUsuarioRepository.buscarPorId não implementado')
  }

  async vincularWhatsapp(usuarioId, whatsappId) {
    throw new Error('IUsuarioRepository.vincularWhatsapp não implementado')
  }

  async remover(id) {
    throw new Error('IUsuarioRepository.remover não implementado')
  }
}

module.exports = { IUsuarioRepository }
