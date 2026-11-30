export const ConfigConst = {
  DEFAULT_CONFIG_FILE: 'config.yml',
  DEFAULT_CONFIG_URL:
    'https://raw.githubusercontent.com/counters/minter-config/main/minter-cli/config/config.yml',
  DEFAULT_MINTER_URLAPI: 'http://127.0.0.1:8843/v2',
  APP_DIR_NAME: 'minter-cli',
  CONFIG_DOWNLOAD_TIMEOUT_MS: 10_000,
  APP_PATCH: 'app',
  MINTER_PATCH: 'minter',
  WALLET_PATCH: 'wallet',
} as const;
