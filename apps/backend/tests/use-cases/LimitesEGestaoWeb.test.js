const { describe, it } = require('node:test')
const assert = require('node:assert/strict')
const { InMemoryGastoRepository } = require('../../src/infra/database/InMemoryGastoRepository')
const { InMemoryUsuarioRepository } = require('../../src/infra/database/InMemoryUsuarioRepository')
const { InMemoryLimiteGastoRepository } = require('../../src/infra/database/InMemoryLimiteGastoRepository')
const { InMemoryVinculacaoRepository } = require('../../src/infra/database/InMemoryVinculacaoRepository')
const { InMemoryCartaoCreditoRepository } = require('../../src/infra/database/InMemoryCartaoCreditoRepository')
const { InMemoryCompraCartaoRepository } = require('../../src/infra/database/InMemoryCompraCartaoRepository')
const { RegistrarGastoUseCase } = require('../../src/application/use-cases/RegistrarGastoUseCase')
const { CadastrarCartaoCreditoUseCase } = require('../../src/application/use-cases/CadastrarCartaoCreditoUseCase')
const { RegistrarCompraCartaoUseCase } = require('../../src/application/use-cases/RegistrarCompraCartaoUseCase')
const { EditarGastoUseCase } = require('../../src/application/use-cases/EditarGastoUseCase')
const { ExcluirGastoUseCase } = require('../../src/application/use-cases/ExcluirGastoUseCase')
const { DefinirLimiteGastoUseCase } = require('../../src/application/use-cases/DefinirLimiteGastoUseCase')
const { ListarLimitesComConsumoUseCase } = require('../../src/application/use-cases/ListarLimitesComConsumoUseCase')
const { RemoverLimiteGastoUseCase } = require('../../src/application/use-cases/RemoverLimiteGastoUseCase')
const { GerarCodigoVinculacaoUseCase } = require('../../src/application/use-cases/GerarCodigoVinculacaoUseCase')
const { ConfirmarVinculacaoWhatsappUseCase } = require('../../src/application/use-cases/ConfirmarVinculacaoWhatsappUseCase')
const { AcessoNegadoError } = require('../../src/domain/errors/AcessoNegadoError')
const { CodigoVinculacaoInvalidoError } = require('../../src/domain/errors/CodigoVinculacaoInvalidoError')

describe('Limites, Gestão de Gastos e Vinculação Web-WhatsApp', () => {
  const agoraFixo = new Date('2026-03-15T15:00:00.000Z')
  const relogio = () => agoraFixo

  it('define limites, calcula consumo mensal e emite alertas ao registrar gasto', async () => {
    const gastoRepo = new InMemoryGastoRepository()
    const usuarioRepo = new InMemoryUsuarioRepository()
    const limiteRepo = new InMemoryLimiteGastoRepository()

    const usuario = await usuarioRepo.obterOuCriarPorFirebase({
      firebaseUid: 'fb-1',
      email: 'gabi@exemplo.com',
      nome: 'Gabi',
    })

    const definirLimite = new DefinirLimiteGastoUseCase(limiteRepo)
    await definirLimite.execute({
      usuarioId: usuario.id,
      categoria: null,
      valorLimite: 500,
      alertaPercentual: 80,
    })
    await definirLimite.execute({
      usuarioId: usuario.id,
      categoria: 'mercado',
      valorLimite: 200,
      alertaPercentual: 75,
    })

    const registrarGasto = new RegistrarGastoUseCase(gastoRepo, usuarioRepo, {
      limiteGastoRepository: limiteRepo,
      relogio,
    })

    const primeiro = await registrarGasto.execute({
      usuarioId: usuario.id,
      categoria: 'padaria',
      valor: 160,
    })

    assert.equal(primeiro.categoria, 'alimentação')
    assert.equal(primeiro.alertasLimite.length, 1)
    assert.equal(primeiro.alertasLimite[0].categoria, 'alimentação')
    assert.equal(primeiro.alertasLimite[0].status, 'alerta')

    const listarLimites = new ListarLimitesComConsumoUseCase(limiteRepo, gastoRepo, {
      relogio,
    })
    const limites = await listarLimites.execute({ usuarioId: usuario.id })
    assert.equal(limites.length, 2)
    assert.equal(limites[0].categoria, null)
    assert.equal(limites[0].gastoAtual, 160)

    const removerLimite = new RemoverLimiteGastoUseCase(limiteRepo)
    await removerLimite.execute({ usuarioId: usuario.id, limiteId: limites[0].id })
    assert.equal((await limiteRepo.listarPorUsuario(usuario.id)).length, 1)
  })

  it('impede edição e exclusão de gastos de outro usuário', async () => {
    const gastoRepo = new InMemoryGastoRepository()
    const usuarioRepo = new InMemoryUsuarioRepository()
    const registrar = new RegistrarGastoUseCase(gastoRepo, usuarioRepo, { relogio })
    const editar = new EditarGastoUseCase(gastoRepo)
    const excluir = new ExcluirGastoUseCase(gastoRepo)

    const gasto = await registrar.execute({
      usuarioId: 'user-a',
      categoria: 'uber',
      valor: 40,
    })

    await assert.rejects(
      () => editar.execute({ usuarioId: 'user-b', gastoId: gasto.id, valor: 10 }),
      AcessoNegadoError
    )
    await assert.rejects(
      () => excluir.execute({ usuarioId: 'user-b', gastoId: gasto.id }),
      AcessoNegadoError
    )

    const editado = await editar.execute({
      usuarioId: 'user-a',
      gastoId: gasto.id,
      valor: 55,
    })
    assert.equal(editado.valor, 55)

    await excluir.execute({ usuarioId: 'user-a', gastoId: gasto.id })
    assert.equal(await gastoRepo.buscarPorId(gasto.id), null)
  })

  it('vincula WhatsApp à conta web transferindo gastos legados e invalida código usado', async () => {
    const gastoRepo = new InMemoryGastoRepository()
    const usuarioRepo = new InMemoryUsuarioRepository()
    const vinculacaoRepo = new InMemoryVinculacaoRepository()

    const registrar = new RegistrarGastoUseCase(gastoRepo, usuarioRepo, { relogio })
    await registrar.execute({
      whatsappId: '5511999999999@c.us',
      nome: 'Gabi WPP',
      categoria: 'mercado',
      valor: 90,
    })

    const usuarioWeb = await usuarioRepo.obterOuCriarPorFirebase({
      firebaseUid: 'fb-web-1',
      email: 'gabi@web.com',
      nome: 'Gabi Web',
    })

    const gerarCodigo = new GerarCodigoVinculacaoUseCase(vinculacaoRepo, {
      relogio,
      geradorDeCodigo: () => '482910',
    })
    const { codigo } = await gerarCodigo.execute({ usuarioId: usuarioWeb.id })
    assert.equal(codigo, '482910')

    const confirmar = new ConfirmarVinculacaoWhatsappUseCase(
      vinculacaoRepo,
      usuarioRepo,
      gastoRepo,
      { relogio }
    )
    const vinculado = await confirmar.execute({
      codigo: '482910',
      whatsappId: '5511999999999@c.us',
    })

    assert.equal(vinculado.usuarioId, usuarioWeb.id)
    const gastosDoUsuarioWeb = await gastoRepo.listar(usuarioWeb.id)
    assert.equal(gastosDoUsuarioWeb.length, 1)
    assert.equal(gastosDoUsuarioWeb[0].valor, 90)

    await assert.rejects(
      () => confirmar.execute({ codigo: '482910', whatsappId: '5511999999999@c.us' }),
      CodigoVinculacaoInvalidoError
    )
  })

  it('soma gastos do mês junto com a parcela da fatura atual do cartão no limite mensal', async () => {
    const gastoRepo = new InMemoryGastoRepository()
    const usuarioRepo = new InMemoryUsuarioRepository()
    const limiteRepo = new InMemoryLimiteGastoRepository()
    const cartaoRepo = new InMemoryCartaoCreditoRepository()
    const compraRepo = new InMemoryCompraCartaoRepository()

    const usuario = await usuarioRepo.obterOuCriarPorFirebase({
      firebaseUid: 'fb-card-limit',
      email: 'card@exemplo.com',
      nome: 'Gabi',
    })

    const definirLimite = new DefinirLimiteGastoUseCase(limiteRepo)
    await definirLimite.execute({
      usuarioId: usuario.id,
      categoria: null,
      valorLimite: 1000,
      alertaPercentual: 80,
    })
    await definirLimite.execute({
      usuarioId: usuario.id,
      categoria: 'alimentação',
      valorLimite: 400,
      alertaPercentual: 80,
    })

    const cadastrarCartao = new CadastrarCartaoCreditoUseCase(cartaoRepo, usuarioRepo)
    const cartao = await cadastrarCartao.execute({
      usuarioId: usuario.id,
      nome: 'Nubank',
      limiteFatura: 3000,
      diaFechamento: 25,
      diaVencimento: 5,
    })

    const registrarGasto = new RegistrarGastoUseCase(gastoRepo, usuarioRepo, {
      limiteGastoRepository: limiteRepo,
      compraCartaoRepository: compraRepo,
      cartaoCreditoRepository: cartaoRepo,
      relogio,
    })

    const gastoPix = await registrarGasto.execute({
      usuarioId: usuario.id,
      categoria: 'mercado',
      valor: 300,
      formaPagamento: 'pix',
    })
    assert.equal(gastoPix.formaPagamento, 'pix')

    const registrarCompra = new RegistrarCompraCartaoUseCase(
      cartaoRepo,
      compraRepo,
      usuarioRepo,
      {
        limiteGastoRepository: limiteRepo,
        gastoRepository: gastoRepo,
        agora: relogio,
      }
    )

    // Compra parcelada de R$ 1.200 em 2x (R$ 600 na fatura atual + R$ 600 na próxima)
    const compra = await registrarCompra.execute({
      usuarioId: usuario.id,
      cartaoId: cartao.id,
      descricao: 'Supermercado mensal',
      categoria: 'alimentação',
      valorTotal: 1200,
      totalParcelas: 2,
      dataCompra: agoraFixo.toISOString(),
    })

    // Global: 300 (pix) + 600 (parcela atual) = 900 / 1000 (90% -> alerta)
    // Alimentação: 300 + 600 = 900 / 400 (225% -> excedido)
    assert.equal(compra.alertasLimite.length, 2)

    const listarLimites = new ListarLimitesComConsumoUseCase(limiteRepo, gastoRepo, {
      compraCartaoRepository: compraRepo,
      cartaoCreditoRepository: cartaoRepo,
      relogio,
    })

    const limites = await listarLimites.execute({ usuarioId: usuario.id })
    const global = limites.find((l) => l.categoria === null)
    const alimentacao = limites.find((l) => l.categoria === 'alimentação')

    assert.equal(global.gastoAtual, 900)
    assert.equal(global.status, 'alerta')
    assert.equal(alimentacao.gastoAtual, 900)
    assert.equal(alimentacao.status, 'excedido')
  })
})
