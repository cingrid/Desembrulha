'use client';
import { useId, useState } from 'react';
import Link from 'next/link';
import { useBusca } from '@/componentes/embrulhar/useBusca';
import { campoIsca, useEnvio } from '@/componentes/embrulhar/useEnvio';
import { NOMES_PAPEIS, PAPEIS } from '@/lib/papeis';
import { MAX_APELIDO, MAX_RESENHA } from '@/lib/regras';
import { campoNoTopo } from '@/lib/teclado';
import type { LivroAchado } from '@/lib/tipos';
import s from './home.module.css';

export function FormularioHome() {
  const envio = useEnvio('verde');
  const id = useId();
  const [aberta, setAberta] = useState(false);
  const [marcado, setMarcado] = useState(-1);
  const { livros } = useBusca(envio.livro.titulo, aberta);
  const lista = aberta ? livros : [];
  const cores = PAPEIS[envio.papel];
  const mostra = envio.resenha.trim() || 'Sua resenha aparece aqui.';

  const escolher = (l: LivroAchado) => { envio.setLivro(l); setAberta(false); setMarcado(-1); };
  const tecla = (e: React.KeyboardEvent) => {
    if (!lista.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setMarcado((m) => (m + (e.key === 'ArrowDown' ? 1 : -1) + lista.length) % lista.length); }
    if (e.key === 'Enter' && marcado >= 0) { e.preventDefault(); escolher(lista[marcado]); }
    if (e.key === 'Escape') setAberta(false);
  };

  return (
    <form className={s.formulario} onSubmit={(e) => { e.preventDefault(); envio.pronto ? envio.recomecar() : envio.enviar(); }}>
      <div className={s.previa} aria-hidden="true" style={{ '--avesso': cores.avesso, '--letra': cores.tinta } as React.CSSProperties}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {NOMES_PAPEIS.map((p) => <img key={p} src={`/papeis/${p}/livro.webp`} alt="" loading="lazy" style={{ opacity: envio.papel === p ? 1 : 0 }} />)}
        <span data-tamanho={mostra.length < 36 ? 'g' : mostra.length < 70 ? 'm' : 'p'}>{mostra}<small>{envio.apelido.trim() || 'Leitor anônimo'}</small></span>
      </div>

      <div className={s.campos}>
        <div className={s.campoLivro}>
          <label htmlFor={`${id}livro`}>Qual livro você indica?</label>
          <input
            id={`${id}livro`} type="text" role="combobox" aria-expanded={lista.length > 0} aria-controls={`${id}lista`} aria-autocomplete="list"
            aria-activedescendant={marcado >= 0 ? `${id}op${marcado}` : undefined}
            value={envio.livro.titulo} placeholder="Busque pelo título" autoComplete="off" maxLength={200} disabled={!!envio.pronto}
            onChange={(e) => { envio.setLivro({ titulo: e.target.value, autor: '', capa: null }); setAberta(true); setMarcado(-1); }}
            onFocus={(e) => campoNoTopo(e.currentTarget)} onKeyDown={tecla} onBlur={() => setAberta(false)}
          />
          <ul id={`${id}lista`} role="listbox" aria-label="Livros encontrados" hidden={!lista.length}>
            {lista.map((l, i) => (
              <li key={l.titulo + l.autor} id={`${id}op${i}`} role="option" aria-selected={i === marcado} onPointerDown={(e) => { e.preventDefault(); }} onClick={() => escolher(l)}>
                <b>{l.titulo}</b><span>{l.autor}</span>
              </li>
            ))}
          </ul>
          <small>{envio.livro.autor ? `${envio.livro.autor}. ` : ''}Só aparece depois que alguém rasgar.</small>
        </div>

        <div>
          <label htmlFor={`${id}resenha`}>Sua resenha, sem dizer o título</label>
          <textarea id={`${id}resenha`} rows={3} maxLength={MAX_RESENHA} value={envio.resenha} placeholder="Convença alguém em uma frase" disabled={!!envio.pronto} aria-describedby={`${id}nota`} onChange={(e) => envio.setResenha(e.target.value)} />
          <small id={`${id}nota`} role="status">{envio.pronto ? 'Seu pacote já está no site.' : envio.nota}</small>
        </div>

        <fieldset>
          <legend>Papel: {cores.nome.toLowerCase()}</legend>
          <div className={s.amostras}>
            {NOMES_PAPEIS.map((p) => (
              <button key={p} type="button" aria-label={`Papel ${PAPEIS[p].nome.toLowerCase()}`} aria-pressed={envio.papel === p} disabled={!!envio.pronto} onClick={() => envio.setPapel(p)} style={{ background: PAPEIS[p].avesso }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/papeis/${p}/amostra.jpg`} alt="" loading="lazy" />
              </button>
            ))}
          </div>
        </fieldset>

        <div>
          <label htmlFor={`${id}apelido`}>Seu apelido (opcional)</label>
          <input id={`${id}apelido`} className={s.apelido} type="text" maxLength={MAX_APELIDO} value={envio.apelido} placeholder="@seuperfil" autoComplete="off" disabled={!!envio.pronto} onChange={(e) => envio.setApelido(e.target.value)} />
        </div>
        <input {...campoIsca} ref={envio.sobrenome} />

        {envio.pronto ? (
          <>
            <p className={s.feito}>Livro embrulhado!</p>
            <Link href={`/p/${envio.pronto.id}/contar`} className={`rotulo azul ${s.chamar}`}>Postar no Twitter</Link>
            <button type="submit" className={`rotulo ${s.outro}`}>Indicar outro livro</button>
          </>
        ) : (
          <button type="submit" className={`rotulo preto ${s.deixar}`} disabled={envio.enviando}>{envio.enviando ? 'Embrulhando' : 'Embrulhar o livro'}</button>
        )}
      </div>
    </form>
  );
}
