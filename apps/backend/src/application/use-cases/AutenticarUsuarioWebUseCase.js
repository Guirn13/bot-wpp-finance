class AutenticarUsuarioWebUseCase {
  constructor(authTokenVerifier, usuarioRepository) {
    this.authTokenVerifier = authTokenVerifier
    this.usuarioRepository = usuarioRepository
  }

  async execute(idToken) {
    const identidade = await this.authTokenVerifier.verificarToken(idToken)
    const usuario = await this.usuarioRepository.obterOuCriarPorFirebase({
      firebaseUid: identidade.firebaseUid,
      email: identidade.email,
      nome: identidade.nome,
    })

    return {
      id: usuario.id,
      firebaseUid: usuario.firebaseUid,
      email: usuario.email,
      nome: usuario.nome,
      whatsappId: usuario.whatsappId,
      whatsappVinculado: Boolean(usuario.whatsappId),
    }
  }
}

module.exports = { AutenticarUsuarioWebUseCase }
