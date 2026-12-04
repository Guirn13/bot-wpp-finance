const { RecursoNaoEncontradoError } = require('../../domain/errors/RecursoNaoEncontradoError')
const { AcessoNegadoError } = require('../../domain/errors/AcessoNegadoError')

class ExcluirCompraCartaoUseCase {
  constructor(compraCartaoRepository) {
    this.compraCartaoRepository = compraCartaoRepository
  }

  async execute({ usuarioId, compraId }) {
    const existente = await this.compraCartaoRepository.buscarPorId(compraId)
    if (!existente) {
      throw new RecursoNaoEncontradoError('Compra no cartão não encontrada.')
    }

    if (existente.usuarioId !== usuarioId) {
      throw new AcessoNegadoError('Você não tem permissão para excluir esta compra.')
    }

    await this.compraCartaoRepository.remover(compraId)

    return { removido: true, id: compraId }
  }
}

module.exports = { ExcluirCompraCartaoUseCase }
