// Regras do formulário. O navegador usa para avisar na hora e o servidor usa de novo antes de gravar.
import { ehPapel, type Papel } from './papeis.ts';

export const MAX_RESENHA = 110;
export const MIN_RESENHA = 10;
export const MAX_APELIDO = 24;

/** Tira acento, pontuação e maiúscula: "Ilíada!" vira "iliada". */
export function simples(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

/** A mesma chave para o mesmo livro, mesmo que a edição tenha "(Edição de bolso)" no nome. */
export function chaveLivro(titulo: string, autor: string): string {
  const base = simples(titulo.replace(/\([^)]*\)|\[[^\]]*\]/g, ' ')) || simples(titulo);
  return `${base}|${simples(autor)}`;
}

/** Diz se a resenha entrega o título. Também testa o título sem o subtítulo ("Grande sertão: veredas"). */
export function contaTitulo(resenha: string, titulo: string): boolean {
  const texto = ` ${simples(resenha)} `;
  const partes = [titulo, titulo.split(/[:(]| - /)[0]].map(simples);
  return partes.some((p) => p.length > 3 && texto.includes(` ${p} `));
}

const TEM_LINK = /https?:|www\.|\b[a-z0-9-]+\.(com|br|net|org|io|me|ly|app|site|shop|store|link)\b/i;

export type Envio = { titulo: string; autor: string; capa: string | null; resenha: string; papel: Papel; apelido: string | null };
export type Conferido = { ok: true; envio: Envio } | { ok: false; aviso: string };

const limpo = (v: unknown, max: number) =>
  typeof v === 'string' ? v.normalize('NFC').replace(/[\p{Cc}\p{Cf}]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '';

export function conferir(corpo: Record<string, unknown>): Conferido {
  const titulo = limpo(corpo.titulo, 200);
  const autor = limpo(corpo.autor, 120);
  const resenha = limpo(corpo.resenha, 400);
  const apelido = limpo(corpo.apelido, 60);
  const nao = (aviso: string): Conferido => ({ ok: false, aviso });

  if (!simples(titulo)) return nao('Falta dizer que livro é.');
  if (resenha.length < MIN_RESENHA) return nao('Escreva pelo menos uma frase.');
  if (resenha.length > MAX_RESENHA) return nao(`A resenha tem que caber em ${MAX_RESENHA} letras.`);
  if (contaTitulo(resenha, titulo)) return nao('Opa, você disse o título. Troque por outra pista.');
  if (TEM_LINK.test(resenha) || TEM_LINK.test(apelido)) return nao('Não dá para colocar link aqui.');
  if (apelido.length > MAX_APELIDO) return nao(`O apelido tem que caber em ${MAX_APELIDO} letras.`);
  if (apelido && contaTitulo(apelido, titulo)) return nao('O apelido está contando o título.');
  if (!ehPapel(corpo.papel)) return nao('Escolha um papel.');
  return { ok: true, envio: { titulo, autor, capa: capaPermitida(corpo.capa), resenha, papel: corpo.papel, apelido: apelido || null } };
}

/** Só aceita capa que veio das duas buscas de livros. Qualquer outro endereço é ignorado. */
export function capaPermitida(v: unknown): string | null {
  if (typeof v !== 'string' || v.length > 400) return null;
  try {
    const u = new URL(v);
    if (u.protocol !== 'https:') return null;
    if (u.hostname === 'covers.openlibrary.org' && u.pathname.startsWith('/b/id/')) return u.href;
    if (u.hostname === 'books.google.com' && u.pathname === '/books/content') return u.href;
  } catch {
    /* não é um endereço */
  }
  return null;
}

/** "@fulana" ou "fulana" viram "fulana". Só letras, números e "_", para não virar propaganda no convite. */
export function arroba(v: unknown): string | null {
  const m = typeof v === 'string' ? /^@?([A-Za-z0-9_]{1,24})$/.exec(v.trim()) : null;
  return m ? m[1] : null;
}
