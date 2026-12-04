const formatadorMoeda = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
})

const formatadorDataHora = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

export function formatarMoeda(valor: number): string {
  return formatadorMoeda.format(valor || 0)
}

export function formatarDataHora(iso: string): string {
  const data = new Date(iso)
  if (Number.isNaN(data.getTime())) return '-'
  return formatadorDataHora.format(data)
}

export function capitalizar(texto: string): string {
  if (!texto) return ''
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

const MESES_CURTOS = [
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

export function formatarCompetencia(competencia: string): string {
  const [ano, mes] = String(competencia || '').split('-')
  const indice = Number(mes) - 1
  if (indice < 0 || indice > 11 || !ano) return competencia
  return `${MESES_CURTOS[indice]}/${ano}`
}
