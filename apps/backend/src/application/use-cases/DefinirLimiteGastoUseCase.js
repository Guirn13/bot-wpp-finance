const { LimiteGasto } = require('../../domain/entities/LimiteGasto')
const { classificarCategoria } = require('../../domain/services/ClassificadorDeCategoria')

class DefinirLimiteGastoUseCase {
  constructor(limiteGastoRepository) {
    this.limiteGastoRepository = limiteGastoRepository
  }

  async execute({
    usuarioId,
    categoria = null,
    valorLimite,
    periodo = 'mensal',
    alertaPercentual,
  }) {
    const categoriaNormalizada =
      categoria === null || categoria === undefined || String(categoria).trim() === ''
        ? null
        : classificarCategoria(String(categoria))

    const limite = LimiteGasto.criar({
      usuarioId,
      categoria: categoriaNormalizada,
      valorLimite: Number(valorLimite),
      periodo,
      alertaPercentual,
    })

    const salvo = await this.limiteGastoRepository.salvarOuAtualizar(limite)

    return {
      id: salvo.id,
      categoria: salvo.categoria,
      valorLimite: salvo.valorLimite,
      periodo: salvo.periodo,
      alertaPercentual: salvo.alertaPercentual,
    }
  }
}

module.exports = { DefinirLimiteGastoUseCase }
