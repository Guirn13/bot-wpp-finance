const { CartaoInvalidoError } = require('../errors/CartaoInvalidoError')
const { ValorInvalidoError } = require('../errors/ValorInvalidoError')
const { VALOR_MAXIMO_PERMITIDO } = require('./Gasto')
const { ALERTA_PERCENTUAL_PADRAO } = require('./LimiteGasto')

const CENTAVOS_POR_REAL = 100
const TAMANHO_MAXIMO_NOME_CARTAO = 50
const FUSO_PADRAO = 'America/Sao_Paulo'

function validarNomeCartao(nome) {
  if (typeof nome !== 'string') {
    throw new CartaoInvalidoError('Informe um nome válido para o cartão.')
  }

  const normalizado = nome.trim().replace(/\s+/g, ' ')
  if (!normalizado) {
    throw new CartaoInvalidoError('O nome do cartão não pode ficar vazio.')
  }

  if (normalizado.length > TAMANHO_MAXIMO_NOME_CARTAO) {
    throw new CartaoInvalidoError(
      `O nome do cartão deve ter no máximo ${TAMANHO_MAXIMO_NOME_CARTAO} caracteres.`
    )
  }

  return normalizado
}

function validarLimiteFatura(valor) {
  if (typeof valor !== 'number' || !Number.isFinite(valor) || valor <= 0) {
    throw new ValorInvalidoError('O limite da fatura deve ser maior que zero.')
  }

  const arredondado = Math.round(valor * CENTAVOS_POR_REAL) / CENTAVOS_POR_REAL
  if (arredondado <= 0) {
    throw new ValorInvalidoError('O limite da fatura deve ser maior que zero.')
  }
  if (arredondado > VALOR_MAXIMO_PERMITIDO) {
    throw new ValorInvalidoError('O limite da fatura informado é grande demais.')
  }

  return arredondado
}

function validarDiaDoMes(dia, rotulo) {
  const numero = Number(dia)
  if (!Number.isInteger(numero) || numero < 1 || numero > 31) {
    throw new CartaoInvalidoError(
      `O ${rotulo} deve ser um dia inteiro entre 1 e 31.`
    )
  }
  return numero
}

function validarAlertaPercentual(alertaPercentual) {
  const valor =
    alertaPercentual === undefined || alertaPercentual === null
      ? ALERTA_PERCENTUAL_PADRAO
      : Number(alertaPercentual)

  if (!Number.isInteger(valor) || valor < 1 || valor > 100) {
    throw new CartaoInvalidoError(
      'O percentual de alerta deve ser um número inteiro entre 1 e 100.'
    )
  }

  return valor
}

function extrairPartesDataNoFuso(data, fuso = FUSO_PADRAO) {
  const instancia = data instanceof Date ? data : new Date(data)
  if (Number.isNaN(instancia.getTime())) {
    throw new CartaoInvalidoError('Data inválida para cálculo de fatura.')
  }

  const formatador = new Intl.DateTimeFormat('en-CA', {
    timeZone: fuso,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
  const partes = formatador.formatToParts(instancia)
  const ano = Number(partes.find((p) => p.type === 'year').value)
  const mes = Number(partes.find((p) => p.type === 'month').value)
  const dia = Number(partes.find((p) => p.type === 'day').value)

  return { ano, mes, dia }
}

function formatarCompetencia(ano, mes) {
  const dataAjustada = new Date(Date.UTC(ano, mes - 1, 1))
  const anoFinal = dataAjustada.getUTCFullYear()
  const mesFinal = String(dataAjustada.getUTCMonth() + 1).padStart(2, '0')
  return `${anoFinal}-${mesFinal}`
}

class CartaoCredito {
  constructor({
    id = null,
    usuarioId,
    nome,
    limiteFatura,
    diaFechamento,
    diaVencimento,
    alertaPercentual = ALERTA_PERCENTUAL_PADRAO,
  }) {
    if (!usuarioId) throw new Error('CartaoCredito requer um usuarioId.')

    this.id = id
    this.usuarioId = usuarioId
    this.nome = validarNomeCartao(nome)
    this.limiteFatura = validarLimiteFatura(limiteFatura)
    this.diaFechamento = validarDiaDoMes(diaFechamento, 'dia de fechamento')
    this.diaVencimento = validarDiaDoMes(diaVencimento, 'dia de vencimento')
    this.alertaPercentual = validarAlertaPercentual(alertaPercentual)
    Object.freeze(this)
  }

  static criar({
    usuarioId,
    nome,
    limiteFatura,
    diaFechamento,
    diaVencimento,
    alertaPercentual = ALERTA_PERCENTUAL_PADRAO,
  }) {
    return new CartaoCredito({
      usuarioId,
      nome,
      limiteFatura,
      diaFechamento,
      diaVencimento,
      alertaPercentual,
    })
  }

  comId(id) {
    return new CartaoCredito({ ...this, id })
  }

  get limiteFaturaEmCentavos() {
    return Math.round(this.limiteFatura * CENTAVOS_POR_REAL)
  }

  calcularCompetenciaFatura(data, fuso = FUSO_PADRAO) {
    const { ano, mes, dia } = extrairPartesDataNoFuso(data, fuso)
    let mesesAdicionais = 0

    if (dia >= this.diaFechamento) {
      mesesAdicionais += 1
    }
    if (this.diaVencimento < this.diaFechamento) {
      mesesAdicionais += 1
    }

    return formatarCompetencia(ano, mes + mesesAdicionais)
  }

  avaliarFatura(totalFaturaEmCentavos) {
    const totalEmCentavos = Math.max(0, Math.round(totalFaturaEmCentavos || 0))
    const limiteEmCentavos = this.limiteFaturaEmCentavos
    const percentualConsumido = Number(
      ((totalEmCentavos / limiteEmCentavos) * 100).toFixed(1)
    )
    const restanteEmCentavos = limiteEmCentavos - totalEmCentavos

    let status = 'ok'
    if (totalEmCentavos >= limiteEmCentavos) {
      status = 'excedido'
    } else if (percentualConsumido >= this.alertaPercentual) {
      status = 'alerta'
    }

    return {
      limiteFatura: this.limiteFatura,
      total: totalEmCentavos / CENTAVOS_POR_REAL,
      restante: restanteEmCentavos / CENTAVOS_POR_REAL,
      percentualConsumido,
      status,
    }
  }
}

module.exports = {
  CartaoCredito,
  TAMANHO_MAXIMO_NOME_CARTAO,
  formatarCompetencia,
  extrairPartesDataNoFuso,
}
