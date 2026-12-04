const { carregarEnv } = require('../config/env')
const { criarSupabaseClient } = require('../infra/database/supabaseClient')
const { SupabaseGastoRepository } = require('../infra/database/SupabaseGastoRepository')
const { SupabaseUsuarioRepository } = require('../infra/database/SupabaseUsuarioRepository')
const { SupabaseLimiteGastoRepository } = require('../infra/database/SupabaseLimiteGastoRepository')
const { SupabaseVinculacaoRepository } = require('../infra/database/SupabaseVinculacaoRepository')
const { SupabaseCartaoCreditoRepository } = require('../infra/database/SupabaseCartaoCreditoRepository')
const { SupabaseCompraCartaoRepository } = require('../infra/database/SupabaseCompraCartaoRepository')
const { RegistrarGastoUseCase } = require('../application/use-cases/RegistrarGastoUseCase')
const { ObterResumoGastosUseCase } = require('../application/use-cases/ObterResumoGastosUseCase')
const { CadastrarCartaoCreditoUseCase } = require('../application/use-cases/CadastrarCartaoCreditoUseCase')
const { ListarCartoesComFaturasUseCase } = require('../application/use-cases/ListarCartoesComFaturasUseCase')
const { RegistrarCompraCartaoUseCase } = require('../application/use-cases/RegistrarCompraCartaoUseCase')

function criarDependenciasCompartilhadas() {
  const configuracao = carregarEnv()

  const supabaseClient = criarSupabaseClient({
    url: configuracao.SUPABASE_URL,
    key: configuracao.SUPABASE_KEY,
  })

  const repositories = {
    gastoRepository: new SupabaseGastoRepository(supabaseClient),
    usuarioRepository: new SupabaseUsuarioRepository(supabaseClient),
    limiteGastoRepository: new SupabaseLimiteGastoRepository(supabaseClient),
    vinculacaoRepository: new SupabaseVinculacaoRepository(supabaseClient),
    cartaoCreditoRepository: new SupabaseCartaoCreditoRepository(supabaseClient),
    compraCartaoRepository: new SupabaseCompraCartaoRepository(supabaseClient),
  }

  const sharedUseCases = {
    registrarGastoUseCase: new RegistrarGastoUseCase(
      repositories.gastoRepository,
      repositories.usuarioRepository,
      {
        limiteGastoRepository: repositories.limiteGastoRepository,
        compraCartaoRepository: repositories.compraCartaoRepository,
        cartaoCreditoRepository: repositories.cartaoCreditoRepository,
        fuso: configuracao.TIMEZONE,
      }
    ),
    obterResumoUseCase: new ObterResumoGastosUseCase(
      repositories.gastoRepository,
      repositories.usuarioRepository,
      { fuso: configuracao.TIMEZONE }
    ),
    cadastrarCartaoCreditoUseCase: new CadastrarCartaoCreditoUseCase(
      repositories.cartaoCreditoRepository,
      repositories.usuarioRepository
    ),
    listarCartoesComFaturasUseCase: new ListarCartoesComFaturasUseCase(
      repositories.cartaoCreditoRepository,
      repositories.compraCartaoRepository,
      repositories.usuarioRepository,
      { fuso: configuracao.TIMEZONE }
    ),
    registrarCompraCartaoUseCase: new RegistrarCompraCartaoUseCase(
      repositories.cartaoCreditoRepository,
      repositories.compraCartaoRepository,
      repositories.usuarioRepository,
      {
        limiteGastoRepository: repositories.limiteGastoRepository,
        gastoRepository: repositories.gastoRepository,
        fuso: configuracao.TIMEZONE,
      }
    ),
  }

  return { configuracao, repositories, sharedUseCases }
}

module.exports = { criarDependenciasCompartilhadas }
