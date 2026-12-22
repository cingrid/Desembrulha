'use client';
import { Marca } from '@/componentes/Marca';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useMemoria } from '@/lib/memoria';
import { PAPEIS } from '@/lib/papeis';
import { novaSemente, numero, pedirLeva } from '@/lib/pedirLeva';
import type { PacoteFechado } from '@/lib/tipos';
import s from './mural.module.css';

const GIROS = [-2.4, 1.7, -1.1, 2.6, -1.9, 1.3, 2.1, -2.8];
type Parede = { semente: string; pacotes: PacoteFechado[]; depois: string | null; total: number; altura: number };
// Fica na memória enquanto a pessoa navega: ela abre um pacote, volta, e a parede está no mesmo lugar.
let guardada: Parede | null = null;

/** A parede com todos os pacotes. Carrega aos poucos, conforme a pessoa desce. */
export function Mural() {
  const memoria = useMemoria();
  const [parede, setParede] = useState<Parede | null>(null);
  const [erro, setErro] = useState(false);
  const buscando = useRef(false);
  const fundo = useRef<HTMLDivElement>(null);

  const buscar = useCallback(async () => {
    const antes = guardada;
    if (buscando.current || (antes && antes.depois === null)) return;
    buscando.current = true; setErro(false);
    try {
      const semente = antes?.semente ?? novaSemente();
      const leva = await pedirLeva(semente, antes?.depois ?? null, 24);
      guardada = { semente, pacotes: [...(antes?.pacotes ?? []), ...leva.pacotes], depois: leva.depois, total: leva.total || antes?.total || 0, altura: antes?.altura ?? 0 };
      setParede(guardada);
    } catch {
      setErro(true);
    } finally {
      buscando.current = false;
    }
  }, []);

  useEffect(() => {
    if (!guardada) { buscar(); return; }
    setParede(guardada);
    // Espera a parede existir na página antes de descer até onde a pessoa estava.
    const y = guardada.altura;
    let vezes = 0, q = requestAnimationFrame(function descer() { scrollTo(0, y); if (++vezes < 6 && Math.abs(scrollY - y) > 4) q = requestAnimationFrame(descer); });
    return () => cancelAnimationFrame(q);
  }, [buscar]);

  useEffect(() => {
    if (!parede || parede.depois === null || erro) return;
    const olho = new IntersectionObserver((v) => { if (v[0].isIntersecting) buscar(); }, { rootMargin: '1400px' });
    olho.observe(fundo.current!);
    return () => olho.disconnect();
  }, [parede, erro, buscar]);

  const rasgados = new Set(memoria?.rasgados.map((r) => r.pacote));
  return (
    <div className={s.mural}>
      <header className={s.topo}>
        <Marca />
        <nav><Link href="/papeis" className="rotulo topo-link computador">Meus livros</Link><Link href="/embrulhar" className="rotulo topo-link">Indicar um livro</Link></nav>
      </header>
      <main>
        <div className={s.titulo}>
          <h1><span>Livros</span> <span>secretos</span></h1>
          <p className={`rotulo amarelo ${s.conta}`} role="status">{parede ? `${numero(parede.total)} ${parede.total === 1 ? 'livro para descobrir' : 'livros para descobrir'}` : 'Contando os livros'}</p>
        </div>
        <ul className={s.parede}>
          {parede?.pacotes.map((p, i) => (
            <li key={p.id}>
              <Link href={`/p/${p.id}`} prefetch={false} onClick={() => { if (guardada) guardada.altura = scrollY; }} style={{ '--giro': `${GIROS[i % GIROS.length]}deg`, '--avesso': PAPEIS[p.papel].avesso, '--letra': PAPEIS[p.papel].tinta } as React.CSSProperties}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/papeis/${p.papel}/livro.webp`} alt="" width="620" height="880" loading="lazy" decoding="async" />
                <span data-tamanho={p.resenha.length <= 45 ? 'g' : p.resenha.length <= 75 ? 'm' : 'p'}>{p.resenha}</span>
                {rasgados.has(p.id) && <small className="rotulo amarelo">Você já rasgou</small>}
              </Link>
            </li>
          ))}
        </ul>
        <div ref={fundo} className={s.fundo}>
          {erro ? <button type="button" className="rotulo" onClick={buscar}>Não carregou. Tentar de novo</button> : parede?.depois === null ? <p>Estes são todos os pacotes.</p> : <p>Trazendo mais pacotes</p>}
        </div>
      </main>
      <Link href="/pilha" className={`rotulo amarelo ${s.qualquer}`}>Sortear um pacote</Link>
    </div>
  );
}
