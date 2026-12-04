-- Adiciona forma de pagamento aos gastos (débito, pix, dinheiro ou crédito)
ALTER TABLE gastos
  ADD COLUMN IF NOT EXISTS forma_pagamento TEXT
  CHECK (forma_pagamento IS NULL OR forma_pagamento IN ('debito', 'pix', 'dinheiro', 'credito'));
