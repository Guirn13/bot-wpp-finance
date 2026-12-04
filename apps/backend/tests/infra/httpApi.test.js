const { describe, it, before, after } = require('node:test')
const assert = require('node:assert/strict')
const { InMemoryGastoRepository } = require('../../src/infra/database/InMemoryGastoRepository')
const { InMemoryUsuarioRepository } = require('../../src/infra/database/InMemoryUsuarioRepository')
const { InMemoryLimiteGastoRepository } = require('../../src/infra/database/InMemoryLimiteGastoRepository')
const { InMemoryVinculacaoRepository } = require('../../src/infra/database/InMemoryVinculacaoRepository')
const { TokenInvalidoError } = require('../../src/infra/auth/FirebaseAuthTokenVerifier')
const { AutenticarUsuarioWebUseCase } = require('../../src/application/use-cases/AutenticarUsuarioWebUseCase')
const { RegistrarGastoUseCase } = require('../../src/application/use-cases/RegistrarGastoUseCase')
const { ObterResumoGastosUseCase } = require('../../src/application/use-cases/ObterResumoGastosUseCase')
const { ListarGastosUseCase } = require('../../src/application/use-cases/ListarGastosUseCase')
const { EditarGastoUseCase } = require('../../src/application/use-cases/EditarGastoUseCase')
const { ExcluirGastoUseCase } = require('../../src/application/use-cases/ExcluirGastoUseCase')
const { DefinirLimiteGastoUseCase } = require('../../src/application/use-cases/DefinirLimiteGastoUseCase')
const { ListarLimitesComConsumoUseCase } = require('../../src/application/use-cases/ListarLimitesComConsumoUseCase')
const { RemoverLimiteGastoUseCase } = require('../../src/application/use-cases/RemoverLimiteGastoUseCase')
const { GerarCodigoVinculacaoUseCase } = require('../../src/application/use-cases/GerarCodigoVinculacaoUseCase')
const { criarHttpApp } = require('../../src/infra/http/createHttpApp')

describe('API HTTP (Plataforma Web)', () => {
  let servidor
  let baseUrl

  before(async () => {
    const gastoRepo = new InMemoryGastoRepository()
    const usuarioRepo = new InMemoryUsuarioRepository()
    const limiteRepo = new InMemoryLimiteGastoRepository()
    const vinculacaoRepo = new InMemoryVinculacaoRepository()

    const fakeAuthVerifier = {
      async verificarToken(token) {
        if (token === 'token-alice') {
          return { firebaseUid: 'uid-alice', email: 'alice@test.com', nome: 'Alice' }
        }
        if (token === 'token-bob') {
          return { firebaseUid: 'uid-bob', email: 'bob@test.com', nome: 'Bob' }
        }
        throw new TokenInvalidoError()
      },
    }

    const app = criarHttpApp({
      autenticarUsuarioWebUseCase: new AutenticarUsuarioWebUseCase(
        fakeAuthVerifier,
        usuarioRepo
      ),
      registrarGastoUseCase: new RegistrarGastoUseCase(gastoRepo, usuarioRepo, {
        limiteGastoRepository: limiteRepo,
      }),
      obterResumoUseCase: new ObterResumoGastosUseCase(gastoRepo, usuarioRepo),
      listarGastosUseCase: new ListarGastosUseCase(gastoRepo),
      editarGastoUseCase: new EditarGastoUseCase(gastoRepo),
      excluirGastoUseCase: new ExcluirGastoUseCase(gastoRepo),
      definirLimiteGastoUseCase: new DefinirLimiteGastoUseCase(limiteRepo),
      listarLimitesComConsumoUseCase: new ListarLimitesComConsumoUseCase(
        limiteRepo,
        gastoRepo
      ),
      removerLimiteGastoUseCase: new RemoverLimiteGastoUseCase(limiteRepo),
      gerarCodigoVinculacaoUseCase: new GerarCodigoVinculacaoUseCase(vinculacaoRepo),
      logger: { error: () => {} },
    })

    await new Promise((resolve) => {
      servidor = app.listen(0, () => {
        const { port } = servidor.address()
        baseUrl = `http://127.0.0.1:${port}`
        resolve()
      })
    })
  })

  after(async () => {
    await new Promise((resolve) => servidor.close(resolve))
  })

  it('retorna 401 sem token e 200 em /api/me com token válido', async () => {
    const semToken = await fetch(`${baseUrl}/api/me`)
    assert.equal(semToken.status, 401)

    const comToken = await fetch(`${baseUrl}/api/me`, {
      headers: { Authorization: 'Bearer token-alice' },
    })
    assert.equal(comToken.status, 200)
    const perfil = await comToken.json()
    assert.equal(perfil.email, 'alice@test.com')
    assert.equal(perfil.whatsappVinculado, false)
  })

  it('permite CRUD de gastos, limites e impede acesso cruzado entre usuários', async () => {
    const headersAlice = {
      'Content-Type': 'application/json',
      Authorization: 'Bearer token-alice',
    }
    const headersBob = {
      'Content-Type': 'application/json',
      Authorization: 'Bearer token-bob',
    }

    const resLimite = await fetch(`${baseUrl}/api/limites`, {
      method: 'PUT',
      headers: headersAlice,
      body: JSON.stringify({ categoria: null, valorLimite: 300, alertaPercentual: 80 }),
    })
    assert.equal(resLimite.status, 200)

    const resGasto = await fetch(`${baseUrl}/api/gastos`, {
      method: 'POST',
      headers: headersAlice,
      body: JSON.stringify({ categoria: 'mercado', valor: 250 }),
    })
    assert.equal(resGasto.status, 201)
    const gastoCriado = await resGasto.json()
    assert.equal(gastoCriado.categoria, 'alimentação')
    assert.equal(gastoCriado.alertasLimite.length, 1)
    assert.equal(gastoCriado.alertasLimite[0].status, 'alerta')

    const resBobTentandoExcluir = await fetch(`${baseUrl}/api/gastos/${gastoCriado.id}`, {
      method: 'DELETE',
      headers: headersBob,
    })
    assert.equal(resBobTentandoExcluir.status, 403)

    const resCodigo = await fetch(`${baseUrl}/api/whatsapp/codigo-vinculacao`, {
      method: 'POST',
      headers: headersAlice,
    })
    assert.equal(resCodigo.status, 201)
    const { codigo } = await resCodigo.json()
    assert.match(codigo, /^\d{6}$/)
  })
})
