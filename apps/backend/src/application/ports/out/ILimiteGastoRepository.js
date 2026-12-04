class ILimiteGastoRepository {
  async salvarOuAtualizar(limite) {
    throw new Error('ILimiteGastoRepository.salvarOuAtualizar não implementado')
  }

  async listarPorUsuario(usuarioId) {
    throw new Error('ILimiteGastoRepository.listarPorUsuario não implementado')
  }

  async buscarPorId(id) {
    throw new Error('ILimiteGastoRepository.buscarPorId não implementado')
  }

  async remover(id) {
    throw new Error('ILimiteGastoRepository.remover não implementado')
  }
}

module.exports = { ILimiteGastoRepository }
