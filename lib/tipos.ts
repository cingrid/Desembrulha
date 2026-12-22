import type { Papel } from './papeis.ts';

/** O que qualquer pessoa vê antes de rasgar. Nunca leva título nem autor. */
export type PacoteFechado = {
  id: string;
  livro: string; // código do livro, sem significado: serve para saber que dois pacotes são do mesmo livro
  resenha: string;
  papel: Papel;
  apelido: string | null;
  doSite: boolean;
};

/** O que só chega ao navegador quando a pessoa começa a rasgar. */
export type LivroRevelado = { titulo: string; autor: string; capa: string | null; amazon: string; afiliado: boolean };

/** Um resultado da busca de livros. */
export type LivroAchado = { titulo: string; autor: string; capa: string | null };

/** Um pedaço da pilha. "depois" é o ponto para pedir a próxima leva, ou null quando acabou. */
export type Leva = { pacotes: PacoteFechado[]; depois: string | null; total: number };
