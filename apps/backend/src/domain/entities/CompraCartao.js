const { CompraCartaoInvalidaError } = require('../errors/CompraCartaoInvalidaError')
const { CategoriaInvalidaError } = require('../errors/CategoriaInvalidaError')
const { ValorInvalidoError } = require('../errors/ValorInvalidoError')
const { VALOR_MAXIMO_PERMITIDO, TAMANHO_MAXIMO_CATEGORIA } = require('./Gasto')
const { formatarCompetencia } = require('./CartaoCredito')

const CENTAVOS_POR_REAL = 100
const TAMANHO_MAXIMO_DESCRICAO = 120
const MAXIMO_PARCELAS = 60
const REGEX_COMPETENCIA = /^(\d{4})-(0[1-9]|1[0-2])$/

function validarDescricao(descricao) {
  if (typeof descricao !== 'string') {
    throw new CompraCartaoInvalidaError('Informe uma descrição válida para a compra.')
  }

  const normalizada = descricao.trim().replace(/\s+/g, ' ')
  if (!normalizada) {
    throw new CompraCartaoInvalidaError('A descrição da compra não pode ficar vazia.')
  }

  if (normalizada.length > TAMANHO_MAXIMO_DESCRICAO) {
    throw new CompraCartaoInvalidaError(
      `A descrição deve ter no máximo ${TAMANHO_MAXIMO_DESCRICAO} caracteres.`
    )
  }

  return normalizada
}

function validarCategoria(categoria) {
  if (typeof categoria !== 'string') {
    throw new CategoriaInvalidaError()
  }

  const normalizada = categoria.trim().replace(/\s+/g, ' ').toLowerCase()
  if (!normalizada) {
    throw new CategoriaInvalidaError('A categoria da compra não pode ficar vazia.')
  }

  if (normalizada.length > TAMANHO_MAXIMO_CATEGORIA) {
    throw new CategoriaInvalidaError(
      `A categoria deve ter no máximo ${TAMANHO_MAXIMO_CATEGORIA} caracteres.`
    )
  }

  return normalizada
}

function validarValorTotal(valor) {
  if (typeof valor !== 'number' || !Number.isFinite(valor) || valor <= 0) {
    throw new ValorInvalidoError('O valor total da compra deve ser maior que zero.')
  }

  const arredondado = Math.round(valor * CENTAVOS_POR_REAL) / CENTAVOS_POR_REAL
  if (arredondado <= 0) {
    throw new ValorInvalidoError('O valor total da compra deve ser maior que zero.')
  }
  if (arredondado > VALOR_MAXIMO_PERMITIDO) {
    throw new ValorInvalidoError('O valor total informado é grande demais.')
  }

  return arredondado
}

function validarTotalParcelas(totalParcelas) {
  const numero = totalParcelas === undefined || totalParcelas === null ? 1 : Number(totalParcelas)
  if (!Number.isInteger(numero) || numero < 1 || numero > MAXIMO_PARCELAS) {
    throw new CompraCartaoInvalidaError(
      `O número de parcelas deve ser um inteiro entre 1 e ${MAXIMO_PARCELAS}.`
    )
  }
  return numero
}

function validarCompetencia(competencia) {
  if (typeof competencia !== 'string' || !REGEX_COMPETENCIA.test(competencia)) {
    throw new CompraCartaoInvalidaError(
      'A competência da primeira fatura deve estar no formato AAAA-MM.'
    )
  }
  return competencia
}

function validarDataCompra(data) {
  const instancia = data instanceof Date ? new Date(data.getTime()) : new Date(data)
  if (Number.isNaN(instancia.getTime())) {
    throw new CompraCartaoInvalidaError('Data da compra inválida.')
  }
  return instancia
}

function adicionarMesesCompetencia(competencia, quantidadeMeses) {
  const match = competencia.match(REGEX_COMPETENCIA)
  if (!match) {
    throw new CompraCartaoInvalidaError('Competência inválida.')
  }
  const ano = Number(match[1])
  const mes = Number(match[2])
  return formatarCompetencia(ano, mes + quantidadeMeses)
}

class CompraCartao {
  constructor({
    id = null,
    usuarioId,
    cartaoId,
    descricao,
    categoria,
    valorTotal,
    totalParcelas = 1,
    dataCompra = new Date(),
    competenciaPrimeiraFatura,
  }) {
    if (!usuarioId) throw new Error('CompraCartao requer um usuarioId.')
    if (!cartaoId) throw new Error('CompraCartao requer um cartaoId.')

    this.id = id
    this.usuarioId = usuarioId
    this.cartaoId = cartaoId
    this.descricao = validarDescricao(descricao)
    this.categoria = validarCategoria(categoria)
    this.valorTotal = validarValorTotal(valorTotal)
    this.totalParcelas = validarTotalParcelas(totalParcelas)
    this.dataCompra = validarDataCompra(dataCompra)
    this.competenciaPrimeiraFatura = validarCompetencia(competenciaPrimeiraFatura)
    Object.freeze(this)
  }

  static criar({
    usuarioId,
    cartaoId,
    descricao,
    categoria,
    valorTotal,
    totalParcelas = 1,
    dataCompra = new Date(),
    competenciaPrimeiraFatura,
  }) {
    return new CompraCartao({
      usuarioId,
      cartaoId,
      descricao,
      categoria,
      valorTotal,
      totalParcelas,
      dataCompra,
      competenciaPrimeiraFatura,
    })
  }

  comId(id) {
    return new CompraCartao({ ...this, id })
  }

  get valorTotalEmCentavos() {
    return Math.round(this.valorTotal * CENTAVOS_POR_REAL)
  }

  gerarParcelas() {
    const totalEmCentavos = this.valorTotalEmCentavos
    const valorBaseEmCentavos = Math.floor(totalEmCentavos / this.totalParcelas)
    const centavosRestantes = totalEmCentavos - valorBaseEmCentavos * this.totalParcelas

    const parcelas = []
    for (let indice = 0; indice < this.totalParcelas; indice += 1) {
      const valorEmCentavos =
        indice === 0 ? valorBaseEmCentavos + centavosRestantes : valorBaseEmCentavos

      parcelas.push({
        compraId: this.id,
        cartaoId: this.cartaoId,
        descricao: this.descricao,
        categoria: this.categoria,
        numeroParcela: indice + 1,
        totalParcelas: this.totalParcelas,
        valorEmCentavos,
        valor: valorEmCentavos / CENTAVOS_POR_REAL,
        competencia: adicionarMesesCompetencia(this.competenciaPrimeiraFatura, indice),
        dataCompra: this.dataCompra.toISOString(),
      })
    }

    return parcelas
  }
}

module.exports = {
  CompraCartao,
  MAXIMO_PARCELAS,
  TAMANHO_MAXIMO_DESCRICAO,
  adicionarMesesCompetencia,
}
