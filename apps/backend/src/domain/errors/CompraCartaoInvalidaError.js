const { DomainError } = require('./DomainError')

class CompraCartaoInvalidaError extends DomainError {
  constructor(mensagem = 'Dados da compra no cartão inválidos.') {
    super(mensagem)
  }
}

module.exports = { CompraCartaoInvalidaError }
