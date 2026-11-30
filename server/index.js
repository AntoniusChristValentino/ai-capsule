import { loadConfig } from './config.js';
import { openDatabase } from './db.js';
import { createApp } from './app.js';

const config = loadConfig();
const db = openDatabase(config.databasePath);

createApp(config, db).listen(config.port, () => {
  console.log(`AI Capsule listening on port ${config.port} (${config.appUrl})`);
});
