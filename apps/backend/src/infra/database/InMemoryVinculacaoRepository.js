const { randomUUID } = require('node:crypto')
const { IVinculacaoRepository } = require('../../application/ports/out/IVinculacaoRepository')

class InMemoryVinculacaoRepository extends IVinculacaoRepository {
  constructor() {
    super()
    this.codigos = []
  }

  async criarCodigo({ usuarioId, codigo, expiraEm }) {
    const registro = {
      id: randomUUID(),
      usuarioId,
      codigo,
      expiraEm,
      usadoEm: null,
    }
    this.codigos.push(registro)
    return registro
  }

  async buscarCodigoAtivo(codigo, agora) {
    return (
      this.codigos.find(
        (item) =>
          item.codigo === codigo &&
          item.usadoEm === null &&
          item.expiraEm > agora
      ) || null
    )
  }

  async marcarComoUsado(id, usadoEm) {
    const registro = this.codigos.find((item) => item.id === id)
    if (registro) {
      registro.usadoEm = usadoEm
    }
  }
}

module.exports = { InMemoryVinculacaoRepository }
