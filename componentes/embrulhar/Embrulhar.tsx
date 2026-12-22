'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Fechar, Voltar } from '@/componentes/icones';
import { NOMES_PAPEIS, PAPEIS } from '@/lib/papeis';
import { MAX_APELIDO, MAX_RESENHA } from '@/lib/regras';
import type { LivroAchado } from '@/lib/tipos';
import { useAcimaDoTeclado } from '@/lib/teclado';
import { useBusca } from './useBusca';
import { campoIsca, useEnvio } from './useEnvio';
import s from './embrulhar.module.css';

const SUGESTOES: LivroAchado[] = [
  { titulo: 'Quarto de despejo', autor: 'Carolina Maria de Jesus', capa: null },
  { titulo: 'Vidas secas', autor: 'Graciliano Ramos', capa: null },
  { titulo: 'Orgulho e preconceito', autor: 'Jane Austen', capa: null },
  { titulo: 'Memórias póstumas de Brás Cubas', autor: 'Machado de Assis', capa: null },
  { titulo: 'Kindred', autor: 'Octavia E. Butler', capa: null },
];

/** No celular, "Enter" fecha o teclado para a pessoa ver os papéis. */
const fecharTeclado = (e: React.KeyboardEvent<HTMLElement>) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.blur(); } };

/** As três telas: que livro é, a resenha e o papel, e "Tá na pilha!". */
export function Embrulhar() {
  const envio = useEnvio('verde');
  const [passo, setPasso] = useState<1 | 2 | 3>(1);
  const [q, setQ] = useState('');
  const { livros, estado } = useBusca(q);
  const campoResenha = useRef<HTMLTextAreaElement>(null);
  const palco = useRef<HTMLElement>(null);
  useAcimaDoTeclado(palco);
  const cores = PAPEIS[envio.papel];
  const digitou = q.trim().length > 0;
  const lista = digitou ? livros : SUGESTOES;

  useEffect(() => { if (passo === 2) campoResenha.current?.focus({ preventScroll: true }); }, [passo]);

  const escolher = (l: LivroAchado) => { envio.setLivro(l); setPasso(2); };
  const n = envio.resenha.length;

  return (
    <main ref={palco} className={s.palco} data-papel={envio.papel} data-passo={passo} style={{ '--avesso': cores.avesso, '--letra': cores.tinta } as React.CSSProperties}>
      {passo === 1 && (
        <div className={s.um}>
          <Link href="/" aria-label="Fechar" className="rotulo preto quadrado"><Fechar /></Link>
          <section className={s.folha}>
            <h1>Que livro você quer passar pra frente?</h1>
            <label htmlFor="busca">Título ou autor</label>
            <input id="busca" type="search" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" enterKeyHint="search" placeholder="Comece a digitar" maxLength={100} />
            <ul className={s.achados} aria-busy={estado === 'buscando'}>
              {lista.map((l) => (
                <li key={l.titulo + l.autor}><button type="button" onClick={() => escolher(l)}><b>{l.titulo}</b><span>{l.autor || 'Autor não informado'}</span></button></li>
              ))}
              {digitou && q.trim().length >= 2 && estado !== 'buscando' && (
                <li><button type="button" className={s.assim} onClick={() => escolher({ titulo: q.trim(), autor: '', capa: null })}><b>{q.trim()}</b><span>{livros.length ? 'Não é nenhum desses. Usar o que eu digitei' : estado === 'pronta' ? 'Não achei. Usar assim mesmo' : 'Usar assim mesmo'}</span></button></li>
              )}
            </ul>
            <p className="so-leitor" role="status">{estado === 'buscando' ? 'Buscando' : estado === 'pronta' ? `${livros.length} livros encontrados` : ''}</p>
            {estado === 'buscando' && !livros.length && <p className={s.buscando}>Buscando</p>}
          </section>
        </div>
      )}

      {passo === 2 && (
        <form className={s.dois} onSubmit={async (e) => { e.preventDefault(); if (await envio.enviar()) setPasso(3); }}>
          <header>
            <button type="button" className="rotulo preto quadrado" aria-label="Trocar de livro" onClick={() => setPasso(1)}><Voltar /></button>
            <span className={`rotulo ${s.livroEscolhido}`}><i>{envio.livro.titulo}</i>&nbsp;(só você vê)</span>
          </header>
          <div className={s.etiqueta}>
            <label htmlFor="resenha">Conte sem dizer o título</label>
            <textarea id="resenha" ref={campoResenha} maxLength={MAX_RESENHA} value={envio.resenha} onChange={(e) => envio.setResenha(e.target.value)} onKeyDown={fecharTeclado} data-tamanho={n < 46 ? 'g' : n < 70 ? 'm' : 'p'} aria-describedby="nota" enterKeyHint="done" />
            <p id="nota" role="status">{envio.nota}</p>
            <input className={s.apelido} aria-label="Seu apelido, se quiser" placeholder="Seu apelido, se quiser" maxLength={MAX_APELIDO} value={envio.apelido} onChange={(e) => envio.setApelido(e.target.value)} onKeyDown={fecharTeclado} autoComplete="off" enterKeyHint="done" />
            <input {...campoIsca} ref={envio.sobrenome} />
          </div>
          <fieldset className={s.papeis}>
            <legend className="rotulo">Escolha o papel</legend>
            <div className={s.rolos}>
              {NOMES_PAPEIS.map((p) => (
                <button key={p} type="button" aria-label={`Papel ${PAPEIS[p].nome.toLowerCase()}`} aria-pressed={envio.papel === p} onClick={() => envio.setPapel(p)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/papeis/${p}/rolo.webp`} alt="" />
                </button>
              ))}
            </div>
          </fieldset>
          <button type="submit" className={`rotulo preto ${s.deixar}`} disabled={envio.enviando}>{envio.enviando ? 'Embrulhando' : 'Deixar na pilha'}</button>
        </form>
      )}

      {passo === 3 && envio.pronto && (
        <section className={s.tres}>
          <h1><span>Tá na</span><span>pilha!</span></h1>
          <div className={s.pacotinho}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/papeis/${envio.pronto.papel}/livro.webp`} alt="" />
            <span>{envio.pronto.resenha}</span>
          </div>
          <div className={s.acoes}>
            <Link href={`/p/${envio.pronto.id}/contar`} className={`rotulo preto ${s.chamar}`}>Chamar alguém pra rasgar</Link>
            <Link href="/pilha" className={`rotulo ${s.pegar}`}>Pegar um pacote</Link>
          </div>
        </section>
      )}
    </main>
  );
}
