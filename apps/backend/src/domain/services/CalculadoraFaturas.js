const { adicionarMesesCompetencia } = require('../entities/CompraCartao')
const { extrairPartesDataNoFuso, formatarCompetencia } = require('../entities/CartaoCredito')

const CENTAVOS_POR_REAL = 100
const QUANTIDADE_MESES_PADRAO = 6
const QUANTIDADE_MESES_MAXIMA = 24

function normalizarQuantidadeMeses(quantidadeMeses) {
  const numero = Number(quantidadeMeses || QUANTIDADE_MESES_PADRAO)
  if (!Number.isInteger(numero) || numero < 1) {
    return QUANTIDADE_MESES_PADRAO
  }
  return Math.min(numero, QUANTIDADE_MESES_MAXIMA)
}

function gerarSequenciaCompetencias(competenciaInicial, quantidadeMeses) {
  const competencias = []
  for (let i = 0; i < quantidadeMeses; i += 1) {
    competencias.push(adicionarMesesCompetencia(competenciaInicial, i))
  }
  return competencias
}

function projetarFaturasCartao({
  cartao,
  compras,
  agora = new Date(),
  fuso = 'America/Sao_Paulo',
  quantidadeMeses = QUANTIDADE_MESES_PADRAO,
}) {
  const horizonte = normalizarQuantidadeMeses(quantidadeMeses)
  const competenciaAtual = cartao.calcularCompetenciaFatura(agora, fuso)
  const competencias = gerarSequenciaCompetencias(competenciaAtual, horizonte)

  const parcelasPorCompetencia = new Map(competencias.map((c) => [c, []]))
  let totalComprometidoFuturoEmCentavos = 0

  for (const compra of compras) {
    if (compra.cartaoId !== cartao.id) continue
    for (const parcela of compra.gerarParcelas()) {
      if (parcela.competencia >= competenciaAtual) {
        totalComprometidoFuturoEmCentavos += parcela.valorEmCentavos
      }
      if (parcelasPorCompetencia.has(parcela.competencia)) {
        parcelasPorCompetencia.get(parcela.competencia).push(parcela)
      }
    }
  }

  const faturas = competencias.map((competencia) => {
    const parcelas = parcelasPorCompetencia.get(competencia) || []
    const totalEmCentavos = parcelas.reduce((acc, p) => acc + p.valorEmCentavos, 0)
    const avaliacao = cartao.avaliarFatura(totalEmCentavos)

    return {
      competencia,
      ...avaliacao,
      quantidadeParcelas: parcelas.length,
      parcelas: parcelas.map(({ valorEmCentavos: _ignored, ...rest }) => rest),
    }
  })

  return {
    id: cartao.id,
    nome: cartao.nome,
    limiteFatura: cartao.limiteFatura,
    diaFechamento: cartao.diaFechamento,
    diaVencimento: cartao.diaVencimento,
    alertaPercentual: cartao.alertaPercentual,
    competenciaAtual,
    faturaAtual: faturas[0],
    totalComprometidoFuturo: totalComprometidoFuturoEmCentavos / CENTAVOS_POR_REAL,
    faturas,
  }
}

function projetarFaturasConsolidadas({
  cartoes,
  compras,
  agora = new Date(),
  fuso = 'America/Sao_Paulo',
  quantidadeMeses = QUANTIDADE_MESES_PADRAO,
}) {
  const horizonte = normalizarQuantidadeMeses(quantidadeMeses)
  const cartoesProjetados = cartoes.map((cartao) =>
    projetarFaturasCartao({
      cartao,
      compras,
      agora,
      fuso,
      quantidadeMeses: horizonte,
    })
  )

  const { ano, mes } = extrairPartesDataNoFuso(agora, fuso)
  const competenciaBase =
    cartoesProjetados.length > 0
      ? cartoesProjetados
          .map((c) => c.competenciaAtual)
          .sort()[0]
      : formatarCompetencia(ano, mes)

  const competenciasConsolidadas = gerarSequenciaCompetencias(competenciaBase, horizonte)
  const limiteTotalEmCentavos = cartoes.reduce(
    (acc, c) => acc + c.limiteFaturaEmCentavos,
    0
  )

  const consolidadoMensal = competenciasConsolidadas.map((competencia) => {
    let totalEmCentavos = 0
    let quantidadeParcelas = 0
    const porCartao = []

    for (const cartaoProj of cartoesProjetados) {
      const fatura = cartaoProj.faturas.find((f) => f.competencia === competencia)
      if (!fatura) continue
      const centavosFatura = Math.round(fatura.total * CENTAVOS_POR_REAL)
      totalEmCentavos += centavosFatura
      quantidadeParcelas += fatura.quantidadeParcelas
      porCartao.push({
        cartaoId: cartaoProj.id,
        nome: cartaoProj.nome,
        total: fatura.total,
        limiteFatura: cartaoProj.limiteFatura,
        status: fatura.status,
      })
    }

    const percentualConsumido =
      limiteTotalEmCentavos > 0
        ? Number(((totalEmCentavos / limiteTotalEmCentavos) * 100).toFixed(1))
        : 0

    return {
      competencia,
      total: totalEmCentavos / CENTAVOS_POR_REAL,
      limiteTotal: limiteTotalEmCentavos / CENTAVOS_POR_REAL,
      restante: (limiteTotalEmCentavos - totalEmCentavos) / CENTAVOS_POR_REAL,
      percentualConsumido,
      quantidadeParcelas,
      porCartao,
    }
  })

  return {
    cartoes: cartoesProjetados,
    consolidadoMensal,
    comprasAtivas: compras.map((c) => ({
      id: c.id,
      cartaoId: c.cartaoId,
      descricao: c.descricao,
      categoria: c.categoria,
      valorTotal: c.valorTotal,
      totalParcelas: c.totalParcelas,
      dataCompra: c.dataCompra.toISOString(),
      competenciaPrimeiraFatura: c.competenciaPrimeiraFatura,
    })),
  }
}

function calcularConsumoCartoesNoMesEmCentavos({
  cartoes = [],
  compras = [],
  agora = new Date(),
  fuso = 'America/Sao_Paulo',
}) {
  const { ano, mes } = extrairPartesDataNoFuso(agora, fuso)
  const competenciaMesAtual = formatarCompetencia(ano, mes)
  const competenciasPorCartao = new Map(
    cartoes.map((cartao) => [
      cartao.id,
      cartao.calcularCompetenciaFatura(agora, fuso),
    ])
  )

  let totalGlobalEmCentavos = 0
  const totalPorCategoriaEmCentavos = new Map()

  for (const compra of compras) {
    const competenciaAlvo =
      competenciasPorCartao.get(compra.cartaoId) || competenciaMesAtual

    for (const parcela of compra.gerarParcelas()) {
      if (parcela.competencia !== competenciaAlvo) continue
      totalGlobalEmCentavos += parcela.valorEmCentavos
      const acumulado = totalPorCategoriaEmCentavos.get(parcela.categoria) || 0
      totalPorCategoriaEmCentavos.set(
        parcela.categoria,
        acumulado + parcela.valorEmCentavos
      )
    }
  }

  return {
    totalGlobalEmCentavos,
    totalPorCategoriaEmCentavos,
  }
}

module.exports = {
  projetarFaturasCartao,
  projetarFaturasConsolidadas,
  gerarSequenciaCompetencias,
  calcularConsumoCartoesNoMesEmCentavos,
  QUANTIDADE_MESES_PADRAO,
  QUANTIDADE_MESES_MAXIMA,
}
