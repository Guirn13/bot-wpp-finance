CREATE TABLE IF NOT EXISTS usuarios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  whatsapp_id TEXT UNIQUE,
  firebase_uid TEXT UNIQUE,
  email TEXT,
  nome TEXT NOT NULL DEFAULT 'Desconhecido',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT chk_usuarios_identificador CHECK (
    whatsapp_id IS NOT NULL OR firebase_uid IS NOT NULL
  )
);

CREATE TABLE IF NOT EXISTS gastos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  categoria TEXT NOT NULL,
  valor NUMERIC(10, 2) NOT NULL CHECK (valor > 0),
  forma_pagamento TEXT CHECK (forma_pagamento IS NULL OR forma_pagamento IN ('debito', 'pix', 'dinheiro', 'credito')),
  data TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS limites_gastos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  categoria TEXT,
  valor_limite NUMERIC(10, 2) NOT NULL CHECK (valor_limite > 0),
  periodo TEXT NOT NULL DEFAULT 'mensal' CHECK (periodo IN ('mensal')),
  alerta_percentual INTEGER NOT NULL DEFAULT 80 CHECK (alerta_percentual BETWEEN 1 AND 100),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS codigos_vinculacao_whatsapp (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  codigo TEXT UNIQUE NOT NULL,
  expira_em TIMESTAMPTZ NOT NULL,
  usado_em TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cartoes_credito (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  nome TEXT NOT NULL,
  limite_fatura NUMERIC(10, 2) NOT NULL CHECK (limite_fatura > 0),
  dia_fechamento INTEGER NOT NULL CHECK (dia_fechamento BETWEEN 1 AND 31),
  dia_vencimento INTEGER NOT NULL CHECK (dia_vencimento BETWEEN 1 AND 31),
  alerta_percentual INTEGER NOT NULL DEFAULT 80 CHECK (alerta_percentual BETWEEN 1 AND 100),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS compras_cartao (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  cartao_id UUID NOT NULL REFERENCES cartoes_credito(id) ON DELETE CASCADE,
  descricao TEXT NOT NULL,
  categoria TEXT NOT NULL,
  valor_total NUMERIC(10, 2) NOT NULL CHECK (valor_total > 0),
  total_parcelas INTEGER NOT NULL DEFAULT 1 CHECK (total_parcelas BETWEEN 1 AND 60),
  data_compra TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  competencia_primeira_fatura TEXT NOT NULL CHECK (competencia_primeira_fatura ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_gastos_usuario_data ON gastos(usuario_id, data);
CREATE INDEX IF NOT EXISTS idx_gastos_categoria ON gastos(categoria);
CREATE INDEX IF NOT EXISTS idx_limites_gastos_usuario ON limites_gastos(usuario_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_limites_gastos_usuario_categoria_periodo
  ON limites_gastos(usuario_id, categoria, periodo)
  WHERE categoria IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_limites_gastos_usuario_global_periodo
  ON limites_gastos(usuario_id, periodo)
  WHERE categoria IS NULL;
CREATE INDEX IF NOT EXISTS idx_codigos_vinculacao_usuario ON codigos_vinculacao_whatsapp(usuario_id);
CREATE INDEX IF NOT EXISTS idx_cartoes_credito_usuario ON cartoes_credito(usuario_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_cartoes_credito_usuario_nome
  ON cartoes_credito(usuario_id, lower(nome));
CREATE INDEX IF NOT EXISTS idx_compras_cartao_usuario ON compras_cartao(usuario_id);
CREATE INDEX IF NOT EXISTS idx_compras_cartao_cartao ON compras_cartao(cartao_id);
CREATE INDEX IF NOT EXISTS idx_compras_cartao_competencia ON compras_cartao(competencia_primeira_fatura);

ALTER TABLE usuarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE gastos ENABLE ROW LEVEL SECURITY;
ALTER TABLE limites_gastos ENABLE ROW LEVEL SECURITY;
ALTER TABLE codigos_vinculacao_whatsapp ENABLE ROW LEVEL SECURITY;
ALTER TABLE cartoes_credito ENABLE ROW LEVEL SECURITY;
ALTER TABLE compras_cartao ENABLE ROW LEVEL SECURITY;
