const { Periodo, FUSO_HORARIO_PADRAO } = require('../../domain/value-objects/Periodo')

class ListarGastosUseCase {
  constructor(
    gastoRepository,
    { relogio = () => new Date(), fuso = FUSO_HORARIO_PADRAO } = {}
  ) {
    this.gastoRepository = gastoRepository
    this.relogio = relogio
    this.fuso = fuso
  }

  async execute({ usuarioId, tipoPeriodo = 'mes', categoria = null }) {
    const periodo = Periodo.de(tipoPeriodo, {
      agora: this.relogio(),
      fuso: this.fuso,
    })

    const categoriaFiltrada = categoria
      ? String(categoria).trim().toLowerCase()
      : null

    const gastos = await this.gastoRepository.listar(usuarioId, {
      dataInicio: periodo.inicio,
      dataFim: periodo.fim,
      categoria: categoriaFiltrada,
    })

    return gastos.map((gasto) => ({
      id: gasto.id,
      categoria: gasto.categoria,
      valor: gasto.valor,
      data: gasto.data,
      formaPagamento: gasto.formaPagamento,
    }))
  }
}

module.exports = { ListarGastosUseCase }
