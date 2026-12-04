const { LimiteInvalidoError } = require('../errors/LimiteInvalidoError')
const { CategoriaInvalidaError } = require('../errors/CategoriaInvalidaError')
const { ValorInvalidoError } = require('../errors/ValorInvalidoError')
const {
  VALOR_MAXIMO_PERMITIDO,
  TAMANHO_MAXIMO_CATEGORIA,
} = require('./Gasto')

const PERIODOS_LIMITE_VALIDOS = new Set(['mensal'])
const ALERTA_PERCENTUAL_PADRAO = 80
const CENTAVOS_POR_REAL = 100

function higienizarCategoriaOpcional(categoria) {
  if (categoria === null || categoria === undefined || categoria === '') {
    return null
  }

  if (typeof categoria !== 'string') {
    throw new CategoriaInvalidaError()
  }

  const normalizada = categoria.trim().replace(/\s+/g, ' ').toLowerCase()
  if (!normalizada) return null

  if (normalizada.length > TAMANHO_MAXIMO_CATEGORIA) {
    throw new CategoriaInvalidaError(
      `A categoria deve ter no máximo ${TAMANHO_MAXIMO_CATEGORIA} caracteres.`
    )
  }

  return normalizada
}

function validarValorLimite(valor) {
  if (typeof valor !== 'number' || !Number.isFinite(valor) || valor <= 0) {
    throw new ValorInvalidoError('O valor do limite deve ser maior que zero.')
  }

  const arredondado = Math.round(valor * CENTAVOS_POR_REAL) / CENTAVOS_POR_REAL
  if (arredondado <= 0) {
    throw new ValorInvalidoError('O valor do limite deve ser maior que zero.')
  }
  if (arredondado > VALOR_MAXIMO_PERMITIDO) {
    throw new ValorInvalidoError('O valor do limite informado é grande demais.')
  }

  return arredondado
}

function validarPeriodoLimite(periodo) {
  const normalizado = String(periodo || 'mensal').trim().toLowerCase()
  if (!PERIODOS_LIMITE_VALIDOS.has(normalizado)) {
    throw new LimiteInvalidoError(`Período de limite inválido: "${periodo}".`)
  }
  return normalizado
}

function validarAlertaPercentual(alertaPercentual) {
  const valor = alertaPercentual === undefined || alertaPercentual === null
    ? ALERTA_PERCENTUAL_PADRAO
    : Number(alertaPercentual)

  if (!Number.isInteger(valor) || valor < 1 || valor > 100) {
    throw new LimiteInvalidoError(
      'O percentual de alerta deve ser um número inteiro entre 1 e 100.'
    )
  }

  return valor
}

class LimiteGasto {
  constructor({
    id = null,
    usuarioId,
    categoria = null,
    valorLimite,
    periodo = 'mensal',
    alertaPercentual = ALERTA_PERCENTUAL_PADRAO,
  }) {
    if (!usuarioId) throw new Error('LimiteGasto requer um usuarioId.')

    this.id = id
    this.usuarioId = usuarioId
    this.categoria = higienizarCategoriaOpcional(categoria)
    this.valorLimite = validarValorLimite(valorLimite)
    this.periodo = validarPeriodoLimite(periodo)
    this.alertaPercentual = validarAlertaPercentual(alertaPercentual)
    Object.freeze(this)
  }

  static criar({
    usuarioId,
    categoria = null,
    valorLimite,
    periodo = 'mensal',
    alertaPercentual = ALERTA_PERCENTUAL_PADRAO,
  }) {
    return new LimiteGasto({
      usuarioId,
      categoria,
      valorLimite,
      periodo,
      alertaPercentual,
    })
  }

  comId(id) {
    return new LimiteGasto({ ...this, id })
  }

  get valorLimiteEmCentavos() {
    return Math.round(this.valorLimite * CENTAVOS_POR_REAL)
  }

  get ehGlobal() {
    return this.categoria === null
  }

  avaliarConsumo(totalGastoEmCentavos) {
    const gastoEmCentavos = Math.max(0, Math.round(totalGastoEmCentavos || 0))
    const limiteEmCentavos = this.valorLimiteEmCentavos
    const percentualConsumido = Number(
      ((gastoEmCentavos / limiteEmCentavos) * 100).toFixed(1)
    )
    const restanteEmCentavos = limiteEmCentavos - gastoEmCentavos

    let status = 'ok'
    if (gastoEmCentavos >= limiteEmCentavos) {
      status = 'excedido'
    } else if (percentualConsumido >= this.alertaPercentual) {
      status = 'alerta'
    }

    return {
      id: this.id,
      categoria: this.categoria,
      periodo: this.periodo,
      valorLimite: this.valorLimite,
      alertaPercentual: this.alertaPercentual,
      gastoAtual: gastoEmCentavos / CENTAVOS_POR_REAL,
      restante: restanteEmCentavos / CENTAVOS_POR_REAL,
      percentualConsumido,
      status,
    }
  }
}

module.exports = {
  LimiteGasto,
  ALERTA_PERCENTUAL_PADRAO,
  PERIODOS_LIMITE_VALIDOS,
}
