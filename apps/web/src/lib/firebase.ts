import { initializeApp, type FirebaseApp } from 'firebase/app'
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  signOut,
  type Auth,
} from 'firebase/auth'

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

export const firebaseConfigurado = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.authDomain &&
    firebaseConfig.projectId &&
    firebaseConfig.appId
)

let app: FirebaseApp | null = null
let authInstance: Auth | null = null

if (firebaseConfigurado) {
  app = initializeApp(firebaseConfig)
  authInstance = getAuth(app)
}

export const auth = authInstance
const googleProvider = new GoogleAuthProvider()

function exigirAuth(): Auth {
  if (!authInstance) {
    throw new Error(
      'Firebase não configurado. Copie web/.env.example para web/.env e preencha as credenciais.'
    )
  }
  return authInstance
}

export async function entrarComGoogle() {
  return signInWithPopup(exigirAuth(), googleProvider)
}

export async function entrarComEmail(email: string, senha: string) {
  return signInWithEmailAndPassword(exigirAuth(), email, senha)
}

export async function cadastrarComEmail(nome: string, email: string, senha: string) {
  const credencial = await createUserWithEmailAndPassword(exigirAuth(), email, senha)
  if (nome.trim()) {
    await updateProfile(credencial.user, { displayName: nome.trim() })
  }
  return credencial
}

export async function sairDaConta() {
  return signOut(exigirAuth())
}
