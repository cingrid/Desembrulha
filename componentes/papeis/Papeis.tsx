'use client';
import Link from 'next/link';
import { useMemoria } from '@/lib/memoria';
import { ehPapel, PAPEIS } from '@/lib/papeis';
import s from './papeis.module.css';

const GIROS = [-7, 6, 5, -6, -4, 7];

/** Um pedaço de papel guardado para cada pacote que a pessoa rasgou. Vem da memória do navegador. */
export function Papeis() {
  const memoria = useMemoria();
  const lista = memoria?.rasgados.filter((r) => ehPapel(r.papel)) ?? [];
  return (
    <main className={s.tela}>
      <header>
        <Link href="/" className="rotulo preto marca">embrulho</Link>
        {memoria && <span className={`rotulo amarelo ${s.conta}`}>{lista.length} {lista.length === 1 ? 'papel' : 'papéis'}</span>}
      </header>
      {memoria && lista.length === 0 ? (
        <section className={s.vazio}>
          <h1><span>Nenhum</span> <span>papel ainda</span></h1>
          <p>Cada pacote que você rasga deixa um pedaço de papel aqui, com o nome do livro.</p>
          <Link href="/pilha" className={`rotulo preto ${s.cta}`}>Rasgar um pacote</Link>
        </section>
      ) : (
        <>
          <h1 className={s.titulo}><span>Tudo que você</span> <span>já rasgou</span></h1>
          <ul>
            {lista.map((r, i) => (
              <li key={r.pacote} style={{ '--giro': `${GIROS[i % 6]}deg`, '--letra': PAPEIS[r.papel].tinta } as React.CSSProperties}>
                <Link href={`/p/${r.pacote}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className={s.pedaco} src={`/papeis/${r.papel}/pedaco.webp`} alt="" loading={i > 5 ? 'lazy' : undefined} />
                  <span className={s.avesso} style={{ backgroundImage: `url(/papeis/${r.papel}/avesso.webp)` }}><b data-longo={r.titulo.length > 22 || undefined}>{r.titulo}</b></span>
                </Link>
              </li>
            ))}
          </ul>
          <p className={s.aviso}>Seus papéis ficam só neste aparelho. Se você limpar os dados do navegador, eles somem.</p>
          <Link href="/pilha" className={`rotulo preto ${s.cta}`}>Rasgar mais um</Link>
        </>
      )}
    </main>
  );
}
