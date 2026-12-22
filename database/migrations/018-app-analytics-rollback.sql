-- Rollback: 018-app-analytics (efface tout l'historique d'utilisation)

DROP TABLE IF EXISTS app_daily_activity;
DROP TABLE IF EXISTS app_installs;
