import { createAccounts } from './app.js';
import { readAccountConfig } from './config.js';
import { openDatabase } from './database.js';

/** The accounts with the settings of this computer. Without settings they answer "not available". */
export function startAccounts() {
  const config = readAccountConfig();
  return createAccounts({ config, database: config && openDatabase(config.databaseUrl) });
}
