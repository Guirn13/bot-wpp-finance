const { DomainError } = require('../../domain/errors/DomainError')
const { RecursoNaoEncontradoError } = require('../../domain/errors/RecursoNaoEncontradoError')
const { AcessoNegadoError } = require('../../domain/errors/AcessoNegadoError')
const { RepositorioIndisponivelError } = require('../../application/errors/RepositorioIndisponivelError')

function criarErrorHandler(logger = console) {
  return function errorHandler(erro, _req, res, _next) {
    if (erro instanceof RecursoNaoEncontradoError) {
      return res.status(404).json({ erro: erro.message })
    }

    if (erro instanceof AcessoNegadoError) {
      return res.status(403).json({ erro: erro.message })
    }

    if (erro instanceof DomainError) {
      return res.status(400).json({ erro: erro.message })
    }

    if (erro instanceof RepositorioIndisponivelError) {
      logger.error('[http:repositorio]', erro.message)
      return res.status(503).json({
        erro: 'Serviço temporariamente indisponível. Tente novamente em instantes.',
      })
    }

    logger.error('[http:erro inesperado]', erro)
    return res.status(500).json({ erro: 'Erro interno do servidor.' })
  }
}

module.exports = { criarErrorHandler }
