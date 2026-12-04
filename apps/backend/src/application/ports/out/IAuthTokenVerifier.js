class IAuthTokenVerifier {
  async verificarToken(idToken) {
    throw new Error('IAuthTokenVerifier.verificarToken não implementado')
  }
}

module.exports = { IAuthTokenVerifier }
