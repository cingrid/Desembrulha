import type { Leva } from './tipos';

export const novaSemente = () => Math.random().toString(36).slice(2, 10);

export async function pedirLeva(semente: string, depois: string | null, quantos: number): Promise<Leva> {
  const r = await fetch(`/api/pilha?${new URLSearchParams({ semente, depois: depois ?? '', quantos: String(quantos) })}`);
  if (!r.ok) throw new Error('Os pacotes não carregaram.');
  return r.json();
}

export const numero = (n: number) => n.toLocaleString('pt-BR');
