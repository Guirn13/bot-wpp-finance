const { randomUUID } = require('node:crypto')
const { ILimiteGastoRepository } = require('../../application/ports/out/ILimiteGastoRepository')

class InMemoryLimiteGastoRepository extends ILimiteGastoRepository {
  constructor() {
    super()
    this.limites = []
  }

  async salvarOuAtualizar(limite) {
    const indiceExistente = this.limites.findIndex(
      (item) =>
        item.usuarioId === limite.usuarioId &&
        item.periodo === limite.periodo &&
        item.categoria === limite.categoria
    )

    if (indiceExistente !== -1) {
      const atualizado = limite.comId(this.limites[indiceExistente].id)
      this.limites[indiceExistente] = atualizado
      return atualizado
    }

    const salvo = limite.comId(limite.id || randomUUID())
    this.limites.push(salvo)
    return salvo
  }

  async listarPorUsuario(usuarioId) {
    return this.limites
      .filter((item) => item.usuarioId === usuarioId)
      .sort((a, b) => {
        if (a.categoria === null) return -1
        if (b.categoria === null) return 1
        return a.categoria.localeCompare(b.categoria)
      })
  }

  async buscarPorId(id) {
    return this.limites.find((item) => item.id === id) || null
  }

  async remover(id) {
    this.limites = this.limites.filter((item) => item.id !== id)
  }
}

module.exports = { InMemoryLimiteGastoRepository }
