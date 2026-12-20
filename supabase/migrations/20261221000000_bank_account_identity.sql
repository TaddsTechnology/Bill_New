-- Bank-aware account identity + shorter Sarangpur account numbers
-- 1. Normalize existing account numbers (strip leading zeros) across all tables
UPDATE parties SET account_no = regexp_replace(account_no, '^0+(?=\d)', '') WHERE account_no ~ '^0+\d';
UPDATE cash_collections SET account_no = regexp_replace(account_no, '^0+(?=\d)', '') WHERE account_no ~ '^0+\d';
UPDATE withdrawals SET account_no = regexp_replace(account_no, '^0+(?=\d)', '') WHERE account_no ~ '^0+\d';

-- 2. Add bank column to withdrawals and backfill from the matching party
ALTER TABLE withdrawals ADD COLUMN IF NOT EXISTS bank TEXT NOT NULL DEFAULT 'Kalupur Bank';
ALTER TABLE withdrawals DROP CONSTRAINT IF EXISTS withdrawals_bank_check;
ALTER TABLE withdrawals ADD CONSTRAINT withdrawals_bank_check CHECK (bank IN ('Kalupur Bank', 'Sarangpur Bank'));

UPDATE withdrawals w
SET bank = p.bank
FROM parties p
WHERE p.account_no = w.account_no;

-- 3. Replace global UNIQUE(account_no) on parties with UNIQUE(bank, account_no)
DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT con.conname
    FROM pg_constraint con
    JOIN pg_class rel ON rel.oid = con.conrelid
    JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
    WHERE rel.relname = 'parties'
      AND nsp.nspname = 'public'
      AND con.contype = 'u'
      AND pg_get_constraintdef(con.oid) = 'UNIQUE (account_no)'
  LOOP
    EXECUTE format('ALTER TABLE parties DROP CONSTRAINT %I', r.conname);
  END LOOP;
END $$;

DROP INDEX IF EXISTS parties_account_no_key;

ALTER TABLE parties DROP CONSTRAINT IF EXISTS parties_bank_account_no_key;
ALTER TABLE parties ADD CONSTRAINT parties_bank_account_no_key UNIQUE (bank, account_no);

-- 4. Composite indexes for bank-aware lookups
CREATE INDEX IF NOT EXISTS idx_parties_bank_account_no ON parties(bank, account_no);
CREATE INDEX IF NOT EXISTS idx_cash_collections_bank_account_no ON cash_collections(bank, account_no);
CREATE INDEX IF NOT EXISTS idx_withdrawals_bank_account_no ON withdrawals(bank, account_no);
