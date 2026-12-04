const { randomUUID } = require('node:crypto')
const { ICartaoCreditoRepository } = require('../../application/ports/out/ICartaoCreditoRepository')

class InMemoryCartaoCreditoRepository extends ICartaoCreditoRepository {
  constructor() {
    super()
    this.itens = []
  }

  async salvar(cartao) {
    const salvo = cartao.comId(cartao.id || randomUUID())
    this.itens.push(salvo)
    return salvo
  }

  async atualizar(cartao) {
    const indice = this.itens.findIndex((item) => item.id === cartao.id)
    if (indice !== -1) {
      this.itens[indice] = cartao
    }
    return cartao
  }

  async listarPorUsuario(usuarioId) {
    return this.itens
      .filter((item) => item.usuarioId === usuarioId)
      .sort((a, b) => a.nome.localeCompare(b.nome))
  }

  async buscarPorId(id) {
    return this.itens.find((item) => item.id === id) || null
  }

  async buscarPorNome(usuarioId, nome) {
    const alvo = String(nome || '').trim().toLowerCase()
    return (
      this.itens.find(
        (item) => item.usuarioId === usuarioId && item.nome.toLowerCase() === alvo
      ) || null
    )
  }

  async remover(id) {
    this.itens = this.itens.filter((item) => item.id !== id)
  }
}

module.exports = { InMemoryCartaoCreditoRepository }
