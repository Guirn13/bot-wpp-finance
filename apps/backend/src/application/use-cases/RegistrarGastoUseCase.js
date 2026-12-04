const { IRegistrarGastoUseCase } = require('../ports/in/IRegistrarGastoUseCase')
const { Gasto } = require('../../domain/entities/Gasto')
const { Periodo, FUSO_HORARIO_PADRAO } = require('../../domain/value-objects/Periodo')
const { classificarCategoria } = require('../../domain/services/ClassificadorDeCategoria')
const {
  calcularConsumoCartoesNoMesEmCentavos,
} = require('../../domain/services/CalculadoraFaturas')

class RegistrarGastoUseCase extends IRegistrarGastoUseCase {
  constructor(
    gastoRepository,
    usuarioRepository,
    {
      limiteGastoRepository = null,
      compraCartaoRepository = null,
      cartaoCreditoRepository = null,
      relogio = () => new Date(),
      fuso = FUSO_HORARIO_PADRAO,
    } = {}
  ) {
    super()
    this.gastoRepository = gastoRepository
    this.usuarioRepository = usuarioRepository
    this.limiteGastoRepository = limiteGastoRepository
    this.compraCartaoRepository = compraCartaoRepository
    this.cartaoCreditoRepository = cartaoCreditoRepository
    this.relogio = relogio
    this.fuso = fuso
    this.promessasDeUsuarioPorWhatsappId = new Map()
  }

  async execute({
    usuarioId,
    whatsappId,
    nome,
    categoria,
    valor,
    data,
    formaPagamento = null,
  }) {
    const idDoUsuario = usuarioId || (await this.resolverUsuario(whatsappId, nome)).id
    const categoriaClassificada = classificarCategoria(categoria)
    const dataDoGasto = data instanceof Date ? data : data ? new Date(data) : this.relogio()

    const novoGasto = Gasto.criar({
      usuarioId: idDoUsuario,
      categoria: categoriaClassificada,
      valor,
      data: dataDoGasto,
      formaPagamento,
    })

    const gastoSalvo = await this.gastoRepository.salvar(novoGasto)
    const resultado = {
      id: gastoSalvo.id,
      categoria: gastoSalvo.categoria,
      valor: gastoSalvo.valor,
      data: gastoSalvo.data,
      formaPagamento: gastoSalvo.formaPagamento,
    }

    if (this.limiteGastoRepository) {
      resultado.alertasLimite = await this.avaliarAlertasDeLimite(
        idDoUsuario,
        gastoSalvo.categoria
      )
    }

    return resultado
  }

  async avaliarAlertasDeLimite(usuarioId, categoria) {
    if (!this.limiteGastoRepository) return []

    const limites = await this.limiteGastoRepository.listarPorUsuario(usuarioId)
    const limitesRelevantes = limites.filter(
      (limite) => limite.ehGlobal || limite.categoria === categoria
    )

    if (limitesRelevantes.length === 0) return []

    const agora = this.relogio()
    const periodoMensal = Periodo.de('mes', {
      agora,
      fuso: this.fuso,
    })

    const [gastosDoMes, comprasCartao, cartoes] = await Promise.all([
      this.gastoRepository.buscarPorPeriodo(
        usuarioId,
        periodoMensal.inicio,
        periodoMensal.fim
      ),
      this.compraCartaoRepository
        ? this.compraCartaoRepository.listarPorUsuario(usuarioId)
        : Promise.resolve([]),
      this.cartaoCreditoRepository
        ? this.cartaoCreditoRepository.listarPorUsuario(usuarioId)
        : Promise.resolve([]),
    ])

    let totalGlobalEmCentavos = 0
    let totalCategoriaEmCentavos = 0

    for (const gasto of gastosDoMes) {
      totalGlobalEmCentavos += gasto.valorEmCentavos
      if (gasto.categoria === categoria) {
        totalCategoriaEmCentavos += gasto.valorEmCentavos
      }
    }

    if (comprasCartao.length > 0) {
      const consumoCartoes = calcularConsumoCartoesNoMesEmCentavos({
        cartoes,
        compras: comprasCartao,
        agora,
        fuso: this.fuso,
      })

      totalGlobalEmCentavos += consumoCartoes.totalGlobalEmCentavos
      totalCategoriaEmCentavos +=
        consumoCartoes.totalPorCategoriaEmCentavos.get(categoria) || 0
    }

    return limitesRelevantes
      .map((limite) =>
        limite.avaliarConsumo(
          limite.ehGlobal ? totalGlobalEmCentavos : totalCategoriaEmCentavos
        )
      )
      .filter((avaliacao) => avaliacao.status !== 'ok')
  }

  resolverUsuario(whatsappId, nome) {
    if (!this.promessasDeUsuarioPorWhatsappId.has(whatsappId)) {
      const promessaDeResolucao = this.usuarioRepository
        .obterOuCriarPorWhatsappId(whatsappId, nome)
        .catch((erro) => {
          this.promessasDeUsuarioPorWhatsappId.delete(whatsappId)
          throw erro
        })

      this.promessasDeUsuarioPorWhatsappId.set(whatsappId, promessaDeResolucao)
    }

    return this.promessasDeUsuarioPorWhatsappId.get(whatsappId)
  }
}

module.exports = { RegistrarGastoUseCase }
