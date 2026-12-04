const { CodigoVinculacaoInvalidoError } = require('../../domain/errors/CodigoVinculacaoInvalidoError')
const { AcessoNegadoError } = require('../../domain/errors/AcessoNegadoError')

class ConfirmarVinculacaoWhatsappUseCase {
  constructor(
    vinculacaoRepository,
    usuarioRepository,
    gastoRepository,
    { relogio = () => new Date() } = {}
  ) {
    this.vinculacaoRepository = vinculacaoRepository
    this.usuarioRepository = usuarioRepository
    this.gastoRepository = gastoRepository
    this.relogio = relogio
  }

  async execute({ codigo, whatsappId }) {
    const codigoNormalizado = String(codigo || '').trim()
    if (!codigoNormalizado) {
      throw new CodigoVinculacaoInvalidoError()
    }

    const agora = this.relogio()
    const registroCodigo = await this.vinculacaoRepository.buscarCodigoAtivo(
      codigoNormalizado,
      agora
    )

    if (!registroCodigo) {
      throw new CodigoVinculacaoInvalidoError()
    }

    const usuarioDestino = await this.usuarioRepository.buscarPorId(registroCodigo.usuarioId)
    if (!usuarioDestino) {
      throw new CodigoVinculacaoInvalidoError()
    }

    const usuarioExistenteNoWhatsapp = await this.usuarioRepository.buscarPorWhatsappId(whatsappId)

    if (
      usuarioExistenteNoWhatsapp &&
      usuarioExistenteNoWhatsapp.id !== usuarioDestino.id
    ) {
      if (usuarioExistenteNoWhatsapp.firebaseUid) {
        throw new AcessoNegadoError(
          'Este número de WhatsApp já está vinculado a outra conta web.'
        )
      }

      await this.gastoRepository.transferirPorUsuario(
        usuarioExistenteNoWhatsapp.id,
        usuarioDestino.id
      )
      await this.usuarioRepository.remover(usuarioExistenteNoWhatsapp.id)
    }

    const usuarioAtualizado = await this.usuarioRepository.vincularWhatsapp(
      usuarioDestino.id,
      whatsappId
    )
    await this.vinculacaoRepository.marcarComoUsado(registroCodigo.id, agora)

    return {
      usuarioId: usuarioAtualizado.id,
      nome: usuarioAtualizado.nome,
      whatsappId: usuarioAtualizado.whatsappId,
    }
  }
}

module.exports = { ConfirmarVinculacaoWhatsappUseCase }
