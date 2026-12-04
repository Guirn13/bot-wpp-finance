const { DomainError } = require('./DomainError')

class AcessoNegadoError extends DomainError {
  constructor(message = 'Você não tem permissão para acessar este recurso.') {
    super(message)
    this.name = 'AcessoNegadoError'
  }
}

module.exports = { AcessoNegadoError }
