const { randomInt } = require('node:crypto')

const MINUTOS_DE_VALIDADE_PADRAO = 10

function gerarCodigoNumerico() {
  return String(randomInt(100000, 1000000))
}

class GerarCodigoVinculacaoUseCase {
  constructor(
    vinculacaoRepository,
    {
      relogio = () => new Date(),
      geradorDeCodigo = gerarCodigoNumerico,
      minutosDeValidade = MINUTOS_DE_VALIDADE_PADRAO,
    } = {}
  ) {
    this.vinculacaoRepository = vinculacaoRepository
    this.relogio = relogio
    this.geradorDeCodigo = geradorDeCodigo
    this.minutosDeValidade = minutosDeValidade
  }

  async execute({ usuarioId }) {
    const agora = this.relogio()
    const expiraEm = new Date(agora.getTime() + this.minutosDeValidade * 60 * 1000)
    const codigo = this.geradorDeCodigo()

    const registro = await this.vinculacaoRepository.criarCodigo({
      usuarioId,
      codigo,
      expiraEm,
    })

    return {
      codigo: registro.codigo,
      expiraEm: registro.expiraEm,
    }
  }
}

module.exports = { GerarCodigoVinculacaoUseCase, MINUTOS_DE_VALIDADE_PADRAO }
