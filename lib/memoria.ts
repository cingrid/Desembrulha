'use client';
// O que o site lembra sobre a pessoa fica só no navegador dela. Não existe cadastro.
import { useSyncExternalStore } from 'react';
import type { Papel } from './papeis';

export type Rasgado = { pacote: string; livro: string; papel: Papel; titulo: string; autor: string };
export type Memoria = { rasgados: Rasgado[]; lidos: string[]; meus: string[]; apelido: string; mudo: boolean };

const CHAVE = 'meindicaumlivro:v1';
const VAZIA: Memoria = { rasgados: [], lidos: [], meus: [], apelido: '', mudo: false };
let atual: Memoria | null = null;
const ouvintes = new Set<() => void>();

function ler(): Memoria {
  if (atual) return atual;
  try {
    const v = JSON.parse(localStorage.getItem(CHAVE) ?? '{}');
    atual = {
      rasgados: Array.isArray(v.rasgados) ? v.rasgados : [],
      lidos: Array.isArray(v.lidos) ? v.lidos : [],
      meus: Array.isArray(v.meus) ? v.meus : [],
      apelido: typeof v.apelido === 'string' ? v.apelido : '',
      mudo: v.mudo === true,
    };
  } catch {
    atual = VAZIA; // navegação privada ou dado estragado: o site funciona, só não lembra
  }
  return atual;
}
function mudar(parte: Partial<Memoria>) {
  atual = { ...ler(), ...parte };
  try { localStorage.setItem(CHAVE, JSON.stringify(atual)); } catch { /* sem espaço ou bloqueado */ }
  ouvintes.forEach((f) => f());
}
function assinar(f: () => void) {
  const outraAba = (e: StorageEvent) => { if (e.key === CHAVE) { atual = null; f(); } };
  ouvintes.add(f); window.addEventListener('storage', outraAba);
  return () => { ouvintes.delete(f); window.removeEventListener('storage', outraAba); };
}

/** null enquanto a página ainda está sendo montada no servidor. */
export const useMemoria = (): Memoria | null => useSyncExternalStore(assinar, ler, () => null);
export const lembrar = ler;

export function guardarRasgado(r: Rasgado) {
  const m = ler();
  if (!m.rasgados.some((x) => x.pacote === r.pacote)) mudar({ rasgados: [r, ...m.rasgados] });
}
export function alternarLido(livro: string) {
  const { lidos } = ler();
  mudar({ lidos: lidos.includes(livro) ? lidos.filter((x) => x !== livro) : [...lidos, livro] });
}
export function guardarMeu(pacote: string, apelido: string) {
  mudar({ meus: [pacote, ...ler().meus], apelido });
}
export const alternarSom = () => mudar({ mudo: !ler().mudo });
