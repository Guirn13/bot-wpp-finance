const { criarDependenciasCompartilhadas } = require('./container')
const { FirebaseAuthTokenVerifier } = require('../infra/auth/FirebaseAuthTokenVerifier')
const { AutenticarUsuarioWebUseCase } = require('../application/use-cases/AutenticarUsuarioWebUseCase')
const { ListarGastosUseCase } = require('../application/use-cases/ListarGastosUseCase')
const { EditarGastoUseCase } = require('../application/use-cases/EditarGastoUseCase')
const { ExcluirGastoUseCase } = require('../application/use-cases/ExcluirGastoUseCase')
const { DefinirLimiteGastoUseCase } = require('../application/use-cases/DefinirLimiteGastoUseCase')
const { ListarLimitesComConsumoUseCase } = require('../application/use-cases/ListarLimitesComConsumoUseCase')
const { RemoverLimiteGastoUseCase } = require('../application/use-cases/RemoverLimiteGastoUseCase')
const { GerarCodigoVinculacaoUseCase } = require('../application/use-cases/GerarCodigoVinculacaoUseCase')
const { AtualizarCartaoCreditoUseCase } = require('../application/use-cases/AtualizarCartaoCreditoUseCase')
const { RemoverCartaoCreditoUseCase } = require('../application/use-cases/RemoverCartaoCreditoUseCase')
const { ExcluirCompraCartaoUseCase } = require('../application/use-cases/ExcluirCompraCartaoUseCase')
const { criarHttpApp } = require('../infra/http/createHttpApp')

function iniciarServidorApi() {
  const { configuracao, repositories, sharedUseCases } = criarDependenciasCompartilhadas()

  const authTokenVerifier = FirebaseAuthTokenVerifier.criar({
    projectId: configuracao.FIREBASE_PROJECT_ID,
    clientEmail: configuracao.FIREBASE_CLIENT_EMAIL,
    privateKey: configuracao.FIREBASE_PRIVATE_KEY,
  })

  const app = criarHttpApp({
    autenticarUsuarioWebUseCase: new AutenticarUsuarioWebUseCase(
      authTokenVerifier,
      repositories.usuarioRepository
    ),
    registrarGastoUseCase: sharedUseCases.registrarGastoUseCase,
    obterResumoUseCase: sharedUseCases.obterResumoUseCase,
    listarGastosUseCase: new ListarGastosUseCase(repositories.gastoRepository, {
      fuso: configuracao.TIMEZONE,
    }),
    editarGastoUseCase: new EditarGastoUseCase(repositories.gastoRepository),
    excluirGastoUseCase: new ExcluirGastoUseCase(repositories.gastoRepository),
    definirLimiteGastoUseCase: new DefinirLimiteGastoUseCase(repositories.limiteGastoRepository),
    listarLimitesComConsumoUseCase: new ListarLimitesComConsumoUseCase(
      repositories.limiteGastoRepository,
      repositories.gastoRepository,
      {
        compraCartaoRepository: repositories.compraCartaoRepository,
        cartaoCreditoRepository: repositories.cartaoCreditoRepository,
        fuso: configuracao.TIMEZONE,
      }
    ),
    removerLimiteGastoUseCase: new RemoverLimiteGastoUseCase(repositories.limiteGastoRepository),
    gerarCodigoVinculacaoUseCase: new GerarCodigoVinculacaoUseCase(
      repositories.vinculacaoRepository
    ),
    cadastrarCartaoCreditoUseCase: sharedUseCases.cadastrarCartaoCreditoUseCase,
    atualizarCartaoCreditoUseCase: new AtualizarCartaoCreditoUseCase(
      repositories.cartaoCreditoRepository
    ),
    removerCartaoCreditoUseCase: new RemoverCartaoCreditoUseCase(
      repositories.cartaoCreditoRepository
    ),
    listarCartoesComFaturasUseCase: sharedUseCases.listarCartoesComFaturasUseCase,
    registrarCompraCartaoUseCase: sharedUseCases.registrarCompraCartaoUseCase,
    excluirCompraCartaoUseCase: new ExcluirCompraCartaoUseCase(
      repositories.compraCartaoRepository
    ),
    corsOrigin: configuracao.CORS_ORIGIN,
  })

  app.listen(configuracao.PORT, () => {
    console.log(`🚀 API Finance Web rodando em http://localhost:${configuracao.PORT}`)
  })
}

try {
  iniciarServidorApi()
} catch (erro) {
  console.error(`❌ Falha ao iniciar a API: ${erro.message}`)
  process.exit(1)
}
