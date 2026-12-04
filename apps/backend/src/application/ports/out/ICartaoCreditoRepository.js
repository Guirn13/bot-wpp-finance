class ICartaoCreditoRepository {
  async salvar(_cartao) {
    throw new Error('Método salvar() deve ser implementado.')
  }

  async atualizar(_cartao) {
    throw new Error('Método atualizar() deve ser implementado.')
  }

  async listarPorUsuario(_usuarioId) {
    throw new Error('Método listarPorUsuario() deve ser implementado.')
  }

  async buscarPorId(_id) {
    throw new Error('Método buscarPorId() deve ser implementado.')
  }

  async buscarPorNome(_usuarioId, _nome) {
    throw new Error('Método buscarPorNome() deve ser implementado.')
  }

  async remover(_id) {
    throw new Error('Método remover() deve ser implementado.')
  }
}

module.exports = { ICartaoCreditoRepository }
