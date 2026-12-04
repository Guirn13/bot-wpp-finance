const { Periodo, FUSO_HORARIO_PADRAO } = require('../../domain/value-objects/Periodo')
const {
  calcularConsumoCartoesNoMesEmCentavos,
} = require('../../domain/services/CalculadoraFaturas')

class ListarLimitesComConsumoUseCase {
  constructor(
    limiteGastoRepository,
    gastoRepository,
    {
      compraCartaoRepository = null,
      cartaoCreditoRepository = null,
      relogio = () => new Date(),
      fuso = FUSO_HORARIO_PADRAO,
    } = {}
  ) {
    this.limiteGastoRepository = limiteGastoRepository
    this.gastoRepository = gastoRepository
    this.compraCartaoRepository = compraCartaoRepository
    this.cartaoCreditoRepository = cartaoCreditoRepository
    this.relogio = relogio
    this.fuso = fuso
  }

  async execute({ usuarioId }) {
    const limites = await this.limiteGastoRepository.listarPorUsuario(usuarioId)
    if (limites.length === 0) return []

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
    const totalPorCategoriaEmCentavos = new Map()

    for (const gasto of gastosDoMes) {
      totalGlobalEmCentavos += gasto.valorEmCentavos
      const acumulado = totalPorCategoriaEmCentavos.get(gasto.categoria) || 0
      totalPorCategoriaEmCentavos.set(
        gasto.categoria,
        acumulado + gasto.valorEmCentavos
      )
    }

    if (comprasCartao.length > 0) {
      const consumoCartoes = calcularConsumoCartoesNoMesEmCentavos({
        cartoes,
        compras: comprasCartao,
        agora,
        fuso: this.fuso,
      })

      totalGlobalEmCentavos += consumoCartoes.totalGlobalEmCentavos
      for (const [categoria, centavos] of consumoCartoes.totalPorCategoriaEmCentavos.entries()) {
        const acumulado = totalPorCategoriaEmCentavos.get(categoria) || 0
        totalPorCategoriaEmCentavos.set(categoria, acumulado + centavos)
      }
    }

    return limites.map((limite) => {
      const gastoEmCentavos = limite.ehGlobal
        ? totalGlobalEmCentavos
        : totalPorCategoriaEmCentavos.get(limite.categoria) || 0

      return limite.avaliarConsumo(gastoEmCentavos)
    })
  }
}

module.exports = { ListarLimitesComConsumoUseCase }
