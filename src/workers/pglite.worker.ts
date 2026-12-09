import { worker } from '@electric-sql/pglite/worker';
import { createDatabase } from '../lib/createDatabase';

worker({
  async init() {
    return createDatabase();
  },
});
