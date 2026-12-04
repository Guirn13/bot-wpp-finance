const express = require('express')
const cors = require('cors')
const { REGRAS_DE_CATEGORIA } = require('../../domain/services/ClassificadorDeCategoria')
const { criarAuthMiddleware } = require('./authMiddleware')
const { criarErrorHandler } = require('./errorHandler')

function criarHttpApp({
  autenticarUsuarioWebUseCase,
  registrarGastoUseCase,
  obterResumoUseCase,
  listarGastosUseCase,
  editarGastoUseCase,
  excluirGastoUseCase,
  definirLimiteGastoUseCase,
  listarLimitesComConsumoUseCase,
  removerLimiteGastoUseCase,
  gerarCodigoVinculacaoUseCase,
  cadastrarCartaoCreditoUseCase = null,
  atualizarCartaoCreditoUseCase = null,
  removerCartaoCreditoUseCase = null,
  listarCartoesComFaturasUseCase = null,
  registrarCompraCartaoUseCase = null,
  excluirCompraCartaoUseCase = null,
  corsOrigin = 'http://localhost:5173',
  logger = console,
}) {
  const app = express()

  app.use(cors({ origin: corsOrigin, credentials: true }))
  app.use(express.json())

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' })
  })

  const autenticar = criarAuthMiddleware(autenticarUsuarioWebUseCase)

  app.get('/api/me', autenticar, (req, res) => {
    res.json(req.usuario)
  })

  app.get('/api/categorias', autenticar, (_req, res) => {
    res.json({
      categorias: REGRAS_DE_CATEGORIA.map((regra) => regra.categoria),
    })
  })

  app.post('/api/whatsapp/codigo-vinculacao', autenticar, async (req, res, next) => {
    try {
      const resultado = await gerarCodigoVinculacaoUseCase.execute({
        usuarioId: req.usuario.id,
      })
      res.status(201).json(resultado)
    } catch (erro) {
      next(erro)
    }
  })

  app.get('/api/gastos', autenticar, async (req, res, next) => {
    try {
      const gastos = await listarGastosUseCase.execute({
        usuarioId: req.usuario.id,
        tipoPeriodo: req.query.periodo || 'mes',
        categoria: req.query.categoria || null,
      })
      res.json({ itens: gastos })
    } catch (erro) {
      next(erro)
    }
  })

  app.post('/api/gastos', autenticar, async (req, res, next) => {
    try {
      const { categoria, valor, data, formaPagamento } = req.body || {}
      const gasto = await registrarGastoUseCase.execute({
        usuarioId: req.usuario.id,
        categoria,
        valor: Number(valor),
        data,
        formaPagamento,
      })
      res.status(201).json(gasto)
    } catch (erro) {
      next(erro)
    }
  })

  app.patch('/api/gastos/:id', autenticar, async (req, res, next) => {
    try {
      const { categoria, valor, data, formaPagamento } = req.body || {}
      const gasto = await editarGastoUseCase.execute({
        usuarioId: req.usuario.id,
        gastoId: req.params.id,
        categoria,
        valor: valor !== undefined ? Number(valor) : undefined,
        data,
        formaPagamento,
      })
      res.json(gasto)
    } catch (erro) {
      next(erro)
    }
  })

  app.delete('/api/gastos/:id', autenticar, async (req, res, next) => {
    try {
      const resultado = await excluirGastoUseCase.execute({
        usuarioId: req.usuario.id,
        gastoId: req.params.id,
      })
      res.json(resultado)
    } catch (erro) {
      next(erro)
    }
  })

  app.get('/api/resumo', autenticar, async (req, res, next) => {
    try {
      const resumo = await obterResumoUseCase.execute({
        usuarioId: req.usuario.id,
        tipoPeriodo: req.query.periodo || 'mes',
      })
      res.json(resumo)
    } catch (erro) {
      next(erro)
    }
  })

  app.get('/api/limites', autenticar, async (req, res, next) => {
    try {
      const limites = await listarLimitesComConsumoUseCase.execute({
        usuarioId: req.usuario.id,
      })
      res.json({ itens: limites })
    } catch (erro) {
      next(erro)
    }
  })

  app.put('/api/limites', autenticar, async (req, res, next) => {
    try {
      const { categoria, valorLimite, periodo, alertaPercentual } = req.body || {}
      const limite = await definirLimiteGastoUseCase.execute({
        usuarioId: req.usuario.id,
        categoria: categoria ?? null,
        valorLimite: Number(valorLimite),
        periodo,
        alertaPercentual,
      })
      res.json(limite)
    } catch (erro) {
      next(erro)
    }
  })

  app.delete('/api/limites/:id', autenticar, async (req, res, next) => {
    try {
      const resultado = await removerLimiteGastoUseCase.execute({
        usuarioId: req.usuario.id,
        limiteId: req.params.id,
      })
      res.json(resultado)
    } catch (erro) {
      next(erro)
    }
  })

  if (listarCartoesComFaturasUseCase) {
    app.get('/api/cartoes', autenticar, async (req, res, next) => {
      try {
        const meses = req.query.meses ? Number(req.query.meses) : 6
        const resultado = await listarCartoesComFaturasUseCase.execute({
          usuarioId: req.usuario.id,
          quantidadeMeses: meses,
        })
        res.json(resultado)
      } catch (erro) {
        next(erro)
      }
    })
  }

  if (cadastrarCartaoCreditoUseCase) {
    app.post('/api/cartoes', autenticar, async (req, res, next) => {
      try {
        const { nome, limiteFatura, diaFechamento, diaVencimento, alertaPercentual } =
          req.body || {}
        const cartao = await cadastrarCartaoCreditoUseCase.execute({
          usuarioId: req.usuario.id,
          nome,
          limiteFatura: Number(limiteFatura),
          diaFechamento: Number(diaFechamento),
          diaVencimento: Number(diaVencimento),
          alertaPercentual:
            alertaPercentual !== undefined ? Number(alertaPercentual) : undefined,
        })
        res.status(201).json(cartao)
      } catch (erro) {
        next(erro)
      }
    })
  }

  if (atualizarCartaoCreditoUseCase) {
    app.patch('/api/cartoes/:id', autenticar, async (req, res, next) => {
      try {
        const { nome, limiteFatura, diaFechamento, diaVencimento, alertaPercentual } =
          req.body || {}
        const cartao = await atualizarCartaoCreditoUseCase.execute({
          usuarioId: req.usuario.id,
          cartaoId: req.params.id,
          nome,
          limiteFatura: limiteFatura !== undefined ? Number(limiteFatura) : undefined,
          diaFechamento: diaFechamento !== undefined ? Number(diaFechamento) : undefined,
          diaVencimento: diaVencimento !== undefined ? Number(diaVencimento) : undefined,
          alertaPercentual:
            alertaPercentual !== undefined ? Number(alertaPercentual) : undefined,
        })
        res.json(cartao)
      } catch (erro) {
        next(erro)
      }
    })
  }

  if (removerCartaoCreditoUseCase) {
    app.delete('/api/cartoes/:id', autenticar, async (req, res, next) => {
      try {
        const resultado = await removerCartaoCreditoUseCase.execute({
          usuarioId: req.usuario.id,
          cartaoId: req.params.id,
        })
        res.json(resultado)
      } catch (erro) {
        next(erro)
      }
    })
  }

  if (registrarCompraCartaoUseCase) {
    app.post('/api/cartoes/:id/compras', autenticar, async (req, res, next) => {
      try {
        const { descricao, categoria, valorTotal, totalParcelas, dataCompra } =
          req.body || {}
        const compra = await registrarCompraCartaoUseCase.execute({
          usuarioId: req.usuario.id,
          cartaoId: req.params.id,
          descricao,
          categoria,
          valorTotal: Number(valorTotal),
          totalParcelas: totalParcelas !== undefined ? Number(totalParcelas) : 1,
          dataCompra,
        })
        res.status(201).json(compra)
      } catch (erro) {
        next(erro)
      }
    })
  }

  if (excluirCompraCartaoUseCase) {
    app.delete('/api/compras-cartao/:id', autenticar, async (req, res, next) => {
      try {
        const resultado = await excluirCompraCartaoUseCase.execute({
          usuarioId: req.usuario.id,
          compraId: req.params.id,
        })
        res.json(resultado)
      } catch (erro) {
        next(erro)
      }
    })
  }

  app.use(criarErrorHandler(logger))

  return app
}

module.exports = { criarHttpApp }
