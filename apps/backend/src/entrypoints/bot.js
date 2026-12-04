const { criarDependenciasCompartilhadas } = require('./container')
const { ConfirmarVinculacaoWhatsappUseCase } = require('../application/use-cases/ConfirmarVinculacaoWhatsappUseCase')
const { WhatsappMessagePresenter } = require('../infra/whatsapp/messagePresenter')
const { CommandRouter } = require('../infra/whatsapp/commandRouter')
const { iniciarWhatsappBot } = require('../infra/whatsapp/whatsappClient')

function iniciarAplicacao() {
  const { repositories, sharedUseCases } = criarDependenciasCompartilhadas()

  const confirmarVinculacaoUseCase = new ConfirmarVinculacaoWhatsappUseCase(
    repositories.vinculacaoRepository,
    repositories.usuarioRepository,
    repositories.gastoRepository
  )

  const commandRouter = new CommandRouter({
    registrarGastoUseCase: sharedUseCases.registrarGastoUseCase,
    obterResumoUseCase: sharedUseCases.obterResumoUseCase,
    confirmarVinculacaoUseCase,
    cadastrarCartaoCreditoUseCase: sharedUseCases.cadastrarCartaoCreditoUseCase,
    listarCartoesComFaturasUseCase: sharedUseCases.listarCartoesComFaturasUseCase,
    registrarCompraCartaoUseCase: sharedUseCases.registrarCompraCartaoUseCase,
    presenter: new WhatsappMessagePresenter(),
  })

  iniciarWhatsappBot({
    onMessage: (mensagem) => commandRouter.handle(mensagem),
  })
}

try {
  iniciarAplicacao()
} catch (erro) {
  console.error(`❌ Falha ao iniciar o bot: ${erro.message}`)
  process.exit(1)
}
