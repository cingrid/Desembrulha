import 'server-only';
import { createHmac } from 'node:crypto';
import { banco } from './banco';

/** Código que identifica a pessoa sem guardar o IP dela. */
export function quem(req: Request): string {
  // Sem SEGREDO, usa o endereço do banco, que também é secreto e já está configurado.
  const segredo = process.env.SEGREDO || process.env.DATABASE_URL;
  if (!segredo) throw new Error('Falta a variável DATABASE_URL.');
  const ip = req.headers.get('x-real-ip') ?? req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'local';
  return createHmac('sha256', segredo).update(ip).digest('hex').slice(0, 32);
}

/** Anota mais um envio e diz se a pessoa ainda está dentro do limite por hora. */
export async function dentroDoLimite(pessoa: string, acao: string, porHora: number): Promise<boolean> {
  await banco().query(`delete from envios where criado_em < now() - interval '1 day'`);
  const { rows } = await banco().query<{ n: number }>(
    `select count(*)::int as n from envios where quem = $1 and acao = $2 and criado_em > now() - interval '1 hour'`,
    [pessoa, acao],
  );
  if (rows[0].n >= porHora) return false;
  await banco().query('insert into envios (quem, acao) values ($1, $2)', [pessoa, acao]);
  return true;
}
