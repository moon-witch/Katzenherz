ALTER TABLE gifts ADD COLUMN design text NOT NULL DEFAULT 'cute'
  CHECK (design IN ('formal', 'cute', 'playful'));
