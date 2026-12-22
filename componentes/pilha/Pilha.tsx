'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Pacote, type Momento } from '@/componentes/pacote/Pacote';
import { lembrar } from '@/lib/memoria';
import { novaSemente, pedirLeva } from '@/lib/pedirLeva';
import type { PacoteFechado } from '@/lib/tipos';
import s from './pilha.module.css';

const PONTA = 82; // quanto do próximo pacote aparece embaixo, em pixels

export function Pilha() {
  const [pacotes, setPacotes] = useState<PacoteFechado[] | null>(null);
  const [total, setTotal] = useState(0);
  const [erro, setErro] = useState(false);
  const [atual, setAtual] = useState(0);
  const [puxao, setPuxao] = useState<number | null>(null); // arrasto vertical em andamento
  const [momento, setMomento] = useState<Momento>('fechado');
  const buscando = useRef(false);
  const abertosAntes = useRef(new Set<string>());

  const lugarNaPilha = useRef<{ semente: string; depois: string | null; acabou: boolean }>(undefined);

  const buscar = useCallback(async (ja: PacoteFechado[]) => {
    const l = (lugarNaPilha.current ??= { semente: novaSemente(), depois: null, acabou: false });
    if (buscando.current || l.acabou) return;
    buscando.current = true; setErro(false);
    try {
      const rasgados = new Set(lembrar().rasgados.map((r) => r.pacote).filter((id) => !ja.some((p) => p.id === id)));
      const novos: PacoteFechado[] = [];
      // Pula os que a pessoa já rasgou. Quem rasgou muitos pode precisar de mais de uma leva.
      while (novos.length < 6 && !l.acabou) {
        const leva = await pedirLeva(l.semente, l.depois, 12);
        novos.push(...leva.pacotes.filter((p) => !rasgados.has(p.id)));
        l.depois = leva.depois; l.acabou = leva.depois === null;
        if (leva.total) setTotal(Math.max(ja.length + novos.length, leva.total - rasgados.size));
      }
      setPacotes([...ja, ...novos]);
      if (l.acabou) setTotal(ja.length + novos.length);
    } catch {
      setErro(true);
    } finally {
      buscando.current = false;
    }
  }, []);
  useEffect(() => { buscar([]); }, [buscar]);
  useEffect(() => { if (pacotes && atual > pacotes.length - 4) buscar(pacotes); }, [atual, pacotes, buscar]);

  // A última folha da pilha é o aviso de que acabou.
  const fim = pacotes?.length ?? 0;
  const ir = useCallback((passo: number) => {
    setPuxao(null);
    setAtual((i) => Math.min(Math.max(0, i + passo), fim));
    setMomento('fechado');
  }, [fim]);

  const presa = momento !== 'fechado';
  const aoArrastar = useCallback((dy: number, fase: 'move' | 'fim') => {
    if (fase === 'move') return setPuxao(dy);
    if (dy < -60) ir(1); else if (dy > 60) ir(-1); else setPuxao(null);
  }, [ir]);
  const outro = useCallback(() => ir(1), [ir]);

  useEffect(() => {
    let quieto = 0;
    const roda = (e: WheelEvent) => {
      if (e.ctrlKey || presa || Math.abs(e.deltaY) < 12 || document.querySelector('dialog[open]')) return;
      if (e.timeStamp - quieto < 650) return;
      quieto = e.timeStamp; ir(e.deltaY > 0 ? 1 : -1);
    };
    const tecla = (e: KeyboardEvent) => {
      if (presa || document.querySelector('dialog[open]')) return;
      if (e.key === 'ArrowDown' || e.key === 'PageDown') ir(1);
      if (e.key === 'ArrowUp' || e.key === 'PageUp') ir(-1);
    };
    window.addEventListener('wheel', roda, { passive: true }); window.addEventListener('keydown', tecla);
    return () => { window.removeEventListener('wheel', roda); window.removeEventListener('keydown', tecla); };
  }, [ir, presa]);

  const visiveis = useMemo(() => [atual - 1, atual, atual + 1].filter((i) => i >= 0 && i <= fim), [atual, fim]);
  const faltam = total - atual - 1;
  // Com muitos pacotes, o número só assusta. Ele aparece quando ajuda.
  const quantosMais = faltam > 50 ? 'outro pacote' : faltam === 1 ? 'mais 1 pacote' : `mais ${faltam} pacotes`;

  const lugar = (i: number): React.CSSProperties => {
    const dy = puxao ?? 0;
    const naPonta = `translateY(calc(100% - ${PONTA}px)) rotate(1.6deg)`;
    if (i < atual) return { transform: 'none' };
    if (i === atual) return dy > 0 && atual > 0 ? { transform: `translateY(${dy}px) rotate(${Math.min(1.6, dy / 200)}deg)`, transition: 'none' } : { transform: 'none' };
    if (presa) return { transform: 'translateY(calc(100% + 60px)) rotate(1.6deg)' };
    return dy < 0 ? { transform: `translateY(calc(100% - ${PONTA - dy}px)) rotate(${Math.max(0, 1.6 + dy / 260)}deg)`, transition: 'none' } : { transform: naPonta };
  };

  return (
    <main className={s.pilha}>
      {!pacotes && (
        <div className={s.espera}>
          <p className={`rotulo ${s.aviso}`} role="status">{erro ? 'A pilha não carregou' : 'Trazendo os pacotes'}</p>
          {erro && <button type="button" className={`rotulo preto ${s.aviso}`} onClick={() => buscar([])}>Tentar de novo</button>}
        </div>
      )}
      {pacotes && visiveis.map((i) => (
        <div key={i === fim ? 'fim' : pacotes[i].id} className={s.folha} style={{ zIndex: i - atual + 2, ...lugar(i) }} inert={i !== atual} aria-hidden={i !== atual}>
          {i === fim ? <Fim vazia={fim === 0} aoVoltar={() => ir(-1)} /> : (
            <Pacote
              pacote={pacotes[i]} ativo={i === atual} jaAberto={abertosAntes.current.has(pacotes[i].id)}
              aoMudar={i === atual ? (m) => { if (m === 'aberto') abertosAntes.current.add(pacotes[i].id); setMomento(m); } : undefined}
              aoArrastar={aoArrastar} aoPedirOutro={outro}
            />
          )}
        </div>
      ))}
      {!presa && (
        <header className={s.topo}>
          <Link href="/" className="rotulo preto marca">embrulho</Link>
          <nav><Link href="/mural" className="rotulo topo-link">Ver todos</Link><Link href="/papeis" className="rotulo topo-link computador">Meus papéis</Link><Link href="/embrulhar" className="rotulo topo-link">Embrulhar<span className="computador">&nbsp;um livro</span></Link></nav>
        </header>
      )}
      {pacotes && !presa && atual < fim && (
        <button type="button" className={`rotulo ${s.mais}`} onClick={outro}>
          {faltam > 0 ? <><span className="celular">Suba para ver {quantosMais}</span><span className="computador">Ver {quantosMais}</span></> : 'Este é o último'}
        </button>
      )}
    </main>
  );
}

function Fim({ vazia, aoVoltar }: { vazia: boolean; aoVoltar: () => void }) {
  return (
    <section className={s.fim}>
      <h1><span>Acabou</span><span>a pilha</span></h1>
      <p>Você viu todos os pacotes. A pilha cresce quando alguém embrulha um livro.</p>
      <Link href="/embrulhar" className={`rotulo preto ${s.cta}`}>Embrulhar um livro</Link>
      <Link href="/papeis" className={`rotulo ${s.cta2}`}>Ver meus papéis</Link>
      {!vazia && <button type="button" className={s.voltar} onClick={aoVoltar}>Voltar para o último pacote</button>}
    </section>
  );
}
