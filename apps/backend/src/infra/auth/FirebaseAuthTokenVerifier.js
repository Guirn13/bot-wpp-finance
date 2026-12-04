const {
  getApps,
  getApp,
  initializeApp,
  cert,
  applicationDefault,
} = require('firebase-admin/app')
const { getAuth } = require('firebase-admin/auth')
const { IAuthTokenVerifier } = require('../../application/ports/out/IAuthTokenVerifier')

class TokenInvalidoError extends Error {
  constructor(message = 'Token de autenticação inválido ou expirado.') {
    super(message)
    this.name = 'TokenInvalidoError'
  }
}

function inicializarFirebaseAdmin({ projectId, clientEmail, privateKey }) {
  if (getApps().length > 0) {
    return getApp()
  }

  if (projectId && clientEmail && privateKey) {
    return initializeApp({
      credential: cert({
        projectId,
        clientEmail,
        privateKey,
      }),
    })
  }

  if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    return initializeApp({
      credential: applicationDefault(),
    })
  }

  throw new Error(
    'Credenciais do Firebase Admin não configuradas. Defina FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL e FIREBASE_PRIVATE_KEY no .env.'
  )
}

class FirebaseAuthTokenVerifier extends IAuthTokenVerifier {
  constructor(firebaseAuth) {
    super()
    this.firebaseAuth = firebaseAuth
  }

  static criar({ projectId, clientEmail, privateKey }) {
    const app = inicializarFirebaseAdmin({ projectId, clientEmail, privateKey })
    return new FirebaseAuthTokenVerifier(getAuth(app))
  }

  async verificarToken(idToken) {
    if (!idToken || typeof idToken !== 'string') {
      throw new TokenInvalidoError('Token de autenticação ausente.')
    }

    try {
      const decoded = await this.firebaseAuth.verifyIdToken(idToken)
      return {
        firebaseUid: decoded.uid,
        email: decoded.email || null,
        nome: decoded.name || decoded.email || 'Usuário',
      }
    } catch {
      throw new TokenInvalidoError()
    }
  }
}

module.exports = { FirebaseAuthTokenVerifier, TokenInvalidoError }
