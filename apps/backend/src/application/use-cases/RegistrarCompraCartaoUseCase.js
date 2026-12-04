const { CompraCartao } = require('../../domain/entities/CompraCartao')
const { Periodo } = require('../../domain/value-objects/Periodo')
const { classificarCategoria } = require('../../domain/services/ClassificadorDeCategoria')
const {
  projetarFaturasCartao,
  calcularConsumoCartoesNoMesEmCentavos,
} = require('../../domain/services/CalculadoraFaturas')
const { CartaoInvalidoError } = require('../../domain/errors/CartaoInvalidoError')
const { RecursoNaoEncontradoError } = require('../../domain/errors/RecursoNaoEncontradoError')
const { AcessoNegadoError } = require('../../domain/errors/AcessoNegadoError')

class RegistrarCompraCartaoUseCase {
  constructor(
    cartaoRepository,
    compraCartaoRepository,
    usuarioRepository = null,
    {
      limiteGastoRepository = null,
      gastoRepository = null,
      agora = () => new Date(),
      fuso = 'America/Sao_Paulo',
    } = {}
  ) {
    this.cartaoRepository = cartaoRepository
    this.compraCartaoRepository = compraCartaoRepository
    this.usuarioRepository = usuarioRepository
    this.limiteGastoRepository = limiteGastoRepository
    this.gastoRepository = gastoRepository
    this.agora = agora
    this.fuso = fuso
  }

  async execute({
    usuarioId = null,
    whatsappId = null,
    nomeUsuario = 'Desconhecido',
    cartaoId = null,
    nomeCartao = null,
    descricao,
    categoria = null,
    valorTotal,
    totalParcelas = 1,
    dataCompra = null,
  }) {
    const idDoUsuario = await this.resolverUsuarioId({
      usuarioId,
      whatsappId,
      nomeUsuario,
    })

    const cartao = await this.resolverCartao({
      usuarioId: idDoUsuario,
      cartaoId,
      nomeCartao,
    })

    const dataEfetiva = dataCompra ? new Date(dataCompra) : this.agora()
    const competenciaPrimeiraFatura = cartao.calcularCompetenciaFatura(
      dataEfetiva,
      this.fuso
    )
    const categoriaNormalizada = classificarCategoria(categoria || descricao)

    const compra = CompraCartao.criar({
      usuarioId: idDoUsuario,
      cartaoId: cartao.id,
      descricao,
      categoria: categoriaNormalizada,
      valorTotal,
      totalParcelas,
      dataCompra: dataEfetiva,
      competenciaPrimeiraFatura,
    })

    const compraSalva = await this.compraCartaoRepository.salvar(compra)
    const parcelas = compraSalva.gerarParcelas()

    const todasComprasDoCartao = await this.compraCartaoRepository.listarPorUsuario(
      idDoUsuario,
      { cartaoId: cartao.id }
    )
    const projecao = projetarFaturasCartao({
      cartao,
      compras: todasComprasDoCartao,
      agora: this.agora(),
      fuso: this.fuso,
      quantidadeMeses: Math.max(6, compraSalva.totalParcelas + 1),
    })

    const competenciasAfetadas = new Set(parcelas.map((p) => p.competencia))
    const alertasFatura = projecao.faturas
      .filter(
        (fatura) =>
          competenciasAfetadas.has(fatura.competencia) &&
          (fatura.status === 'alerta' || fatura.status === 'excedido')
      )
      .map((fatura) => ({
        cartaoNome: cartao.nome,
        competencia: fatura.competencia,
        total: fatura.total,
        limiteFatura: fatura.limiteFatura,
        percentualConsumido: fatura.percentualConsumido,
        status: fatura.status,
      }))

    const resultado = {
      id: compraSalva.id,
      cartaoId: cartao.id,
      cartaoNome: cartao.nome,
      descricao: compraSalva.descricao,
      categoria: compraSalva.categoria,
      valorTotal: compraSalva.valorTotal,
      totalParcelas: compraSalva.totalParcelas,
      valorParcela: parcelas[0].valor,
      dataCompra: compraSalva.dataCompra.toISOString(),
      competenciaPrimeiraFatura: compraSalva.competenciaPrimeiraFatura,
      competenciaUltimaFatura: parcelas[parcelas.length - 1].competencia,
      alertasFatura,
    }

    if (this.limiteGastoRepository && this.gastoRepository) {
      resultado.alertasLimite = await this.avaliarAlertasDeLimite(
        idDoUsuario,
        compraSalva.categoria
      )
    }

    return resultado
  }

  async avaliarAlertasDeLimite(usuarioId, categoria) {
    const limites = await this.limiteGastoRepository.listarPorUsuario(usuarioId)
    const limitesRelevantes = limites.filter(
      (limite) => limite.ehGlobal || limite.categoria === categoria
    )
    if (limitesRelevantes.length === 0) return []

    const agora = this.agora()
    const periodoMensal = Periodo.de('mes', { agora, fuso: this.fuso })
    const [gastosDoMes, comprasUsuario, cartoesUsuario] = await Promise.all([
      this.gastoRepository.buscarPorPeriodo(
        usuarioId,
        periodoMensal.inicio,
        periodoMensal.fim
      ),
      this.compraCartaoRepository.listarPorUsuario(usuarioId),
      this.cartaoRepository.listarPorUsuario(usuarioId),
    ])

    let totalGlobalEmCentavos = 0
    let totalCategoriaEmCentavos = 0

    for (const gasto of gastosDoMes) {
      totalGlobalEmCentavos += gasto.valorEmCentavos
      if (gasto.categoria === categoria) {
        totalCategoriaEmCentavos += gasto.valorEmCentavos
      }
    }

    const consumoCartoes = calcularConsumoCartoesNoMesEmCentavos({
      cartoes: cartoesUsuario,
      compras: comprasUsuario,
      agora,
      fuso: this.fuso,
    })

    totalGlobalEmCentavos += consumoCartoes.totalGlobalEmCentavos
    totalCategoriaEmCentavos +=
      consumoCartoes.totalPorCategoriaEmCentavos.get(categoria) || 0

    return limitesRelevantes
      .map((limite) =>
        limite.avaliarConsumo(
          limite.ehGlobal ? totalGlobalEmCentavos : totalCategoriaEmCentavos
        )
      )
      .filter((avaliacao) => avaliacao.status !== 'ok')
  }

  async resolverUsuarioId({ usuarioId, whatsappId, nomeUsuario }) {
    if (usuarioId) return usuarioId
    if (!whatsappId || !this.usuarioRepository) {
      throw new CartaoInvalidoError('Usuário não identificado para registrar a compra.')
    }
    const usuario = await this.usuarioRepository.obterOuCriarPorWhatsappId(
      whatsappId,
      nomeUsuario
    )
    return usuario.id
  }

  async resolverCartao({ usuarioId, cartaoId, nomeCartao }) {
    if (cartaoId) {
      const cartao = await this.cartaoRepository.buscarPorId(cartaoId)
      if (!cartao) {
        throw new RecursoNaoEncontradoError('Cartão de crédito não encontrado.')
      }
      if (cartao.usuarioId !== usuarioId) {
        throw new AcessoNegadoError('Você não tem permissão para lançar neste cartão.')
      }
      return cartao
    }

    if (nomeCartao) {
      const cartao = await this.cartaoRepository.buscarPorNome(usuarioId, nomeCartao)
      if (!cartao) {
        throw new RecursoNaoEncontradoError(
          `Cartão "${nomeCartao}" não encontrado. Cadastre-o na plataforma web ou confira o nome.`
        )
      }
      return cartao
    }

    const cartoes = await this.cartaoRepository.listarPorUsuario(usuarioId)
    if (cartoes.length === 0) {
      throw new CartaoInvalidoError(
        'Você ainda não tem nenhum cartão cadastrado. Cadastre um cartão na plataforma web ou use !cartao.'
      )
    }
    if (cartoes.length > 1) {
      const nomes = cartoes.map((c) => c.nome).join(', ')
      throw new CartaoInvalidoError(
        `Você possui mais de um cartão (${nomes}). Informe o nome do cartão no comando.`
      )
    }

    return cartoes[0]
  }
}

module.exports = { RegistrarCompraCartaoUseCase }
