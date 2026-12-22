import 'server-only';
import { livrosDoSite } from './pacotes';
import { chaveLivro, simples } from './regras';
import type { LivroAchado } from './tipos';

const ESPERA = 3500; // milissegundos: depois disso a busca segue sem aquela fonte
const QUANTOS = 5;

async function json(url: URL): Promise<any> {
  const r = await fetch(url, {
    signal: AbortSignal.timeout(ESPERA),
    headers: { 'User-Agent': `Me Indica Um Livro (${process.env.SITE_URL || 'site de livros'})` },
    next: { revalidate: 86_400 }, // a mesma busca no mesmo dia não sai do servidor
  });
  if (!r.ok) throw new Error(`${url.hostname} respondeu ${r.status}`);
  return r.json();
}

// https://developers.google.com/books/docs/v1/using
async function googleBooks(q: string): Promise<LivroAchado[]> {
  const chave = process.env.GOOGLE_BOOKS_KEY;
  if (!chave) return [];
  const u = new URL(process.env.GOOGLE_BOOKS_URL || 'https://www.googleapis.com/books/v1/volumes');
  u.search = new URLSearchParams({ q, langRestrict: 'pt', country: 'BR', printType: 'books', maxResults: '10', key: chave }).toString();
  const { items = [] } = await json(u);
  return items.map(({ volumeInfo: v = {} }: any) => ({
    titulo: v.title ?? '',
    autor: v.authors?.[0] ?? '',
    capa: v.imageLinks?.thumbnail?.replace(/^http:/, 'https:').replace(/&edge=curl/, '') ?? null,
  }));
}

// https://openlibrary.org/dev/docs/api/search
async function openLibrary(q: string): Promise<LivroAchado[]> {
  const u = new URL(process.env.OPEN_LIBRARY_URL || 'https://openlibrary.org/search.json');
  u.search = new URLSearchParams({ q, lang: 'pt', limit: '10', fields: 'title,author_name,cover_i,editions,editions.title,editions.language,editions.cover_i' }).toString();
  const { docs = [] } = await json(u);
  return docs.map((d: any) => {
    const edicao = d.editions?.docs?.[0];
    const emPortugues = edicao?.language?.includes('por');
    const capa = (emPortugues && edicao.cover_i) || d.cover_i;
    return {
      titulo: (emPortugues && edicao.title) || d.title || '',
      autor: d.author_name?.[0] ?? '',
      capa: capa > 0 ? `https://covers.openlibrary.org/b/id/${capa}-L.jpg` : null,
    };
  });
}

/** Procura nas três fontes ao mesmo tempo. Se uma falhar, as outras respondem. */
export async function buscarLivros(busca: string): Promise<LivroAchado[]> {
  const fontes = await Promise.allSettled([livrosDoSite(simples(busca)), googleBooks(busca), openLibrary(busca)]);
  const achados = new Map<string, LivroAchado>();
  for (const f of fontes) {
    if (f.status === 'rejected') {
      console.warn('Uma busca de livros falhou:', f.reason?.message);
      continue;
    }
    for (const l of f.value) {
      if (!l.titulo) continue;
      const chave = chaveLivro(l.titulo, l.autor);
      const antes = achados.get(chave);
      if (!antes) achados.set(chave, l);
      else if (!antes.capa && l.capa) antes.capa = l.capa;
    }
  }
  return [...achados.values()].slice(0, QUANTOS);
}
