-- Migration: 018-app-analytics
-- Description: Utilisateurs actifs de l'application mobile (page /ad/analytics).
--              Une ligne par appareil et par jour : les utilisateurs uniques d'une
--              période quelconque se comptent directement. Données anonymes : aucun
--              compte, e-mail ni adresse IP, seulement un identifiant d'installation.
-- Date: 2026-12-22

CREATE TABLE IF NOT EXISTS app_installs (
  install_id  UUID PRIMARY KEY,
  first_date  DATE NOT NULL
);

-- Nouveaux utilisateurs d'une période
CREATE INDEX IF NOT EXISTS idx_app_installs_first_date ON app_installs (first_date);

CREATE TABLE IF NOT EXISTS app_daily_activity (
  activity_date  DATE NOT NULL,          -- jour au Niger (Africa/Niamey)
  install_id     UUID NOT NULL,
  platform       VARCHAR(10) NOT NULL CHECK (platform IN ('android', 'ios', 'other')),
  app_version    VARCHAR(20),
  country        CHAR(2),
  is_logged_in   BOOLEAN NOT NULL DEFAULT FALSE,
  opens          INTEGER NOT NULL DEFAULT 1,
  -- La clé commence par la date : elle sert aussi d'index pour les rapports
  PRIMARY KEY (activity_date, install_id)
);

DO $$
BEGIN
    RAISE NOTICE 'Migration 018 appliquee avec succes';
END $$;
