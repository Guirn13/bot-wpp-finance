import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from 'react'
import { onAuthStateChanged, type User } from 'firebase/auth'
import { auth, firebaseConfigurado, sairDaConta } from '../lib/firebase'
import { api } from '../lib/api'
import type { PerfilUsuario } from '../types'

interface AuthContextValue {
  firebaseUser: User | null
  perfil: PerfilUsuario | null
  carregando: boolean
  erroPerfil: string | null
  recarregarPerfil: () => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null)
  const [perfil, setPerfil] = useState<PerfilUsuario | null>(null)
  const [carregando, setCarregando] = useState(firebaseConfigurado)
  const [erroPerfil, setErroPerfil] = useState<string | null>(null)

  const recarregarPerfil = useCallback(async () => {
    if (!auth?.currentUser) {
      setPerfil(null)
      return
    }
    try {
      setErroPerfil(null)
      const dados = await api.obterPerfil()
      setPerfil(dados)
    } catch (erro) {
      setErroPerfil(
        erro instanceof Error ? erro.message : 'Não foi possível carregar seu perfil.'
      )
    }
  }, [])

  useEffect(() => {
    if (!auth) {
      setCarregando(false)
      return
    }

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user)
      if (user) {
        await recarregarPerfil()
      } else {
        setPerfil(null)
        setErroPerfil(null)
      }
      setCarregando(false)
    })

    return () => unsubscribe()
  }, [recarregarPerfil])

  const logout = useCallback(async () => {
    await sairDaConta()
    setPerfil(null)
  }, [])

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        perfil,
        carregando,
        erroPerfil,
        recarregarPerfil,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const contexto = useContext(AuthContext)
  if (!contexto) {
    throw new Error('useAuth deve ser usado dentro de AuthProvider')
  }
  return contexto
}
