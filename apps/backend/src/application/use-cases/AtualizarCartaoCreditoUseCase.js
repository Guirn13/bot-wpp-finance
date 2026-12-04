const { CartaoCredito } = require('../../domain/entities/CartaoCredito')
const { CartaoInvalidoError } = require('../../domain/errors/CartaoInvalidoError')
const { RecursoNaoEncontradoError } = require('../../domain/errors/RecursoNaoEncontradoError')
const { AcessoNegadoError } = require('../../domain/errors/AcessoNegadoError')

class AtualizarCartaoCreditoUseCase {
  constructor(cartaoRepository) {
    this.cartaoRepository = cartaoRepository
  }

  async execute({
    usuarioId,
    cartaoId,
    nome,
    limiteFatura,
    diaFechamento,
    diaVencimento,
    alertaPercentual,
  }) {
    const existente = await this.cartaoRepository.buscarPorId(cartaoId)
    if (!existente) {
      throw new RecursoNaoEncontradoError('Cartão de crédito não encontrado.')
    }

    if (existente.usuarioId !== usuarioId) {
      throw new AcessoNegadoError('Você não tem permissão para editar este cartão.')
    }

    const atualizado = new CartaoCredito({
      id: existente.id,
      usuarioId: existente.usuarioId,
      nome: nome !== undefined ? nome : existente.nome,
      limiteFatura: limiteFatura !== undefined ? limiteFatura : existente.limiteFatura,
      diaFechamento: diaFechamento !== undefined ? diaFechamento : existente.diaFechamento,
      diaVencimento: diaVencimento !== undefined ? diaVencimento : existente.diaVencimento,
      alertaPercentual:
        alertaPercentual !== undefined ? alertaPercentual : existente.alertaPercentual,
    })

    if (atualizado.nome.toLowerCase() !== existente.nome.toLowerCase()) {
      const duplicado = await this.cartaoRepository.buscarPorNome(
        usuarioId,
        atualizado.nome
      )
      if (duplicado && duplicado.id !== existente.id) {
        throw new CartaoInvalidoError(
          `Já existe um cartão cadastrado com o nome "${atualizado.nome}".`
        )
      }
    }

    const salvo = await this.cartaoRepository.atualizar(atualizado)

    return {
      id: salvo.id,
      nome: salvo.nome,
      limiteFatura: salvo.limiteFatura,
      diaFechamento: salvo.diaFechamento,
      diaVencimento: salvo.diaVencimento,
      alertaPercentual: salvo.alertaPercentual,
    }
  }
}

module.exports = { AtualizarCartaoCreditoUseCase }
