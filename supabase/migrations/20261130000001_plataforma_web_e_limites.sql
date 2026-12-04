ALTER TABLE usuarios
  ALTER COLUMN whatsapp_id DROP NOT NULL;

ALTER TABLE usuarios
  ADD COLUMN IF NOT EXISTS firebase_uid TEXT UNIQUE,
  ADD COLUMN IF NOT EXISTS email TEXT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'chk_usuarios_identificador'
  ) THEN
    ALTER TABLE usuarios
      ADD CONSTRAINT chk_usuarios_identificador CHECK (
        whatsapp_id IS NOT NULL OR firebase_uid IS NOT NULL
      );
  END IF;
END $$;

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

CREATE INDEX IF NOT EXISTS idx_limites_gastos_usuario ON limites_gastos(usuario_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_limites_gastos_usuario_categoria_periodo
  ON limites_gastos(usuario_id, categoria, periodo)
  WHERE categoria IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_limites_gastos_usuario_global_periodo
  ON limites_gastos(usuario_id, periodo)
  WHERE categoria IS NULL;
CREATE INDEX IF NOT EXISTS idx_codigos_vinculacao_usuario ON codigos_vinculacao_whatsapp(usuario_id);

ALTER TABLE limites_gastos ENABLE ROW LEVEL SECURITY;
ALTER TABLE codigos_vinculacao_whatsapp ENABLE ROW LEVEL SECURITY;
