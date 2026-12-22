'use client';
import { useEffect, useState } from 'react';
import type { LivroAchado } from '@/lib/tipos';

type Resposta = { livros: LivroAchado[]; estado: 'parada' | 'buscando' | 'pronta' };

/** Busca enquanto a pessoa digita, esperando uma pausa curta para não pedir a cada letra. */
export function useBusca(texto: string, ligada = true): Resposta {
  const [r, setR] = useState<Resposta>({ livros: [], estado: 'parada' });
  const q = texto.trim();
  useEffect(() => {
    if (!ligada || q.length < 3) { setR({ livros: [], estado: 'parada' }); return; }
    const parar = new AbortController();
    setR((a) => ({ ...a, estado: 'buscando' }));
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/livros?q=${encodeURIComponent(q)}`, { signal: parar.signal });
        const { livros = [] } = res.ok ? await res.json() : {};
        setR({ livros, estado: 'pronta' });
      } catch {
        if (!parar.signal.aborted) setR({ livros: [], estado: 'pronta' });
      }
    }, 300);
    return () => { clearTimeout(t); parar.abort(); };
  }, [q, ligada]);
  return r;
}
