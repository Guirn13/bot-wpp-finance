const { Gasto } = require('../../domain/entities/Gasto')
const { classificarCategoria } = require('../../domain/services/ClassificadorDeCategoria')
const { RecursoNaoEncontradoError } = require('../../domain/errors/RecursoNaoEncontradoError')
const { AcessoNegadoError } = require('../../domain/errors/AcessoNegadoError')

class EditarGastoUseCase {
  constructor(gastoRepository) {
    this.gastoRepository = gastoRepository
  }

  async execute({ usuarioId, gastoId, categoria, valor, data, formaPagamento }) {
    const gastoExistente = await this.gastoRepository.buscarPorId(gastoId)
    if (!gastoExistente) {
      throw new RecursoNaoEncontradoError('Gasto não encontrado.')
    }

    if (gastoExistente.usuarioId !== usuarioId) {
      throw new AcessoNegadoError('Você não pode editar gastos de outro usuário.')
    }

    const novaCategoria =
      categoria !== undefined
        ? classificarCategoria(categoria)
        : gastoExistente.categoria
    const novoValor = valor !== undefined ? valor : gastoExistente.valor
    const novaData =
      data !== undefined
        ? data instanceof Date
          ? data
          : new Date(data)
        : gastoExistente.data
    const novaFormaPagamento =
      formaPagamento !== undefined ? formaPagamento : gastoExistente.formaPagamento

    const gastoAtualizado = new Gasto({
      id: gastoExistente.id,
      usuarioId: gastoExistente.usuarioId,
      categoria: novaCategoria,
      valor: novoValor,
      data: novaData,
      formaPagamento: novaFormaPagamento,
    })

    const salvo = await this.gastoRepository.atualizar(gastoAtualizado)

    return {
      id: salvo.id,
      categoria: salvo.categoria,
      valor: salvo.valor,
      data: salvo.data,
      formaPagamento: salvo.formaPagamento,
    }
  }
}

module.exports = { EditarGastoUseCase }
