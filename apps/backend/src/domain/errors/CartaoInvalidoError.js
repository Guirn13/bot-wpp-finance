const { DomainError } = require('./DomainError')

class CartaoInvalidoError extends DomainError {
  constructor(mensagem = 'Dados do cartão de crédito inválidos.') {
    super(mensagem)
  }
}

module.exports = { CartaoInvalidoError }
