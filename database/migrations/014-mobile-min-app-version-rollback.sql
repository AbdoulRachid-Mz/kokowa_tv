-- Rollback: 014-mobile-min-app-version

DELETE FROM app_settings WHERE setting_key = 'min_app_version';
