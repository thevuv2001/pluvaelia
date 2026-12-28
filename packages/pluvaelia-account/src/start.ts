import { createAccounts } from './app.js';
import { askGemini } from './ai.js';
import { readAccountConfig, readAiConfig } from './config.js';
import { openDatabase } from './database.js';
import guide from '../../../demos/skill/download/pluvaelia-prompt.md';

/** The accounts with the settings of this computer. Without settings they answer "not available". */
export function startAccounts() {
  const config = readAccountConfig();
  const ai = readAiConfig();
  return createAccounts({
    config,
    database: config && openDatabase(config.databaseUrl),
    ask: ai && askGemini({ ...ai, guide }),
  });
}
