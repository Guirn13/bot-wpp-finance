const { randomUUID } = require('node:crypto')
const { IUsuarioRepository } = require('../../application/ports/out/IUsuarioRepository')
const { Usuario } = require('../../domain/entities/Usuario')

class InMemoryUsuarioRepository extends IUsuarioRepository {
  constructor() {
    super()
    this.usuarios = new Map()
  }

  async obterOuCriarPorWhatsappId(whatsappId, nome) {
    const usuarioExistente = await this.buscarPorWhatsappId(whatsappId)
    if (usuarioExistente) return usuarioExistente

    const novoUsuario = new Usuario({ id: randomUUID(), whatsappId, nome })
    this.usuarios.set(novoUsuario.id, novoUsuario)
    return novoUsuario
  }

  async obterOuCriarPorFirebase({ firebaseUid, email, nome }) {
    const usuarioExistente = await this.buscarPorFirebaseUid(firebaseUid)
    if (usuarioExistente) return usuarioExistente

    const novoUsuario = new Usuario({
      id: randomUUID(),
      firebaseUid,
      email,
      nome: nome || email,
    })
    this.usuarios.set(novoUsuario.id, novoUsuario)
    return novoUsuario
  }

  async buscarPorWhatsappId(whatsappId) {
    for (const usuario of this.usuarios.values()) {
      if (usuario.whatsappId === whatsappId) return usuario
    }
    return null
  }

  async buscarPorFirebaseUid(firebaseUid) {
    for (const usuario of this.usuarios.values()) {
      if (usuario.firebaseUid === firebaseUid) return usuario
    }
    return null
  }

  async buscarPorId(id) {
    return this.usuarios.get(id) || null
  }

  async vincularWhatsapp(usuarioId, whatsappId) {
    const existente = this.usuarios.get(usuarioId)
    if (!existente) return null

    const atualizado = new Usuario({
      id: existente.id,
      whatsappId,
      firebaseUid: existente.firebaseUid,
      email: existente.email,
      nome: existente.nome,
    })
    this.usuarios.set(usuarioId, atualizado)
    return atualizado
  }

  async remover(id) {
    this.usuarios.delete(id)
  }
}

module.exports = { InMemoryUsuarioRepository }
