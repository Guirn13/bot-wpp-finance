const { projetarFaturasConsolidadas } = require('../../domain/services/CalculadoraFaturas')

class ListarCartoesComFaturasUseCase {
  constructor(
    cartaoRepository,
    compraCartaoRepository,
    usuarioRepository = null,
    { agora = () => new Date(), fuso = 'America/Sao_Paulo' } = {}
  ) {
    this.cartaoRepository = cartaoRepository
    this.compraCartaoRepository = compraCartaoRepository
    this.usuarioRepository = usuarioRepository
    this.agora = agora
    this.fuso = fuso
  }

  async execute({
    usuarioId = null,
    whatsappId = null,
    nomeCartao = null,
    quantidadeMeses = 6,
  }) {
    const idDoUsuario = await this.resolverUsuarioId({ usuarioId, whatsappId })
    if (!idDoUsuario) {
      return {
        usuarioCadastrado: false,
        cartoes: [],
        consolidadoMensal: [],
        comprasAtivas: [],
      }
    }

    let cartoes = await this.cartaoRepository.listarPorUsuario(idDoUsuario)
    if (nomeCartao) {
      const filtro = String(nomeCartao).trim().toLowerCase()
      cartoes = cartoes.filter((c) => c.nome.toLowerCase() === filtro)
    }

    const compras = await this.compraCartaoRepository.listarPorUsuario(idDoUsuario)
    const projecao = projetarFaturasConsolidadas({
      cartoes,
      compras,
      agora: this.agora(),
      fuso: this.fuso,
      quantidadeMeses,
    })

    return {
      usuarioCadastrado: true,
      ...projecao,
    }
  }

  async resolverUsuarioId({ usuarioId, whatsappId }) {
    if (usuarioId) return usuarioId
    if (!whatsappId || !this.usuarioRepository) return null
    const usuario = await this.usuarioRepository.buscarPorWhatsappId(whatsappId)
    return usuario ? usuario.id : null
  }
}

module.exports = { ListarCartoesComFaturasUseCase }
