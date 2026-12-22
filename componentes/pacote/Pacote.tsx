'use client';
import { memo, useCallback, useEffect, useRef, useState, type PointerEvent as Ponteiro, type ReactNode } from 'react';
import Link from 'next/link';
import { Livro } from '@/componentes/livro/Livro';
import { Seta } from '@/componentes/icones';
import { carregarImagem, Papel } from '@/componentes/rasgo/papel';
import { som } from '@/componentes/rasgo/som';
import { alternarLido, alternarSom, guardarRasgado, useMemoria } from '@/lib/memoria';
import { PAPEIS } from '@/lib/papeis';
import type { LivroRevelado, PacoteFechado } from '@/lib/tipos';
import { Denuncia } from './Denuncia';
import s from './pacote.module.css';

/** fechado → rasgando (cada puxada solta uma tira) → aberto (o papel explode e o livro salta) */
export type Momento = 'fechado' | 'rasgando' | 'aberto';
const TIRAS = 3;

type Props = {
  pacote: PacoteFechado;
  ativo?: boolean;
  jaAberto?: boolean;
  topo?: ReactNode; // faixa do convite, quando a pessoa chega por um link
  pe?: ReactNode;
  aoMudar?: (m: Momento) => void;
  aoArrastar?: (dy: number, fase: 'move' | 'fim') => void; // arrasto para cima e para baixo, usado pela pilha
  aoPedirOutro?: () => void;
};

/** O pulo do livro. Os tempos combinam com a câmera lenta da explosão. */
const DURA = 1350;
const PULO = (pose: string, fim: string): Keyframe[] => [
  { transform: pose, easing: 'cubic-bezier(.45,0,.7,.8)' },
  { transform: 'translate3d(0, -4%, 0) rotateZ(-14deg) rotateX(-8deg) rotateY(-180deg) scale(1.34)', offset: 0.14, easing: 'cubic-bezier(.2,.4,.3,1)' },
  { transform: 'translate3d(0, -5%, 0) rotateZ(-13deg) rotateX(-6deg) rotateY(-332deg) scale(1.66)', offset: 0.3, easing: 'linear' },
  { transform: 'translate3d(0, -6%, 0) rotateZ(-10deg) rotateX(-3deg) rotateY(-349deg) scale(1.78)', offset: 0.52, easing: 'cubic-bezier(.5,0,.7,1)' },
  { transform: 'translate3d(0, 2%, 0) rotateZ(-3deg) rotateX(14deg) rotateY(-385deg) scale(.93)', offset: 0.75, easing: 'ease-out' },
  { transform: 'translate3d(0, -1.5%, 0) rotateZ(-7.5deg) rotateX(6deg) rotateY(-373deg) scale(1.045)', offset: 0.88, easing: 'ease-in-out' },
  { transform: fim.replace(/rotateY\((-?[\d.]+)deg\)/, (_, g) => `rotateY(${+g - 360}deg)`) },
];

const semMovimento = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const vibrar = (ms: number | number[]) => { try { navigator.vibrate?.(ms); } catch { /* aparelho sem vibração */ } };

async function buscarLivro(id: string): Promise<LivroRevelado> {
  const r = await fetch(`/api/pacotes/${id}/livro`).catch(() => { throw new Error('Sem conexão. Tente de novo.'); });
  if (!r.ok) throw new Error(r.status === 404 ? 'Este pacote não está mais no site.' : 'Não deu para abrir. Tente de novo.');
  const livro: LivroRevelado = await r.json();
  if (livro.capa) new Image().src = livro.capa;
  return livro;
}

export const Pacote = memo(function Pacote({ pacote, ativo = true, jaAberto = false, topo, pe, aoMudar, aoArrastar, aoPedirOutro }: Props) {
  const cores = PAPEIS[pacote.papel];
  const memoria = useMemoria();
  const [momento, setMomento] = useState<Momento>(jaAberto ? 'aberto' : 'fechado');
  const [livro, setLivro] = useState<LivroRevelado | null>(null);
  const [aviso, setAviso] = useState('');
  const [folhaPronta, setFolhaPronta] = useState(false);
  const [tiras, setTiras] = useState(0);
  const [voando, setVoando] = useState(false); // o papel está explodindo

  const palco = useRef<HTMLDivElement>(null);
  const vaga = useRef<HTMLDivElement>(null);
  const vagaSobra = useRef<HTMLDivElement>(null);
  const caixaLivro = useRef<HTMLDivElement>(null);
  const papel = useRef<Papel | null>(null);
  const pedido = useRef<Promise<LivroRevelado> | null>(null);
  const momentoRef = useRef(momento);
  const ocupado = useRef(false);
  const sombra = useRef<HTMLDivElement>(null);

  const mudar = useCallback((m: Momento) => { if (momentoRef.current === m) return; momentoRef.current = m; setMomento(m); aoMudar?.(m); }, [aoMudar]);
  const mudarRef = useRef(mudar); mudarRef.current = mudar;

  // O título só é pedido ao servidor quando este pacote é o que está na frente da pessoa.
  const pedirLivro = useCallback(() => {
    pedido.current ??= buscarLivro(pacote.id).then((l) => { setLivro(l); return l; }).catch((e) => { pedido.current = null; throw e; });
    return pedido.current;
  }, [pacote.id]);

  useEffect(() => {
    if (!ativo) return;
    const t = setTimeout(() => { pedirLivro().catch((e) => jaAberto && setAviso(e.message)); }, jaAberto ? 0 : 500);
    return () => clearTimeout(t);
  }, [ativo, jaAberto, pedirLivro]);

  // Monta a folha que rasga.
  useEffect(() => {
    const el = palco.current!;
    let vivo = true;
    let folha: Papel | null = null;
    let olho: ResizeObserver | null = null;
    const canvas = document.createElement('canvas'), sobra = document.createElement('canvas');
    canvas.className = sobra.className = s.tela;
    const largo = el.clientWidth > el.clientHeight;
    Promise.all([carregarImagem(`/papeis/${pacote.papel}/${largo ? 'pacote-largo' : 'pacote'}.webp`), carregarImagem('/textura/dobras.jpg')])
      .then(([imagem, dobras]) => {
        if (!vivo) return;
        folha = new Papel(canvas, sobra, pacote.id, PAPEIS[pacote.papel].avesso, imagem, dobras, som);
        const medir = () => {
          if (ocupado.current) return;
          folha!.medir(el.clientWidth, el.clientHeight);
          if (momentoRef.current === 'aberto') folha!.restos();
          else if (momentoRef.current === 'rasgando' && !folha!.tiras) { setTiras(0); mudarRef.current('fechado'); }
        };
        medir();
        olho = new ResizeObserver(medir); olho.observe(el);
        vaga.current!.replaceChildren(canvas); vagaSobra.current!.replaceChildren(sobra);
        papel.current = folha;
        setFolhaPronta(true);
        canvas.addEventListener('webglcontextlost', () => { if (vivo) { papel.current = null; setFolhaPronta(false); } });
      })
      .catch((e) => console.warn('O papel vai abrir sem a animação do rasgo:', e.message));
    return () => { vivo = false; olho?.disconnect(); papel.current = null; folha?.soltarMemoria(); };
  }, [pacote.id, pacote.papel]);

  useEffect(() => { som.mudo = memoria?.mudo ?? false; }, [memoria?.mudo]);

  const revelar = useCallback((l: LivroRevelado) => {
    mudar('aberto');
    guardarRasgado({ pacote: pacote.id, livro: pacote.livro, papel: pacote.papel, titulo: l.titulo, autor: l.autor });
  }, [mudar, pacote]);

  /** O fim: o papel treme, explode em volta do livro, e o livro pula girando. */
  const explodir = useCallback(async () => {
    if (ocupado.current || momentoRef.current === 'aberto') return;
    ocupado.current = true; setAviso('');
    try {
      const l = await pedirLivro();
      const folha = papel.current;
      if (!folha || semMovimento()) { revelar(l); folha?.restos(); return; }
      if (momentoRef.current === 'fechado') mudar('rasgando');
      som.explodir(); vibrar([12, 30, 12, 30, 45]);
      const estilo = getComputedStyle(palco.current!), pose = estilo.getPropertyValue('--pose-rasgo'), fim = estilo.getPropertyValue('--pose-aberto');
      const tremida = [{ transform: 'none' }, { transform: 'scale(1.012) rotate(.5deg)' }, { transform: 'scale(1.03) rotate(-.7deg)' }, { transform: 'scale(1.045) rotate(.6deg)' }];
      await vaga.current!.animate(tremida, { duration: 110 }).finished.catch(() => {});
      setVoando(true);
      const saltar = () => {
        revelar(l);
        caixaLivro.current?.animate(PULO(pose, fim), { duration: DURA });
        sombra.current?.animate([{ opacity: 0, transform: 'scale(.9)' }, { opacity: 0.25, transform: 'translateY(9%) scale(1.3)', offset: 0.35 }, { opacity: 0.35, transform: 'translateY(7%) scale(1.25)', offset: 0.5 }, { opacity: 1, transform: 'none', offset: 0.76 }, { opacity: 1, transform: 'none' }], { duration: DURA });
        setTimeout(() => { som.pousar(); vibrar(30); }, DURA * 0.75);
      };
      await folha.explodir(saltar);
    } catch (e) {
      setAviso(e instanceof Error ? e.message : 'Não deu para abrir. Tente de novo.');
    } finally {
      ocupado.current = false; setVoando(false);
    }
  }, [mudar, pedirLivro, revelar]);

  const contarTira = useCallback((saiu: boolean) => {
    const folha = papel.current;
    if (!folha) return;
    setTiras(folha.tiras);
    if (saiu) vibrar(22);
    if (!folha.tiras && !gesto.current) mudar('fechado');
    if (folha.tiras >= TIRAS) explodir();
  }, [explodir, mudar]);

  /** Uma tira por clique, para quem usa o botão ou o teclado. */
  const rasgarSozinho = useCallback(async () => {
    if (ocupado.current || momentoRef.current === 'aberto') return;
    som.acordar(); pedirLivro().catch(() => {});
    const folha = papel.current;
    if (!folha || semMovimento() || folha.tiras >= TIRAS) return explodir();
    if (automatico.current) { naFila.current = Math.min(naFila.current + 1, TIRAS); return; } // clicou de novo antes da tira sair
    if (!folha.cabeMais || gesto.current) return;
    automatico.current = true; mudar('rasgando');
    const saiu = await folha.rasgarSozinho();
    automatico.current = false; contarTira(saiu);
    if (naFila.current > 0 && saiu && folha.tiras < TIRAS) { naFila.current--; deNovo.current(); } else naFila.current = 0;
  }, [contarTira, explodir, mudar, pedirLivro]);
  const automatico = useRef(false), naFila = useRef(0);
  const deNovo = useRef(rasgarSozinho); deNovo.current = rasgarSozinho;

  // ---------------------------------------------------------------- arrasto
  const gesto = useRef<{ id: number; x: number; y: number; eixo: '' | 'rasgo' | 'pilha'; naPonta: boolean; marca: number; ux: number; uy: number; quando: number; vel: number } | null>(null);
  const engolirClique = useRef(false);

  const aoDescer = (e: Ponteiro) => {
    engolirClique.current = false;
    if (e.button !== 0 || !e.isPrimary || ocupado.current || automatico.current || momentoRef.current === 'aberto' || (e.target as Element).closest('dialog')) return;
    const caixa = palco.current!.getBoundingClientRect();
    const naPonta = papel.current?.naPonta(e.clientX - caixa.left, e.clientY - caixa.top) ?? false;
    gesto.current = { id: e.pointerId, x: e.clientX, y: e.clientY, eixo: '', naPonta, marca: 0, ux: e.clientX, uy: e.clientY, quando: e.timeStamp, vel: 0 };
    som.acordar();
  };
  const aoMover = (e: Ponteiro) => {
    const g = gesto.current;
    if (!g || g.id !== e.pointerId) return;
    const dx = e.clientX - g.x, dy = e.clientY - g.y;
    const folha = papel.current, caixa = palco.current!.getBoundingClientRect();
    if (!g.eixo) {
      if (Math.hypot(dx, dy) < (g.naPonta ? 13 : 9)) return;
      // Na pilha, para cima e para baixo troca de pacote. Depois da primeira tira, qualquer direção rasga.
      const deLado = Math.abs(dx) * (g.naPonta ? 2.4 : 1.1) > Math.abs(dy);
      if (folha && (momentoRef.current === 'rasgando' || !aoArrastar || deLado)) {
        if (!folha.cabeMais) { gesto.current = null; return; }
        // A ponta levantada só rasga para dentro da folha.
        const ponta = g.naPonta && dx < 0;
        g.eixo = 'rasgo'; folha.comecar(g.x - caixa.left, g.y - caixa.top, dx, dy, ponta);
        pedirLivro().catch(() => {});
        mudar('rasgando');
      } else g.eixo = 'pilha';
      palco.current!.setPointerCapture(e.pointerId);
      engolirClique.current = true;
    }
    if (g.eixo === 'pilha') return aoArrastar?.(dy, 'move');
    folha?.puxar(e.clientX - caixa.left, e.clientY - caixa.top);
    const passou = Math.hypot(e.clientX - g.ux, e.clientY - g.uy), ms = e.timeStamp - g.quando;
    if (ms > 0) { g.vel = 0.6 * g.vel + 0.4 * (passou / ms); g.ux = e.clientX; g.uy = e.clientY; g.quando = e.timeStamp; }
    g.marca += passou;
    if (g.marca > 24) { g.marca = 0; vibrar(7); }
  };
  const aoSoltar = async (e: Ponteiro) => {
    const g = gesto.current;
    if (!g || g.id !== e.pointerId) return;
    gesto.current = null;
    if (g.eixo === 'pilha') return aoArrastar?.(e.type === 'pointercancel' ? 0 : e.clientY - g.y, 'fim');
    if (g.eixo === 'rasgo' && papel.current) contarTira(await papel.current.soltar(e.timeStamp - g.quando > 90 ? 0 : g.vel));
  };

  const n = pacote.resenha.length;
  const conhecido = memoria && momento !== 'aberto' && (memoria.rasgados.some((r) => r.livro === pacote.livro) || memoria.lidos.includes(pacote.livro));
  const lido = memoria?.lidos.includes(pacote.livro) ?? false;
  const deQuem = pacote.doSite ? 'Resenha do site' : `Resenha de ${pacote.apelido || 'um leitor anônimo'}`;
  const fechado = momento === 'fechado';

  return (
    <div
      ref={palco} className={s.palco} data-momento={momento} data-papel={pacote.papel} data-parado={jaAberto || undefined} data-topo={topo ? '' : undefined}
      style={{ '--avesso': cores.avesso, '--letra': cores.tinta } as React.CSSProperties}
      onPointerDown={aoDescer} onPointerMove={aoMover} onPointerUp={aoSoltar} onPointerCancel={aoSoltar}
      onClickCapture={(e) => { if (engolirClique.current) { e.preventDefault(); e.stopPropagation(); engolirClique.current = false; } }}
      onDragStart={(e) => e.preventDefault()}
    >
      {momento === 'aberto' && <h1 className={s.eraEsse}>O livro é este!</h1>}
      {momento === 'aberto' && livro && <p className={s.qual} aria-hidden="true">{livro.titulo}{livro.autor && <span>{livro.autor}</span>}</p>}
      {!folhaPronta && momento !== 'aberto' && <div className={s.fundo} />}
      <div ref={vagaSobra} className={s.vaga} />
      <div ref={vaga} className={s.vaga} data-voando={voando || undefined} />
      <div className={s.livro}>
        <div ref={sombra} className={s.sombra} />
        <div ref={caixaLivro} className={s.pose}>{livro && momento !== 'fechado' && <Livro livro={livro} papel={pacote.papel} />}</div>
      </div>
      <p className="so-leitor" role="status">{momento === 'aberto' && livro ? `Era ${livro.titulo}${livro.autor ? `, de ${livro.autor}` : ''}.` : ''}</p>

      {momento !== 'aberto' && (
        <div className={s.frente} data-fechado={fechado || undefined} inert={!fechado}>
          {topo}
          <div className={s.etiqueta} data-tamanho={n <= 34 ? 'g' : n <= 70 ? 'm' : n <= 90 ? 'p' : 'pp'}>
            {conhecido && <span className={s.marca}>{lido ? 'Você já leu este livro' : 'Você já descobriu este livro'}</span>}
            <h1>{pacote.resenha}</h1>
            <div className={s.autoria}>{deQuem} <Denuncia pacote={pacote.id} /></div>
          </div>
          <button type="button" className={`rotulo preto ${s.rasgue}`} onClick={rasgarSozinho}>Rasgue <Seta /></button>
          {pe}
        </div>
      )}

      {momento === 'rasgando' && !voando && (
        <div className={s.meio}>
          {(aviso || tiras > 0) && <p key={aviso || tiras} className={s.vai}>{aviso || (tiras === 1 ? 'Isso, vai!' : 'Mais um!')}</p>}
          <button type="button" className={`rotulo preto ${s.arrancar}`} onClick={rasgarSozinho}>{aviso ? 'Tentar de novo' : 'Rasgar mais'}</button>
        </div>
      )}
      {momento === 'rasgando' && <button type="button" className={`rotulo topo-link ${s.som}`} aria-pressed={!memoria?.mudo} onClick={alternarSom}>{memoria?.mudo ? 'Sem som' : 'Com som'}</button>}

      {momento === 'aberto' && (
        <div className={s.fim}>
          {aviso && !livro && <p className={s.vai}>{aviso}</p>}
          {livro && (
            <div className={s.linha}>
              <a className={`rotulo preto ${s.comprar}`} href={livro.amazon} target="_blank" rel="sponsored noopener">Comprar na Amazon{livro.afiliado && <small>link de afiliado: o site ganha comissão</small>}</a>
              <button type="button" className={`rotulo ${s.jaLi}`} aria-pressed={lido} onClick={() => alternarLido(pacote.livro)}>{lido ? 'Lido ✓' : 'Já li'}</button>
            </div>
          )}
          <div className={s.linha}>
            <Link className={`rotulo amarelo ${s.contar}`} href={`/p/${pacote.id}/contar`}>Postar no Twitter</Link>
            {aoPedirOutro
              ? <button type="button" className={`rotulo ${s.outro}`} onClick={aoPedirOutro}>Outro pacote</button>
              : <Link className={`rotulo ${s.outro}`} href="/pilha">Outro pacote</Link>}
          </div>
        </div>
      )}
      {voando && <Fiapos papel={pacote.papel} />}
    </div>
  );
});

/** Pedacinhos de papel que voam na hora em que o livro salta. */
function Fiapos({ papel }: { papel: string }) {
  return (
    <div className={s.fiapos} aria-hidden="true">
      {Array.from({ length: 20 }, (_, i) => {
        const a = (i / 20) * Math.PI * 2 + i * 0.7, d = 34 + ((i * 37) % 30);
        return <i key={i} style={{ '--x': `${Math.cos(a) * d}cqmax`, '--y': `${Math.sin(a) * d * 0.7 - 14}cqmax`, '--g': `${(i % 2 ? 1 : -1) * (180 + i * 47)}deg`, '--t': `${3.4 + (i % 5) * 1.1}cqmax`, backgroundImage: i % 3 ? `url(/papeis/${papel}/amostra.jpg)` : undefined } as React.CSSProperties} />;
      })}
    </div>
  );
}
