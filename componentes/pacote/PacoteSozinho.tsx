'use client';
import { useState } from 'react';
import Link from 'next/link';
import type { Card } from '@/lib/frases';
import { useMemoria } from '@/lib/memoria';
import type { PacoteFechado } from '@/lib/tipos';
import { Pacote, type Momento } from './Pacote';
import s from './sozinho.module.css';

/** Um pacote aberto pelo endereço dele: vindo da home ou de um link que alguém mandou. */
export function PacoteSozinho({ pacote, card, por }: { pacote: PacoteFechado; card: Card | null; por: string | null }) {
  const memoria = useMemoria();
  const [momento, setMomento] = useState<Momento>('fechado');
  // Quem já rasgou este pacote cai direto no livro. O valor é lido uma vez, para não pular a animação de quem está rasgando agora.
  const [jaAberto, setJaAberto] = useState<boolean | null>(null);
  if (memoria && jaAberto === null) setJaAberto(memoria.rasgados.some((r) => r.pacote === pacote.id));

  const quem = por ? `@${por}` : 'Alguém';
  const convite = card && (card === 'embrulhei' ? `${quem} embrulhou este livro pra você.` : `${quem} já sabe que livro é esse. Você não.`);

  return (
    <main className={s.tela}>
      <Pacote
        key={jaAberto ? 'aberto' : 'fechado'} pacote={pacote} jaAberto={jaAberto ?? false} aoMudar={setMomento}
        topo={convite && <p className={s.convite} data-longo={convite.length > 48 || undefined}>{convite}</p>}
        pe={card && <Link href="/" className={`rotulo ${s.oQue}`}>O que é o embrulho?</Link>}
      />
      {!convite && momento === 'fechado' && !jaAberto && (
        <header className={s.topo}>
          <Link href="/" className="rotulo preto marca">embrulho</Link>
          <nav><Link href="/papeis" className="rotulo topo-link computador">Meus papéis</Link><Link href="/mural" className="rotulo topo-link">Ver todos</Link></nav>
        </header>
      )}
    </main>
  );
}
