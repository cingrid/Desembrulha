import 'server-only';
import { randomInt } from 'node:crypto';
import { banco } from './banco';
import { linkAmazon, temAfiliado } from './amazon';
import type { Papel } from './papeis';
import { chaveLivro, type Envio } from './regras';
import type { Leva, LivroRevelado, PacoteFechado } from './tipos';

type Linha = { id: string; livro_id: string; resenha: string; papel: Papel; apelido: string | null; do_site: boolean };

// Só estas colunas saem daqui: o título fica no servidor até a pessoa rasgar.
const COLUNAS = 'p.id, p.livro_id, p.resenha, p.papel, p.apelido, p.do_site';
const fechado = (l: Linha): PacoteFechado => ({ id: l.id, livro: l.livro_id, resenha: l.resenha, papel: l.papel, apelido: l.apelido, doSite: l.do_site });

const LETRAS = 'abcdefghijkmnpqrstuvwxyz23456789';
const novoId = () => Array.from({ length: 8 }, () => LETRAS[randomInt(LETRAS.length)]).join('');
export const ehId = (v: unknown): v is string => typeof v === 'string' && /^[a-z0-9]{8}$/.test(v);

/**
 * Uma leva da pilha, em ordem embaralhada. A mesma semente dá sempre a mesma ordem, então dá para
 * pedir a próxima leva dizendo só onde a anterior parou. Funciona igual com dez pacotes ou com vinte mil.
 */
export async function levaDaPilha(semente: string, depois: string, quantos: number): Promise<Leva> {
  const { rows } = await banco().query<Linha & { ordem: string; total: number }>(
    `select ${COLUNAS}, md5(p.id || $1) as ordem, (select count(*) from pacotes where not escondido)::int as total
     from pacotes p where not p.escondido and md5(p.id || $1) > $2 order by ordem limit $3`,
    [semente, depois, quantos],
  );
  return { pacotes: rows.map(fechado), depois: rows.length === quantos ? rows[rows.length - 1].ordem : null, total: rows[0]?.total ?? 0 };
}

/** Seis pacotes para a home, um de cada papel sempre que der. */
export async function vitrine(): Promise<PacoteFechado[]> {
  const { rows } = await banco().query<Linha>(
    `select ${COLUNAS} from (
       select *, row_number() over (partition by papel order by random()) as vez from pacotes where not escondido
     ) p order by p.vez, random() limit 6`,
  );
  return rows.map(fechado);
}

export async function pacotePorId(id: string): Promise<PacoteFechado | null> {
  if (!ehId(id)) return null;
  const { rows } = await banco().query<Linha>(`select ${COLUNAS} from pacotes p where p.id = $1 and not p.escondido`, [id]);
  return rows[0] ? fechado(rows[0]) : null;
}

export async function livroDoPacote(id: string): Promise<LivroRevelado | null> {
  if (!ehId(id)) return null;
  const { rows } = await banco().query<{ titulo: string; autor: string; capa: string | null }>(
    `select l.titulo, l.autor, l.capa from pacotes p join livros l on l.id = p.livro_id where p.id = $1 and not p.escondido`,
    [id],
  );
  return rows[0] ? { ...rows[0], amazon: linkAmazon(rows[0].titulo, rows[0].autor), afiliado: temAfiliado() } : null;
}

export async function guardarPacote(e: Envio): Promise<PacoteFechado> {
  const cliente = await banco().connect();
  try {
    await cliente.query('begin');
    const livro = await cliente.query<{ id: string }>(
      `insert into livros (id, chave, titulo, autor, capa) values ($1, $2, $3, $4, $5)
       on conflict (chave) do update set capa = coalesce(livros.capa, excluded.capa) returning id`,
      [novoId(), chaveLivro(e.titulo, e.autor), e.titulo, e.autor, e.capa],
    );
    const { rows } = await cliente.query<Linha>(
      `insert into pacotes as p (id, livro_id, resenha, papel, apelido) values ($1, $2, $3, $4, $5) returning ${COLUNAS}`,
      [novoId(), livro.rows[0].id, e.resenha, e.papel, e.apelido],
    );
    await cliente.query('commit');
    return fechado(rows[0]);
  } catch (erro) {
    await cliente.query('rollback');
    throw erro;
  } finally {
    cliente.release();
  }
}

const DENUNCIAS_PARA_ESCONDER = 3;

/** Guarda a denúncia. Quando 3 pessoas diferentes denunciam, o pacote sai da pilha sozinho. */
export async function denunciar(id: string, pessoa: string, motivo: string): Promise<boolean> {
  if (!(await pacotePorId(id))) return false;
  await banco().query('insert into denuncias (pacote_id, quem, motivo) values ($1, $2, $3) on conflict do nothing', [id, pessoa, motivo]);
  await banco().query(
    `update pacotes set escondido = true where id = $1 and (select count(*) from denuncias where pacote_id = $1) >= $2`,
    [id, DENUNCIAS_PARA_ESCONDER],
  );
  return true;
}

/** Livros que já estão no site e combinam com a busca. */
export async function livrosDoSite(busca: string): Promise<{ titulo: string; autor: string; capa: string | null }[]> {
  const { rows } = await banco().query(
    `select titulo, autor, capa from livros where chave like '%' || $1 || '%' order by length(chave) limit 3`,
    [busca.replace(/[\\%_]/g, '')],
  );
  return rows;
}
