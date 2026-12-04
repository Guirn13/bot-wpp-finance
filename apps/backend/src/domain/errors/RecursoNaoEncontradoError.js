const { DomainError } = require('./DomainError')

class RecursoNaoEncontradoError extends DomainError {
  constructor(message = 'Recurso não encontrado.') {
    super(message)
    this.name = 'RecursoNaoEncontradoError'
  }
}

module.exports = { RecursoNaoEncontradoError }
