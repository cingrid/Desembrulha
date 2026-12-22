import 'server-only';
import { attachDatabasePool } from '@vercel/functions';
import pg from 'pg';

// Um só conjunto de conexões por servidor, mesmo quando o Next recarrega o código em desenvolvimento.
const guarda = globalThis as unknown as { poolEmbrulho?: pg.Pool };

export function banco(): pg.Pool {
  if (!guarda.poolEmbrulho) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error('Falta a variável DATABASE_URL.');
    guarda.poolEmbrulho = new pg.Pool({ connectionString, max: 5, idleTimeoutMillis: 5_000, connectionTimeoutMillis: 8_000 });
    guarda.poolEmbrulho.on('error', (e) => console.error('Conexão com o banco caiu:', e.message));
    attachDatabasePool(guarda.poolEmbrulho);
  }
  return guarda.poolEmbrulho;
}
