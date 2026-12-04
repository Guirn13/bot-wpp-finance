function formatarEmReais(valor) {
  return `R$${valor.toFixed(2)}`
}

const SEPARADOR = '────────────────────'

const ICONES_POR_CATEGORIA = {
  moradia: '🏠',
  alimentação: '🍽️',
  transporte: '🚗',
  saúde: '💊',
  lazer: '🎉',
  educação: '📚',
  vestuário: '👕',
  'cuidados pessoais': '💇',
  pets: '🐾',
  'contas e serviços': '📄',
}

function obterIconeDaCategoria(categoria) {
  return ICONES_POR_CATEGORIA[categoria] || '🏷️'
}

const ROTULOS_POR_PERIODO = {
  dia: {
    titulo: 'de hoje',
    mensagemSemGastos: 'Nenhum gasto registrado hoje.',
  },
  semana: {
    titulo: 'nesta semana',
    mensagemSemGastos: 'Nenhum gasto nesta semana.',
  },
  mes: {
    titulo: 'deste mês',
    mensagemSemGastos: 'Nenhum gasto neste mês.',
  },
}

function formatarCompetenciaLegivel(competencia) {
  const [ano, mes] = String(competencia).split('-')
  const meses = [
    'Jan',
    'Fev',
    'Mar',
    'Abr',
    'Mai',
    'Jun',
    'Jul',
    'Ago',
    'Set',
    'Out',
    'Nov',
    'Dez',
  ]
  const indice = Number(mes) - 1
  return `${meses[indice] || mes}/${ano}`
}

function iconeStatusFatura(status) {
  if (status === 'excedido') return '🚨'
  if (status === 'alerta') return '⚠️'
  return '🟢'
}

class WhatsappMessagePresenter {
  gastoRegistrado({ categoria, valor, alertasLimite = [] }) {
    const icone = obterIconeDaCategoria(categoria)
    let mensagem =
      `✅ *Gasto registrado!*\n` +
      `${icone} *Categoria:* ${categoria}\n` +
      `💵 *Valor:* ${formatarEmReais(valor)}`

    if (alertasLimite.length > 0) {
      const linhasAlerta = alertasLimite.map((alerta) => {
        const escopo = alerta.categoria ? `categoria *${alerta.categoria}*` : '*mês (global)*'
        if (alerta.status === 'excedido') {
          return (
            `🚨 *Limite excedido* (${escopo}): ` +
            `${formatarEmReais(alerta.gastoAtual)} / ${formatarEmReais(alerta.valorLimite)} ` +
            `(${alerta.percentualConsumido}%)`
          )
        }
        return (
          `⚠️ *Atenção ao limite* (${escopo}): ` +
          `${formatarEmReais(alerta.gastoAtual)} / ${formatarEmReais(alerta.valorLimite)} ` +
          `(${alerta.percentualConsumido}%)`
        )
      })
      mensagem += `\n\n${linhasAlerta.join('\n')}`
    }

    return mensagem
  }

  whatsappVinculado({ nome }) {
    return (
      `🔗 *WhatsApp vinculado com sucesso!*\n` +
      `👤 *Conta:* ${nome}\n` +
      `Seus gastos e limites agora estão sincronizados com a plataforma web.`
    )
  }

  cartaoCadastrado({ nome, limiteFatura, diaFechamento, diaVencimento }) {
    return (
      `💳 *Cartão cadastrado!*\n` +
      `🏦 *Cartão:* ${nome}\n` +
      `🎯 *Limite da fatura:* ${formatarEmReais(limiteFatura)}\n` +
      `📅 *Fechamento:* dia ${diaFechamento} • *Vencimento:* dia ${diaVencimento}`
    )
  }

  compraCartaoRegistrada({
    cartaoNome,
    descricao,
    categoria,
    valorTotal,
    totalParcelas,
    valorParcela,
    competenciaPrimeiraFatura,
    competenciaUltimaFatura,
    alertasFatura = [],
  }) {
    const icone = obterIconeDaCategoria(categoria)
    const infoParcelas =
      totalParcelas > 1
        ? `${totalParcelas}x de ${formatarEmReais(valorParcela)} (${formatarCompetenciaLegivel(
            competenciaPrimeiraFatura
          )} → ${formatarCompetenciaLegivel(competenciaUltimaFatura)})`
        : `À vista (${formatarCompetenciaLegivel(competenciaPrimeiraFatura)})`

    let mensagem =
      `💳 *Compra registrada no cartão!*\n` +
      `🏦 *Cartão:* ${cartaoNome}\n` +
      `📝 *Descrição:* ${descricao}\n` +
      `${icone} *Categoria:* ${categoria}\n` +
      `💵 *Total:* ${formatarEmReais(valorTotal)}\n` +
      `📆 *Parcelas:* ${infoParcelas}`

    if (alertasFatura.length > 0) {
      const linhasAlerta = alertasFatura.slice(0, 3).map((alerta) => {
        const prefixo =
          alerta.status === 'excedido' ? '🚨 *Fatura excedida*' : '⚠️ *Atenção na fatura*'
        return (
          `${prefixo} (${formatarCompetenciaLegivel(alerta.competencia)}): ` +
          `${formatarEmReais(alerta.total)} / ${formatarEmReais(alerta.limiteFatura)} ` +
          `(${alerta.percentualConsumido}%)`
        )
      })
      mensagem += `\n\n${linhasAlerta.join('\n')}`
    }

    return mensagem
  }

  faturasCartoes({ usuarioCadastrado, cartoes = [] }) {
    if (!usuarioCadastrado || cartoes.length === 0) {
      return (
        '💳 *Nenhum cartão cadastrado ainda.*\n' +
        '💡 Cadastre com `!cartao nubank 3000 25 5` (nome, limite, fechamento, vencimento) ou pela plataforma web.'
      )
    }

    const blocos = cartoes.map((cartao) => {
      const linhasFaturas = cartao.faturas
        .filter((fatura, idx) => idx < 4 || fatura.total > 0)
        .slice(0, 6)
        .map((fatura) => {
          const icone = iconeStatusFatura(fatura.status)
          return (
            `${icone} *${formatarCompetenciaLegivel(fatura.competencia)}:* ` +
            `${formatarEmReais(fatura.total)} / ${formatarEmReais(fatura.limiteFatura)} ` +
            `(${fatura.percentualConsumido}%)`
          )
        })

      return (
        `💳 *${cartao.nome}* (fecha dia ${cartao.diaFechamento} • vence dia ${cartao.diaVencimento})\n` +
        `${linhasFaturas.join('\n')}\n` +
        `📌 *Total comprometido:* ${formatarEmReais(cartao.totalComprometidoFuturo)}`
      )
    })

    return (
      `📆 *Projeção de Faturas Futuras*\n` +
      `${SEPARADOR}\n` +
      `${blocos.join(`\n${SEPARADOR}\n`)}`
    )
  }

  resumo(resumoDeGastos) {
    const rotuloDoPeriodo = ROTULOS_POR_PERIODO[resumoDeGastos.tipoPeriodo]

    if (!resumoDeGastos.usuarioCadastrado) {
      return (
        '📭 *Nenhum gasto registrado ainda.*\n' +
        '💡 Envie algo como `gastei 50 no mercado` para começar!'
      )
    }
    if (resumoDeGastos.quantidade === 0) {
      return `📭 *${rotuloDoPeriodo.mensagemSemGastos}*`
    }

    const linhasDeGastos =
      resumoDeGastos.tipoPeriodo === 'dia'
        ? resumoDeGastos.itens.map(
            ({ categoria, valor }) =>
              `${obterIconeDaCategoria(categoria)} *${categoria}:* ${formatarEmReais(valor)}`
          )
        : Object.entries(resumoDeGastos.porCategoria).map(
            ([categoria, valor]) =>
              `${obterIconeDaCategoria(categoria)} *${categoria}:* ${formatarEmReais(valor)}`
          )

    return (
      `📊 *Resumo dos gastos ${rotuloDoPeriodo.titulo}*\n` +
      `${SEPARADOR}\n` +
      `${linhasDeGastos.join('\n')}\n` +
      `${SEPARADOR}\n` +
      `🧾 *Lançamentos:* ${resumoDeGastos.quantidade}\n` +
      `💰 *Total:* *${formatarEmReais(resumoDeGastos.total)}*`
    )
  }

  formatoInvalido() {
    return (
      '⚠️ *Não consegui entender esse gasto.*\n\n' +
      'Informe o *valor* e *onde gastou*. Exemplos:\n' +
      '• `gastei 200 em casa`\n' +
      '• `paguei 50 no mercado`\n' +
      '• `uber 35`\n\n' +
      '💡 Digite *!menu* para ver todas as opções.'
    )
  }

  erroDeValidacao(mensagem) {
    return `⚠️ ${mensagem}`
  }

  servicoIndisponivel() {
    return '🔌 Não consegui acessar o banco de dados agora. Tente novamente em alguns instantes.'
  }

  erroInesperado() {
    return '❌ Ocorreu um erro inesperado. Tente novamente mais tarde.'
  }

  ajuda() {
    return (
      `🤖 *Menu do Assistente Financeiro*\n` +
      `${SEPARADOR}\n\n` +
      `✍️ *COMO REGISTRAR UM GASTO*\n` +
      `Escreva naturalmente quanto e onde gastou:\n` +
      `• \`gastei 200 em casa\` → 🏠 *moradia*\n` +
      `• \`paguei 50,50 no mercado\` → 🍽️ *alimentação*\n` +
      `• \`uber 35\` → 🚗 *transporte*\n` +
      `• \`comprei remédio por 42,90\` → 💊 *saúde*\n\n` +
      `📊 *RELATÓRIOS E RESUMOS*\n` +
      `• *!dia* — Gastos detalhados de hoje\n` +
      `• *!semana* — Resumo da semana por categoria\n` +
      `• *!mes* — Resumo do mês por categoria\n\n` +
      `💳 *CARTÕES E PARCELAS*\n` +
      `• *!cartao <nome> <limite> <fechamento> <vencimento>* — Cadastra cartão\n` +
      `• *!parcelado <item> <valor> <N>x [no <cartão>]* — Lança compra parcelada\n` +
      `• *!fatura [cartão]* — Consulta faturas atuais e futuras\n\n` +
      `🏷️ *CATEGORIAS AUTOMÁTICAS*\n` +
      `🏠 Moradia • 🍽️ Alimentação • 🚗 Transporte\n` +
      `💊 Saúde • 🎉 Lazer • 📚 Educação\n` +
      `👕 Vestuário • 💇 Cuidados • 🐾 Pets • 📄 Contas\n\n` +
      `⚙️ *AJUDA & WEB*\n` +
      `• *!vincular <código>* — Conecta este WhatsApp à sua conta web\n` +
      `• *!menu* ou *!ajuda* — Exibe este menu`
    )
  }
}

module.exports = { WhatsappMessagePresenter, obterIconeDaCategoria }
