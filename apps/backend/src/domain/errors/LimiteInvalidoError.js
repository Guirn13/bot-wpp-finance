const { DomainError } = require('./DomainError')

class LimiteInvalidoError extends DomainError {
  constructor(message = 'Os dados do limite de gasto são inválidos.') {
    super(message)
    this.name = 'LimiteInvalidoError'
  }
}

module.exports = { LimiteInvalidoError }
