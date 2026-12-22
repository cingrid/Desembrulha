import { Marca } from '@/componentes/Marca';
import Link from 'next/link';
import { FormularioHome } from '@/componentes/home/FormularioHome';
import { vitrine } from '@/lib/pacotes';
import { PAPEIS, type Papel } from '@/lib/papeis';
import type { PacoteFechado } from '@/lib/tipos';
import s from '@/componentes/home/home.module.css';

// A home é a mesma para todo mundo e se refaz a cada minuto. Se muita gente entrar ao mesmo tempo, o banco não sente.
export const revalidate = 60;

const GIRO: Record<Papel, number> = { esquilos: -2.5, verde: 1.8, marmore: -1.2, ornamental: 2.4, listrado: -2, floral: 1.4 };
const CHAMADA = 'Cada pacote é um livro que alguém indicou. Leia a resenha e rasgue para descobrir qual é.';

export default async function Home() {
  const pacotes: PacoteFechado[] = await vitrine().catch((e) => { console.error('A vitrine não carregou:', e.message); return []; });
  return (
    <div className={s.home}>
      <header className={s.topo}>
        <Marca link={false} />
        <nav><Link href="/papeis" className="rotulo topo-link computador">Meus livros</Link><a href="#embrulhar" className="rotulo topo-link">Indicar um livro</a></nav>
      </header>

      <main>
        <section className={s.abertura}>
          <picture>
            <source media="(max-width: 560px), (max-width: 760px) and (max-aspect-ratio: 1/1)" srcSet="/home/topo-celular.webp" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/home/topo.webp" alt="" fetchPriority="high" />
          </picture>
          <h1 aria-label="Tem um livro aqui dentro">
            <span className="computador" aria-hidden="true"><b>Tem um livro</b><b>aqui dentro</b></span>
            <span className="celular" aria-hidden="true"><b>Tem um</b><b>livro aqui</b><b>dentro</b></span>
          </h1>
          <div className={s.chamada}>
            <Link href="/pilha" className={`rotulo preto ${s.rasgar}`}>Rasgar um pacote</Link>
            <p>{CHAMADA}</p>
          </div>
        </section>

        <section className={`${s.faixa} ${s.qual}`}>
          <h2 aria-label="Escolha um pacote"><span className="computador" aria-hidden="true">Escolha um pacote</span><span className="celular" aria-hidden="true"><b>Escolha</b><b>um pacote</b></span></h2>
          <div className={s.grade}>
            {pacotes.map((p) => (
              <Link key={p.id} href={`/p/${p.id}`} className={s.pacote} style={{ '--giro': `${GIRO[p.papel]}deg`, '--avesso': PAPEIS[p.papel].avesso, '--letra': PAPEIS[p.papel].tinta } as React.CSSProperties}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/papeis/${p.papel}/livro.webp`} alt="" width="620" height="880" loading="lazy" />
                <span data-longo={p.resenha.length > 70 || undefined}>{p.resenha}</span>
              </Link>
            ))}
          </div>
          <Link href="/mural" className={`rotulo preto ${s.verPilha}`}>Ver todos os pacotes</Link>
        </section>

        <section id="embrulhar" className={s.embrulhe}>
          <div className={s.borda} style={{ backgroundImage: 'url(/home/borda-listrado.webp)' }} />
          <div className={s.faixa}>
            <h2 aria-label="Indique um livro"><span className="computador" aria-hidden="true">Indique um livro</span><span className="celular" aria-hidden="true"><b>Indique</b><b>um livro</b></span></h2>
            <FormularioHome />
          </div>
        </section>

        <section className={s.conte}>
          <div className={s.faixa}>
            <div>
              <h2><span>Poste sem</span> <span>dar spoiler</span></h2>
              <p>Rasgou? Poste no Twitter sem revelar o título. Quem clicar recebe o mesmo pacote, ainda fechado.</p>
            </div>
            <div className={s.cards}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/cards/desconhecido.jpg" alt="Um desconhecido escolheu meu livro. E o seu?" width="1200" height="628" loading="lazy" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/cards/segredo.jpg" alt="Eu já sei que livro é esse. Você não." width="1200" height="628" loading="lazy" />
            </div>
          </div>
        </section>
      </main>

      <footer className={s.rodape}>
        <div className={s.borda} style={{ backgroundImage: 'url(/home/borda-verde.webp)' }} />
        <div className={s.faixa}>
          <div className={s.regras}>
            <p>Não diga o título. Não ofenda ninguém. Só indique livro que você leu.</p>
            <div>
              <p>{process.env.AMAZON_TAG ? 'Os botões de compra levam para a Amazon com link de afiliado. Se você comprar, o site ganha uma comissão. Como um Associado Amazon, ganho com compras qualificadas.' : 'Os botões de compra levam para a Amazon.'}</p>
              <p className="celular"><Link href="/papeis">Ver meus livros</Link></p>
            </div>
          </div>
          <p className={s.assinatura} aria-hidden="true"><span>me indica</span> <span>um livro</span></p>
        </div>
      </footer>
    </div>
  );
}
