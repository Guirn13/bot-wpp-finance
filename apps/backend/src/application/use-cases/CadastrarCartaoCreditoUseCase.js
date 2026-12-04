const { CartaoCredito } = require('../../domain/entities/CartaoCredito')
const { CartaoInvalidoError } = require('../../domain/errors/CartaoInvalidoError')

class CadastrarCartaoCreditoUseCase {
  constructor(cartaoRepository, usuarioRepository = null) {
    this.cartaoRepository = cartaoRepository
    this.usuarioRepository = usuarioRepository
  }

  async execute({
    usuarioId = null,
    whatsappId = null,
    nomeUsuario = 'Desconhecido',
    nome,
    limiteFatura,
    diaFechamento,
    diaVencimento,
    alertaPercentual,
  }) {
    const idDoUsuario = await this.resolverUsuarioId({
      usuarioId,
      whatsappId,
      nomeUsuario,
    })

    const cartao = CartaoCredito.criar({
      usuarioId: idDoUsuario,
      nome,
      limiteFatura,
      diaFechamento,
      diaVencimento,
      alertaPercentual,
    })

    const existente = await this.cartaoRepository.buscarPorNome(idDoUsuario, cartao.nome)
    if (existente) {
      throw new CartaoInvalidoError(
        `Já existe um cartão cadastrado com o nome "${cartao.nome}".`
      )
    }

    const salvo = await this.cartaoRepository.salvar(cartao)

    return {
      id: salvo.id,
      nome: salvo.nome,
      limiteFatura: salvo.limiteFatura,
      diaFechamento: salvo.diaFechamento,
      diaVencimento: salvo.diaVencimento,
      alertaPercentual: salvo.alertaPercentual,
    }
  }

  async resolverUsuarioId({ usuarioId, whatsappId, nomeUsuario }) {
    if (usuarioId) return usuarioId
    if (!whatsappId || !this.usuarioRepository) {
      throw new CartaoInvalidoError('Usuário não identificado para cadastrar o cartão.')
    }
    const usuario = await this.usuarioRepository.obterOuCriarPorWhatsappId(
      whatsappId,
      nomeUsuario
    )
    return usuario.id
  }
}

module.exports = { CadastrarCartaoCreditoUseCase }
