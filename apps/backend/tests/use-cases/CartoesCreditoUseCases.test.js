const { describe, it } = require('node:test')
const assert = require('node:assert/strict')
const { InMemoryUsuarioRepository } = require('../../src/infra/database/InMemoryUsuarioRepository')
const { InMemoryCartaoCreditoRepository } = require('../../src/infra/database/InMemoryCartaoCreditoRepository')
const { InMemoryCompraCartaoRepository } = require('../../src/infra/database/InMemoryCompraCartaoRepository')
const { CadastrarCartaoCreditoUseCase } = require('../../src/application/use-cases/CadastrarCartaoCreditoUseCase')
const { AtualizarCartaoCreditoUseCase } = require('../../src/application/use-cases/AtualizarCartaoCreditoUseCase')
const { RemoverCartaoCreditoUseCase } = require('../../src/application/use-cases/RemoverCartaoCreditoUseCase')
const { ListarCartoesComFaturasUseCase } = require('../../src/application/use-cases/ListarCartoesComFaturasUseCase')
const { RegistrarCompraCartaoUseCase } = require('../../src/application/use-cases/RegistrarCompraCartaoUseCase')
const { ExcluirCompraCartaoUseCase } = require('../../src/application/use-cases/ExcluirCompraCartaoUseCase')
const { CommandRouter } = require('../../src/infra/whatsapp/commandRouter')
const { WhatsappMessagePresenter } = require('../../src/infra/whatsapp/messagePresenter')
const { CartaoInvalidoError } = require('../../src/domain/errors/CartaoInvalidoError')
const { AcessoNegadoError } = require('../../src/domain/errors/AcessoNegadoError')

describe('Use Cases de Cartões de Crédito e Comandos WhatsApp', () => {
  function criarContexto(dataFixa = new Date('2026-11-20T15:00:00Z')) {
    const usuarioRepo = new InMemoryUsuarioRepository()
    const cartaoRepo = new InMemoryCartaoCreditoRepository()
    const compraRepo = new InMemoryCompraCartaoRepository()
    const agora = () => new Date(dataFixa.getTime())

    const cadastrarCartao = new CadastrarCartaoCreditoUseCase(cartaoRepo, usuarioRepo)
    const atualizarCartao = new AtualizarCartaoCreditoUseCase(cartaoRepo)
    const removerCartao = new RemoverCartaoCreditoUseCase(cartaoRepo)
    const listarCartoes = new ListarCartoesComFaturasUseCase(
      cartaoRepo,
      compraRepo,
      usuarioRepo,
      { agora }
    )
    const registrarCompra = new RegistrarCompraCartaoUseCase(
      cartaoRepo,
      compraRepo,
      usuarioRepo,
      { agora }
    )
    const excluirCompra = new ExcluirCompraCartaoUseCase(compraRepo)

    return {
      usuarioRepo,
      cartaoRepo,
      compraRepo,
      cadastrarCartao,
      atualizarCartao,
      removerCartao,
      listarCartoes,
      registrarCompra,
      excluirCompra,
    }
  }

  it('cadastra cartão, registra compra parcelada, gera alerta e exclui compra', async () => {
    const ctx = criarContexto()

    const cartao = await ctx.cadastrarCartao.execute({
      usuarioId: 'user-1',
      nome: 'Nubank',
      limiteFatura: 500,
      diaFechamento: 25,
      diaVencimento: 5,
      alertaPercentual: 80,
    })

    await assert.rejects(
      () =>
        ctx.cadastrarCartao.execute({
          usuarioId: 'user-1',
          nome: 'nubank',
          limiteFatura: 1000,
          diaFechamento: 10,
          diaVencimento: 20,
        }),
      CartaoInvalidoError
    )

    const compra = await ctx.registrarCompra.execute({
      usuarioId: 'user-1',
      cartaoId: cartao.id,
      descricao: 'Curso de Node',
      valorTotal: 1500,
      totalParcelas: 3,
    })

    assert.equal(compra.valorParcela, 500)
    assert.equal(compra.competenciaPrimeiraFatura, '2026-12')
    assert.equal(compra.competenciaUltimaFatura, '2027-02')
    assert.equal(compra.alertasFatura.length, 3)
    assert.equal(compra.alertasFatura[0].status, 'excedido')

    const projecao = await ctx.listarCartoes.execute({
      usuarioId: 'user-1',
      quantidadeMeses: 6,
    })
    assert.equal(projecao.cartoes.length, 1)
    assert.equal(projecao.cartoes[0].totalComprometidoFuturo, 1500)
    assert.equal(projecao.consolidadoMensal[0].total, 500)

    await assert.rejects(
      () =>
        ctx.excluirCompra.execute({
          usuarioId: 'outro-usuario',
          compraId: compra.id,
        }),
      AcessoNegadoError
    )

    const removida = await ctx.excluirCompra.execute({
      usuarioId: 'user-1',
      compraId: compra.id,
    })
    assert.equal(removida.removido, true)

    const atualizado = await ctx.atualizarCartao.execute({
      usuarioId: 'user-1',
      cartaoId: cartao.id,
      limiteFatura: 2000,
    })
    assert.equal(atualizado.limiteFatura, 2000)

    const cartaoRemovido = await ctx.removerCartao.execute({
      usuarioId: 'user-1',
      cartaoId: cartao.id,
    })
    assert.equal(cartaoRemovido.removido, true)
  })

  it('processa comandos !cartao, !parcelado e !fatura no WhatsApp CommandRouter', async () => {
    const ctx = criarContexto()
    const router = new CommandRouter({
      registrarGastoUseCase: { execute: async () => ({}) },
      obterResumoUseCase: { execute: async () => ({}) },
      cadastrarCartaoCreditoUseCase: ctx.cadastrarCartao,
      listarCartoesComFaturasUseCase: ctx.listarCartoes,
      registrarCompraCartaoUseCase: ctx.registrarCompra,
      presenter: new WhatsappMessagePresenter(),
    })

    const respCartao = await router.handle({
      texto: '!cartao Nubank 2000 25 5',
      remetenteId: '5511999999999@c.us',
      nomeRemetente: 'Gabi',
    })
    assert.match(respCartao, /Cartão cadastrado/i)
    assert.match(respCartao, /Nubank/)

    const respCompra = await router.handle({
      texto: '!parcelado notebook 3000 10x no Nubank',
      remetenteId: '5511999999999@c.us',
      nomeRemetente: 'Gabi',
    })
    assert.match(respCompra, /Compra registrada no cartão/i)
    assert.match(respCompra, /10x de R\$300\.00/)

    const respFatura = await router.handle({
      texto: '!fatura',
      remetenteId: '5511999999999@c.us',
      nomeRemetente: 'Gabi',
    })
    assert.match(respFatura, /Projeção de Faturas Futuras/i)
    assert.match(respFatura, /Nubank/)
    assert.match(respFatura, /R\$300\.00 \/ R\$2000\.00/)
  })
})
