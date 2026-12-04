const { describe, it } = require('node:test')
const assert = require('node:assert/strict')
const { CartaoCredito } = require('../../src/domain/entities/CartaoCredito')
const { CompraCartao } = require('../../src/domain/entities/CompraCartao')
const { projetarFaturasCartao } = require('../../src/domain/services/CalculadoraFaturas')
const { CartaoInvalidoError } = require('../../src/domain/errors/CartaoInvalidoError')
const { CompraCartaoInvalidaError } = require('../../src/domain/errors/CompraCartaoInvalidaError')

describe('CartaoCredito e CompraCartao', () => {
  it('calcula competência corretamente quando vencimento é no mês seguinte ao fechamento', () => {
    const cartao = CartaoCredito.criar({
      usuarioId: 'user-1',
      nome: 'Nubank',
      limiteFatura: 3000,
      diaFechamento: 25,
      diaVencimento: 5,
    })

    assert.equal(
      cartao.calcularCompetenciaFatura(new Date('2026-11-20T15:00:00Z')),
      '2026-12'
    )
    assert.equal(
      cartao.calcularCompetenciaFatura(new Date('2026-11-25T15:00:00Z')),
      '2027-01'
    )
  })

  it('calcula competência corretamente quando vencimento é no mesmo mês do fechamento', () => {
    const cartao = CartaoCredito.criar({
      usuarioId: 'user-1',
      nome: 'Inter',
      limiteFatura: 2000,
      diaFechamento: 5,
      diaVencimento: 15,
    })

    assert.equal(
      cartao.calcularCompetenciaFatura(new Date('2026-11-03T15:00:00Z')),
      '2026-11'
    )
    assert.equal(
      cartao.calcularCompetenciaFatura(new Date('2026-11-10T15:00:00Z')),
      '2026-12'
    )
  })

  it('divide parcelas com precisão em centavos sem perder diferença de arredondamento', () => {
    const compra = new CompraCartao({
      id: 'compra-1',
      usuarioId: 'user-1',
      cartaoId: 'cartao-1',
      descricao: 'Fone Bluetooth',
      categoria: 'lazer',
      valorTotal: 100,
      totalParcelas: 3,
      dataCompra: new Date('2026-11-10T12:00:00Z'),
      competenciaPrimeiraFatura: '2026-12',
    })

    const parcelas = compra.gerarParcelas()
    assert.equal(parcelas.length, 3)
    assert.deepEqual(
      parcelas.map((p) => p.valor),
      [33.34, 33.33, 33.33]
    )
    assert.deepEqual(
      parcelas.map((p) => p.competencia),
      ['2026-12', '2027-01', '2027-02']
    )

    const somaCentavos = parcelas.reduce((acc, p) => acc + p.valorEmCentavos, 0)
    assert.equal(somaCentavos, 10000)
  })

  it('projeta faturas futuras com status ok, alerta e excedido', () => {
    const cartao = new CartaoCredito({
      id: 'cartao-1',
      usuarioId: 'user-1',
      nome: 'Nubank',
      limiteFatura: 1000,
      diaFechamento: 25,
      diaVencimento: 5,
      alertaPercentual: 80,
    })

    const compras = [
      new CompraCartao({
        id: 'c1',
        usuarioId: 'user-1',
        cartaoId: 'cartao-1',
        descricao: 'Notebook',
        categoria: 'educação',
        valorTotal: 2700,
        totalParcelas: 3,
        dataCompra: new Date('2026-11-10T12:00:00Z'),
        competenciaPrimeiraFatura: '2026-12',
      }),
      new CompraCartao({
        id: 'c2',
        usuarioId: 'user-1',
        cartaoId: 'cartao-1',
        descricao: 'Mouse',
        categoria: 'lazer',
        valorTotal: 200,
        totalParcelas: 1,
        dataCompra: new Date('2026-11-15T12:00:00Z'),
        competenciaPrimeiraFatura: '2026-12',
      }),
    ]

    const projecao = projetarFaturasCartao({
      cartao,
      compras,
      agora: new Date('2026-11-20T12:00:00Z'),
      quantidadeMeses: 4,
    })

    assert.equal(projecao.competenciaAtual, '2026-12')
    assert.equal(projecao.totalComprometidoFuturo, 2900)

    assert.equal(projecao.faturas[0].competencia, '2026-12')
    assert.equal(projecao.faturas[0].total, 1100)
    assert.equal(projecao.faturas[0].status, 'excedido')

    assert.equal(projecao.faturas[1].competencia, '2027-01')
    assert.equal(projecao.faturas[1].total, 900)
    assert.equal(projecao.faturas[1].status, 'alerta')

    assert.equal(projecao.faturas[3].competencia, '2027-03')
    assert.equal(projecao.faturas[3].total, 0)
    assert.equal(projecao.faturas[3].status, 'ok')
  })

  it('valida regras de domínio para cartão e compra inválidos', () => {
    assert.throws(
      () =>
        CartaoCredito.criar({
          usuarioId: 'user-1',
          nome: 'Nubank',
          limiteFatura: 1000,
          diaFechamento: 35,
          diaVencimento: 5,
        }),
      CartaoInvalidoError
    )

    assert.throws(
      () =>
        CompraCartao.criar({
          usuarioId: 'user-1',
          cartaoId: 'cartao-1',
          descricao: 'TV',
          categoria: 'lazer',
          valorTotal: 2000,
          totalParcelas: 72,
          competenciaPrimeiraFatura: '2026-12',
        }),
      CompraCartaoInvalidaError
    )
  })
})
