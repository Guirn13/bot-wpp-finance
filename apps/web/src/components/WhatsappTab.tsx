import { useState } from 'react'
import { MessageSquare, Copy, Check, RefreshCw, Link2 } from 'lucide-react'
import { api } from '../lib/api'
import type { CodigoVinculacao, PerfilUsuario } from '../types'
import { formatarDataHora } from '../lib/format'

interface WhatsappTabProps {
  perfil: PerfilUsuario
  onRecarregarPerfil: () => Promise<void>
}

export function WhatsappTab({ perfil, onRecarregarPerfil }: WhatsappTabProps) {
  const [codigoGerado, setCodigoGerado] = useState<CodigoVinculacao | null>(null)
  const [gerando, setGerando] = useState(false)
  const [copiado, setCopiado] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  async function handleGerarCodigo() {
    setErro(null)
    setGerando(true)
    try {
      const resultado = await api.gerarCodigoVinculacao()
      setCodigoGerado(resultado)
      setCopiado(false)
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Erro ao gerar código.')
    } finally {
      setGerando(false)
    }
  }

  async function handleCopiar() {
    if (!codigoGerado) return
    await navigator.clipboard.writeText(`!vincular ${codigoGerado.codigo}`)
    setCopiado(true)
    setTimeout(() => setCopiado(false), 2000)
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-[-0.025em] text-ink">
          Integração com WhatsApp
        </h1>
        <p className="text-[0.8125rem] text-ink-muted">
          Sincronize seus lançamentos e receba alertas de limite direto no WhatsApp
        </p>
      </div>

      <section className="rounded-2xl border border-border bg-surface p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <MessageSquare className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-[1.125rem] font-semibold text-ink">
                Status da conexão
              </h2>
              <p className="text-[0.8125rem] text-ink-muted">
                Vinculação entre sua conta web e o bot financeiro
              </p>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-2 text-[0.8125rem] font-semibold ${
              perfil.whatsappVinculado ? 'text-income-text' : 'text-ink-muted'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                perfil.whatsappVinculado ? 'bg-income' : 'bg-border-strong'
              }`}
            />
            {perfil.whatsappVinculado ? 'Conectado' : 'Não conectado'}
          </span>
        </div>

        {perfil.whatsappVinculado ? (
          <div className="rounded-xl border border-income-border bg-income-soft p-4 text-[0.9375rem] text-income-text">
            Sua conta web está conectada ao WhatsApp ({perfil.whatsappId}). Todos os gastos
            registrados no bot aparecem automaticamente aqui.
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-[0.9375rem] text-ink-secondary max-w-[65ch]">
              Para conectar seu WhatsApp com segurança e importar gastos que você já tenha
              enviado antes ao bot, gere um código temporário abaixo e envie a mensagem para o
              bot no WhatsApp.
            </p>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleGerarCodigo}
                disabled={gerando}
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-[0.9375rem] font-semibold text-white transition-colors duration-150 hover:bg-primary-hover disabled:opacity-50"
              >
                <Link2 className="h-4 w-4" />
                {gerando ? 'Gerando...' : 'Gerar código de vinculação'}
              </button>

              <button
                type="button"
                onClick={onRecarregarPerfil}
                className="inline-flex items-center gap-2 rounded-xl border border-border-strong bg-surface px-4 py-2.5 text-[0.9375rem] font-semibold text-ink transition-[background-color,border-color] duration-150 hover:bg-surface-subtle hover:border-primary/40"
              >
                <RefreshCw className="h-4 w-4" />
                Verificar conexão
              </button>
            </div>

            {erro && (
              <p className="rounded-xl border border-expense-border bg-expense-soft px-3.5 py-2.5 text-[0.8125rem] font-medium text-expense-text">
                {erro}
              </p>
            )}

            {codigoGerado && (
              <div className="rounded-xl bg-surface-subtle p-5 space-y-3">
                <p className="text-[0.8125rem] font-medium text-ink-secondary">
                  Envie exatamente esta mensagem para o bot no WhatsApp:
                </p>
                <div className="flex items-center justify-between gap-3 rounded-xl bg-surface px-4 py-3 border border-border">
                  <code className="text-lg font-bold tracking-wider text-primary tabular-nums">
                    !vincular {codigoGerado.codigo}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopiar}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3 py-1.5 text-[0.8125rem] font-semibold text-ink transition-colors duration-150 hover:bg-surface-subtle"
                  >
                    {copiado ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-income" />
                        Copiado
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copiar
                      </>
                    )}
                  </button>
                </div>
                <p className="text-[0.8125rem] text-ink-muted tabular-nums">
                  Código válido até {formatarDataHora(codigoGerado.expiraEm)} (uso único).
                </p>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  )
}
