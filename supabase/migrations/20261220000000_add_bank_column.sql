-- Add bank column to parties and cash_collections
-- Existing rows default to Kalupur Bank

ALTER TABLE parties ADD COLUMN IF NOT EXISTS bank TEXT NOT NULL DEFAULT 'Kalupur Bank';
ALTER TABLE parties DROP CONSTRAINT IF EXISTS parties_bank_check;
ALTER TABLE parties ADD CONSTRAINT parties_bank_check CHECK (bank IN ('Kalupur Bank', 'Sarangpur Bank'));

ALTER TABLE cash_collections ADD COLUMN IF NOT EXISTS bank TEXT NOT NULL DEFAULT 'Kalupur Bank';
ALTER TABLE cash_collections DROP CONSTRAINT IF EXISTS cash_collections_bank_check;
ALTER TABLE cash_collections ADD CONSTRAINT cash_collections_bank_check CHECK (bank IN ('Kalupur Bank', 'Sarangpur Bank'));

CREATE INDEX IF NOT EXISTS idx_parties_bank ON parties(bank);
CREATE INDEX IF NOT EXISTS idx_cash_collections_bank ON cash_collections(bank);
