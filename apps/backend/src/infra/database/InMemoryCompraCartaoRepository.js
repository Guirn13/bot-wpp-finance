const { randomUUID } = require('node:crypto')
const { ICompraCartaoRepository } = require('../../application/ports/out/ICompraCartaoRepository')

class InMemoryCompraCartaoRepository extends ICompraCartaoRepository {
  constructor() {
    super()
    this.itens = []
  }

  async salvar(compra) {
    const salva = compra.comId(compra.id || randomUUID())
    this.itens.push(salva)
    return salva
  }

  async listarPorUsuario(usuarioId, { cartaoId = null } = {}) {
    return this.itens
      .filter(
        (item) =>
          item.usuarioId === usuarioId && (!cartaoId || item.cartaoId === cartaoId)
      )
      .sort((a, b) => b.dataCompra.getTime() - a.dataCompra.getTime())
  }

  async buscarPorId(id) {
    return this.itens.find((item) => item.id === id) || null
  }

  async remover(id) {
    this.itens = this.itens.filter((item) => item.id !== id)
  }
}

module.exports = { InMemoryCompraCartaoRepository }
