-- Rollback : 019-is-active-competitions-achievements
-- À exécuter seulement après avoir retiré les filtres is_active de l'API mobile.
ALTER TABLE fighter_achievements DROP COLUMN IF EXISTS is_active;
ALTER TABLE competitions DROP COLUMN IF EXISTS is_active;
