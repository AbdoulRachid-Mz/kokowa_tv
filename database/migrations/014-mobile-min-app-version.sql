-- Migration: 014-mobile-min-app-version
-- Description: Version minimale de l'app mobile exigée par l'API v1.
--              GET /api/mobile/v1/settings la renvoie (minAppVersion) ; une app plus
--              ancienne affiche « Mise à jour nécessaire ». Vide = aucune exigence.
-- Date: 2026-11-25

INSERT INTO app_settings (setting_key, setting_value, setting_type, category, description, is_public, is_editable)
VALUES ('min_app_version', '', 'string', 'general', 'Version minimale de l''app mobile (ex. 1.4.0) ; vide = aucune exigence', TRUE, TRUE)
ON CONFLICT (setting_key) DO NOTHING;

DO $$
BEGIN
    RAISE NOTICE 'Migration 014 appliquee avec succes';
END $$;
