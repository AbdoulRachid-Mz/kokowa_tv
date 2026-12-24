-- Migration 019 : activer ou masquer une compétition ou un palmarès
-- L'API mobile n'envoie que ce qui est actif. Tout l'existant reste actif (TRUE).
ALTER TABLE fighter_achievements ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE competitions ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;
