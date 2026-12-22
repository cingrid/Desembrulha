'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Voltar } from '@/componentes/icones';
import { FRASES, type Card } from '@/lib/frases';
import { useMemoria } from '@/lib/memoria';
import { arroba } from '@/lib/regras';
import type { PacoteFechado } from '@/lib/tipos';
import s from './contar.module.css';

async function copiarTexto(t: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(t); return true; } catch { /* navegador sem permissão: tenta do jeito antigo */ }
  const campo = document.createElement('textarea');
  campo.value = t; campo.style.cssText = 'position:fixed;opacity:0';
  document.body.append(campo); campo.select();
  try { return document.execCommand('copy'); } catch { return false; } finally { campo.remove(); }
}

export function Contar({ pacote }: { pacote: PacoteFechado }) {
  const memoria = useMemoria();
  const meu = memoria?.meus.includes(pacote.id) ?? false;
  const cards: Card[] = meu ? ['embrulhei', 'segredo'] : ['segredo', 'desconhecido', 'escuro'];
  const [escolhido, setEscolhido] = useState<Card | null>(null);
  const [copia, setCopia] = useState('');
  const [origem, setOrigem] = useState('');
  const relogio = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => { setOrigem(location.origin); return () => clearTimeout(relogio.current); }, []);

  const card = escolhido && cards.includes(escolhido) ? escolhido : cards[0];
  // O nome só vai no convite quando a pessoa usou um @ como apelido.
  const por = memoria?.apelido.startsWith('@') ? arroba(memoria.apelido) : null;
  const link = `${origem}/p/${pacote.id}?c=${card}${por ? `&por=${por}` : ''}`;
  const texto = FRASES[card].post(pacote.resenha);
  const twitter = `https://twitter.com/intent/tweet?text=${encodeURIComponent(texto)}&url=${encodeURIComponent(link)}`;

  const copiar = async () => {
    setCopia((await copiarTexto(`${texto} ${link}`)) ? 'Copiado' : 'Não deu');
    clearTimeout(relogio.current); relogio.current = setTimeout(() => setCopia(''), 2200);
  };

  return (
    <main className={s.tela}>
      <div className={s.borda} />
      <Link href={meu ? '/pilha' : `/p/${pacote.id}`} aria-label="Voltar" className={`rotulo preto quadrado ${s.voltar}`}><Voltar /></Link>
      <div className={s.corpo}>
        <h1><span>Poste sem</span> <span>dar spoiler</span></h1>
        <div className={s.card}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {cards.map((c) => <img key={c} src={`/cards/${c}.jpg`} alt="" width="1200" height="628" style={{ opacity: c === card ? 1 : 0 }} />)}
        </div>
        <div className={s.lado}>
          <div className={s.frases} role="group" aria-label="Escolha a frase">
            {cards.map((c) => <button key={c} type="button" aria-pressed={c === card} onClick={() => { setEscolhido(c); setCopia(''); }}>{FRASES[c].frase}</button>)}
          </div>
          <p>O título não aparece no post. Quem clicar recebe o mesmo pacote, fechado.</p>
          <div className={s.acoes}>
            <a href={twitter} target="_blank" rel="noopener" className={`rotulo azul ${s.postar}`}>Postar no Twitter</a>
            <button type="button" className={`rotulo ${s.copiar}`} onClick={copiar}>{copia || 'Copiar'}</button>
          </div>
          <p className="so-leitor" role="status">{copia}</p>
        </div>
      </div>
    </main>
  );
}
