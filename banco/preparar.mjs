// Cria as tabelas e coloca os seis primeiros pacotes. Na Vercel, roda sozinho a cada deploy.
// Os seis só entram quando o banco está vazio, para não voltarem depois que você apagar algum.
import { readFile } from 'node:fs/promises';
import pg from 'pg';

const url = (process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL)?.replace('sslmode=require', 'sslmode=verify-full');
if (!url) {
  console.error('Falta a variável DATABASE_URL (no computador, ela fica no arquivo .env.local).');
  process.exit(1);
}

// Escritos para o site não começar vazio. Aparecem assinados como "Resenha do site".
// O código não pode lembrar o título, porque aparece no endereço do pacote fechado.
const sementes = [
  ['k7m2xq9d', 'Dom Casmurro', 'Machado de Assis', 'esquilos', 'Um narrador que jura contar a verdade. Desconfie de cada palavra.'],
  ['r4t8wb3n', 'A hora da estrela', 'Clarice Lispector', 'verde', 'Uma moça que ninguém nota. Até você ler.'],
  ['z6h3cv5y', 'Frankenstein', 'Mary Shelley', 'marmore', 'Quem é o monstro nessa história?'],
  ['p9f2jd8s', 'Ilíada', 'Homero', 'ornamental', 'Uma guerra inteira por causa da raiva de um homem.'],
  ['u5g7na4e', 'A metamorfose', 'Franz Kafka', 'listrado', 'Ele vira bicho. A família só pensa no aluguel.'],
  ['b3x6rk2w', 'Torto arado', 'Itamar Vieira Junior', 'floral', 'Duas irmãs, uma faca e um segredo de família.'],
];
const simples = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

const banco = new pg.Client({ connectionString: url });
await banco.connect();
try {
  await banco.query(await readFile(new URL('./esquema.sql', import.meta.url), 'utf8'));
  const vazio = (await banco.query('select not exists (select 1 from pacotes) as sim')).rows[0].sim;
  for (const [id, titulo, autor, papel, resenha] of vazio ? sementes : []) {
    const { rows } = await banco.query(
      `insert into livros (id, chave, titulo, autor) values ($1, $2, $3, $4)
       on conflict (chave) do update set titulo = livros.titulo returning id`,
      [id.split('').reverse().join(''), `${simples(titulo)}|${simples(autor)}`, titulo, autor],
    );
    await banco.query(
      `insert into pacotes (id, livro_id, resenha, papel, do_site) values ($1, $2, $3, $4, true) on conflict (id) do nothing`,
      [id, rows[0].id, resenha, papel],
    );
  }
  const { rows } = await banco.query('select count(*)::int as n from pacotes');
  console.log(`Banco pronto. Pacotes na pilha: ${rows[0].n}.`);
} finally {
  await banco.end();
}
