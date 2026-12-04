const { TokenInvalidoError } = require('../auth/FirebaseAuthTokenVerifier')

function criarAuthMiddleware(autenticarUsuarioWebUseCase) {
  return async function authMiddleware(req, res, next) {
    const header = req.headers.authorization || ''
    const [esquema, token] = header.split(' ')

    if (esquema !== 'Bearer' || !token) {
      return res.status(401).json({
        erro: 'Token de autenticação ausente ou malformado.',
      })
    }

    try {
      req.usuario = await autenticarUsuarioWebUseCase.execute(token)
      return next()
    } catch (erro) {
      if (erro instanceof TokenInvalidoError || erro?.name === 'TokenInvalidoError') {
        return res.status(401).json({ erro: erro.message })
      }
      return next(erro)
    }
  }
}

module.exports = { criarAuthMiddleware }
