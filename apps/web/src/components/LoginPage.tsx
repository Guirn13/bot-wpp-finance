import { useState, type FormEvent } from 'react'
import { Wallet, Mail, Lock, User, AlertTriangle } from 'lucide-react'
import {
  cadastrarComEmail,
  entrarComEmail,
  entrarComGoogle,
  firebaseConfigurado,
} from '../lib/firebase'
import { TextInput } from './ui'

export function LoginPage() {
  const [modo, setModo] = useState<'login' | 'cadastro'>('login')
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  async function handleSubmit(evento: FormEvent) {
    evento.preventDefault()
    setErro(null)
    setEnviando(true)
    try {
      if (modo === 'login') {
        await entrarComEmail(email, senha)
      } else {
        await cadastrarComEmail(nome, email, senha)
      }
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Falha ao autenticar.')
    } finally {
      setEnviando(false)
    }
  }

  async function handleGoogle() {
    setErro(null)
    setEnviando(true)
    try {
      await entrarComGoogle()
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Falha no login com Google.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      <header className="bg-primary text-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 h-16 flex items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/12 text-white">
              <Wallet className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold tracking-[-0.02em] text-white">
              Finance WPP
            </span>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-8 shadow-sm">
          <div className="mb-6 space-y-1.5">
            <h1 className="text-2xl font-bold tracking-[-0.025em] text-ink">
              {modo === 'login' ? 'Acesse sua conta' : 'Crie sua conta'}
            </h1>
            <p className="text-[0.9375rem] text-ink-muted">
              Acompanhe gastos, faturas e limites sincronizados com o WhatsApp.
            </p>
          </div>

          {!firebaseConfigurado && (
            <div className="mb-6 rounded-xl border border-alert-border bg-alert-soft p-4 text-[0.8125rem] text-alert-text flex gap-3">
              <AlertTriangle className="h-5 w-5 shrink-0 text-alert mt-0.5" />
              <div>
                <p className="font-semibold">Firebase ainda não configurado</p>
                <p className="mt-1">
                  Copie <code className="font-semibold">web/.env.example</code> para{' '}
                  <code className="font-semibold">web/.env</code> e preencha suas chaves do
                  Firebase Web SDK.
                </p>
              </div>
            </div>
          )}

          <div
            role="tablist"
            aria-label="Modo de autenticação"
            className="grid grid-cols-2 rounded-xl border border-border bg-surface-subtle p-1 mb-6"
          >
            <button
              type="button"
              role="tab"
              aria-selected={modo === 'login'}
              onClick={() => setModo('login')}
              className={`rounded-lg py-2 text-[0.875rem] font-semibold transition-[background-color,color,box-shadow] duration-150 ${
                modo === 'login'
                  ? 'bg-primary text-white shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Entrar
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={modo === 'cadastro'}
              onClick={() => setModo('cadastro')}
              className={`rounded-lg py-2 text-[0.875rem] font-semibold transition-[background-color,color,box-shadow] duration-150 ${
                modo === 'cadastro'
                  ? 'bg-primary text-white shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Criar conta
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {modo === 'cadastro' && (
              <TextInput
                label="Nome"
                type="text"
                required
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Seu nome"
                leftIcon={<User className="h-4 w-4" />}
              />
            )}

            <TextInput
              label="E-mail"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="voce@email.com"
              leftIcon={<Mail className="h-4 w-4" />}
            />

            <TextInput
              label="Senha"
              type="password"
              required
              minLength={6}
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              placeholder="Mínimo 6 caracteres"
              leftIcon={<Lock className="h-4 w-4" />}
            />

            {erro && (
              <p className="rounded-xl border border-expense-border bg-expense-soft px-3.5 py-2.5 text-[0.8125rem] font-medium text-expense-text">
                {erro}
              </p>
            )}

            <button
              type="submit"
              disabled={enviando || !firebaseConfigurado}
              className="w-full rounded-xl bg-primary py-2.5 text-[0.9375rem] font-semibold text-white transition-colors duration-150 hover:bg-primary-hover disabled:opacity-50"
            >
              {enviando
                ? 'Aguarde...'
                : modo === 'login'
                  ? 'Entrar com e-mail'
                  : 'Criar conta'}
            </button>
          </form>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center text-[0.8125rem]">
              <span className="bg-surface px-3 text-ink-muted">ou</span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleGoogle}
            disabled={enviando || !firebaseConfigurado}
            className="w-full rounded-xl border border-border-strong bg-surface py-2.5 text-[0.9375rem] font-semibold text-ink transition-[background-color,border-color] duration-150 hover:bg-surface-subtle hover:border-primary/40 disabled:opacity-50"
          >
            Continuar com Google
          </button>
        </div>
      </main>
    </div>
  )
}
