class ICompraCartaoRepository {
  async salvar(_compra) {
    throw new Error('Método salvar() deve ser implementado.')
  }

  async listarPorUsuario(_usuarioId, _filtros) {
    throw new Error('Método listarPorUsuario() deve ser implementado.')
  }

  async buscarPorId(_id) {
    throw new Error('Método buscarPorId() deve ser implementado.')
  }

  async remover(_id) {
    throw new Error('Método remover() deve ser implementado.')
  }
}

module.exports = { ICompraCartaoRepository }
