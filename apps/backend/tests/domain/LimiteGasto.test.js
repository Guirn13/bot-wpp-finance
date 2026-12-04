const { describe, it } = require('node:test')
const assert = require('node:assert/strict')
const { LimiteGasto } = require('../../src/domain/entities/LimiteGasto')
const { LimiteInvalidoError } = require('../../src/domain/errors/LimiteInvalidoError')
const { ValorInvalidoError } = require('../../src/domain/errors/ValorInvalidoError')

describe('LimiteGasto', () => {
  it('cria limite mensal global e avalia status ok, alerta e excedido', () => {
    const limite = LimiteGasto.criar({
      usuarioId: 'user-1',
      categoria: null,
      valorLimite: 1000,
      alertaPercentual: 80,
    }).comId('lim-1')

    assert.equal(limite.ehGlobal, true)
    assert.equal(limite.valorLimiteEmCentavos, 100000)

    const ok = limite.avaliarConsumo(50000)
    assert.equal(ok.status, 'ok')
    assert.equal(ok.percentualConsumido, 50)
    assert.equal(ok.restante, 500)

    const alerta = limite.avaliarConsumo(80000)
    assert.equal(alerta.status, 'alerta')
    assert.equal(alerta.percentualConsumido, 80)

    const excedido = limite.avaliarConsumo(120000)
    assert.equal(excedido.status, 'excedido')
    assert.equal(excedido.restante, -200)
  })

  it('higieniza categoria e rejeita valores e percentuais inválidos', () => {
    const limite = LimiteGasto.criar({
      usuarioId: 'user-1',
      categoria: '  Alimentação  ',
      valorLimite: 500.5,
    })
    assert.equal(limite.categoria, 'alimentação')
    assert.equal(limite.alertaPercentual, 80)

    assert.throws(
      () => LimiteGasto.criar({ usuarioId: 'u1', valorLimite: 0 }),
      ValorInvalidoError
    )
    assert.throws(
      () => LimiteGasto.criar({ usuarioId: 'u1', valorLimite: 100, alertaPercentual: 150 }),
      LimiteInvalidoError
    )
    assert.throws(
      () => LimiteGasto.criar({ usuarioId: 'u1', valorLimite: 100, periodo: 'anual' }),
      LimiteInvalidoError
    )
  })
})
