const { RecursoNaoEncontradoError } = require('../../domain/errors/RecursoNaoEncontradoError')
const { AcessoNegadoError } = require('../../domain/errors/AcessoNegadoError')

class RemoverLimiteGastoUseCase {
  constructor(limiteGastoRepository) {
    this.limiteGastoRepository = limiteGastoRepository
  }

  async execute({ usuarioId, limiteId }) {
    const limite = await this.limiteGastoRepository.buscarPorId(limiteId)
    if (!limite) {
      throw new RecursoNaoEncontradoError('Limite de gasto não encontrado.')
    }

    if (limite.usuarioId !== usuarioId) {
      throw new AcessoNegadoError('Você não pode remover limites de outro usuário.')
    }

    await this.limiteGastoRepository.remover(limite.id)
    return { removido: true, id: limite.id }
  }
}

module.exports = { RemoverLimiteGastoUseCase }
