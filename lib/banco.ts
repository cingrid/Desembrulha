import 'server-only';
import { attachDatabasePool } from '@vercel/functions';
import pg from 'pg';

// Um só conjunto de conexões por servidor, mesmo quando o Next recarrega o código em desenvolvimento.
const guarda = globalThis as unknown as { conexoes?: pg.Pool };

export function banco(): pg.Pool {
  if (!guarda.conexoes) {
    // O pg já confere o certificado com "require", mas avisa a cada conexão. "verify-full" faz o mesmo sem o aviso.
    const connectionString = process.env.DATABASE_URL?.replace('sslmode=require', 'sslmode=verify-full');
    if (!connectionString) throw new Error('Falta a variável DATABASE_URL.');
    guarda.conexoes = new pg.Pool({ connectionString, max: 5, idleTimeoutMillis: 5_000, connectionTimeoutMillis: 8_000 });
    guarda.conexoes.on('error', (e) => console.error('Conexão com o banco caiu:', e.message));
    attachDatabasePool(guarda.conexoes);
  }
  return guarda.conexoes;
}
