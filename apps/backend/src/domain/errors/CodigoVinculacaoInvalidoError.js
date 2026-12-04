const { DomainError } = require('./DomainError')

class CodigoVinculacaoInvalidoError extends DomainError {
  constructor(message = 'Código de vinculação inválido ou expirado.') {
    super(message)
    this.name = 'CodigoVinculacaoInvalidoError'
  }
}

module.exports = { CodigoVinculacaoInvalidoError }
