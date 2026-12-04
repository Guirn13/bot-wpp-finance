class IGastoRepository {
  async salvar(gasto) {
    throw new Error('IGastoRepository.salvar não implementado')
  }

  async buscarPorId(id) {
    throw new Error('IGastoRepository.buscarPorId não implementado')
  }

  async buscarPorPeriodo(usuarioId, dataInicio, dataFim) {
    throw new Error('IGastoRepository.buscarPorPeriodo não implementado')
  }

  async listar(usuarioId, { dataInicio, dataFim, categoria } = {}) {
    throw new Error('IGastoRepository.listar não implementado')
  }

  async atualizar(gasto) {
    throw new Error('IGastoRepository.atualizar não implementado')
  }

  async remover(id) {
    throw new Error('IGastoRepository.remover não implementado')
  }

  async transferirPorUsuario(usuarioOrigemId, usuarioDestinoId) {
    throw new Error('IGastoRepository.transferirPorUsuario não implementado')
  }
}

module.exports = { IGastoRepository }
