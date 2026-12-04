const { RecursoNaoEncontradoError } = require('../../domain/errors/RecursoNaoEncontradoError')
const { AcessoNegadoError } = require('../../domain/errors/AcessoNegadoError')

class ExcluirGastoUseCase {
  constructor(gastoRepository) {
    this.gastoRepository = gastoRepository
  }

  async execute({ usuarioId, gastoId }) {
    const gastoExistente = await this.gastoRepository.buscarPorId(gastoId)
    if (!gastoExistente) {
      throw new RecursoNaoEncontradoError('Gasto não encontrado.')
    }

    if (gastoExistente.usuarioId !== usuarioId) {
      throw new AcessoNegadoError('Você não pode excluir gastos de outro usuário.')
    }

    await this.gastoRepository.remover(gastoExistente.id)
    return { removido: true, id: gastoExistente.id }
  }
}

module.exports = { ExcluirGastoUseCase }
