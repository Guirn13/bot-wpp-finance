const { randomUUID } = require('node:crypto')
const { IGastoRepository } = require('../../application/ports/out/IGastoRepository')
const { Gasto } = require('../../domain/entities/Gasto')

class InMemoryGastoRepository extends IGastoRepository {
  constructor() {
    super()
    this.gastos = []
  }

  async salvar(gasto) {
    const gastoSalvo = gasto.comId(gasto.id || randomUUID())
    this.gastos.push(gastoSalvo)
    return gastoSalvo
  }

  async buscarPorId(id) {
    return this.gastos.find((gasto) => gasto.id === id) || null
  }

  async buscarPorPeriodo(usuarioId, dataInicio, dataFim) {
    return this.gastos
      .filter(
        (gasto) =>
          gasto.usuarioId === usuarioId &&
          gasto.data >= dataInicio &&
          gasto.data < dataFim
      )
      .sort((primeiro, segundo) => primeiro.data - segundo.data)
  }

  async listar(usuarioId, { dataInicio, dataFim, categoria } = {}) {
    return this.gastos
      .filter((gasto) => {
        if (gasto.usuarioId !== usuarioId) return false
        if (dataInicio && gasto.data < dataInicio) return false
        if (dataFim && gasto.data >= dataFim) return false
        if (categoria && gasto.categoria !== categoria) return false
        return true
      })
      .sort((primeiro, segundo) => segundo.data - primeiro.data)
  }

  async atualizar(gastoAtualizado) {
    const indice = this.gastos.findIndex((g) => g.id === gastoAtualizado.id)
    if (indice === -1) return null
    this.gastos[indice] = gastoAtualizado
    return gastoAtualizado
  }

  async remover(id) {
    this.gastos = this.gastos.filter((gasto) => gasto.id !== id)
  }

  async transferirPorUsuario(usuarioOrigemId, usuarioDestinoId) {
    this.gastos = this.gastos.map((gasto) =>
      gasto.usuarioId === usuarioOrigemId
        ? new Gasto({
            id: gasto.id,
            usuarioId: usuarioDestinoId,
            categoria: gasto.categoria,
            valor: gasto.valor,
            data: gasto.data,
            formaPagamento: gasto.formaPagamento,
          })
        : gasto
    )
  }
}

module.exports = { InMemoryGastoRepository }
