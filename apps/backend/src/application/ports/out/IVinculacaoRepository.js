class IVinculacaoRepository {
  async criarCodigo({ usuarioId, codigo, expiraEm }) {
    throw new Error('IVinculacaoRepository.criarCodigo não implementado')
  }

  async buscarCodigoAtivo(codigo, agora) {
    throw new Error('IVinculacaoRepository.buscarCodigoAtivo não implementado')
  }

  async marcarComoUsado(id, usadoEm) {
    throw new Error('IVinculacaoRepository.marcarComoUsado não implementado')
  }
}

module.exports = { IVinculacaoRepository }
