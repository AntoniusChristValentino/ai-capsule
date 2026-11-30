// Creates the database file and table. The server also does this on start-up.
import { openDatabase } from './db.js';

const path = process.env.DATABASE_PATH || './data/capsules.db';
openDatabase(path).close();
console.log(`Database ready at ${path}`);
