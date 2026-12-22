'use client';
import { useState } from 'react';
import type { Papel } from '@/lib/papeis';
import type { LivroRevelado } from '@/lib/tipos';
import { CapaDesenhada, coresDaCapa } from './CapaDesenhada';
import s from './livro.module.css';

/** O livro em três dimensões: capa, contracapa, lombada e folhas. Quem usa decide a pose. */
export function Livro({ livro, papel }: { livro: LivroRevelado; papel: Papel }) {
  const [semCapa, setSemCapa] = useState(false);
  const foto = livro.capa && !semCapa;
  const cores = foto ? { fundo: '#15110F', letra: '#FFF6E4' } : coresDaCapa(livro.titulo, papel);
  return (
    <div className={s.livro} style={{ '--fundo': cores.fundo, '--tinta-capa': cores.letra } as React.CSSProperties} role="img" aria-label={`Capa de ${livro.titulo}${livro.autor ? `, de ${livro.autor}` : ''}`}>
      <div className={s.contracapa} aria-hidden="true"><i style={{ backgroundImage: `url(/papeis/${papel}/amostra.jpg)` }} /><b>me indica<br />um livro</b></div>
      <div className={s.direita} /><div className={s.baixo} /><div className={s.cima} />
      <div className={s.lombada} aria-hidden="true"><span>{livro.titulo}</span></div>
      <div className={s.capa}>
        {foto ? (
          // eslint-disable-next-line @next/next/no-img-element -- a capa vem de outro site, em qualquer proporção
          <img src={livro.capa!} alt="" referrerPolicy="no-referrer" onError={() => setSemCapa(true)} onLoad={(e) => e.currentTarget.naturalWidth < 40 && setSemCapa(true)} />
        ) : (
          <CapaDesenhada titulo={livro.titulo} autor={livro.autor} papel={papel} />
        )}
      </div>
    </div>
  );
}
