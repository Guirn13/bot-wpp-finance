const { RecursoNaoEncontradoError } = require('../../domain/errors/RecursoNaoEncontradoError')
const { AcessoNegadoError } = require('../../domain/errors/AcessoNegadoError')

class RemoverCartaoCreditoUseCase {
  constructor(cartaoRepository) {
    this.cartaoRepository = cartaoRepository
  }

  async execute({ usuarioId, cartaoId }) {
    const existente = await this.cartaoRepository.buscarPorId(cartaoId)
    if (!existente) {
      throw new RecursoNaoEncontradoError('Cartão de crédito não encontrado.')
    }

    if (existente.usuarioId !== usuarioId) {
      throw new AcessoNegadoError('Você não tem permissão para remover este cartão.')
    }

    await this.cartaoRepository.remover(cartaoId)

    return { removido: true, id: cartaoId }
  }
}

module.exports = { RemoverCartaoCreditoUseCase }
