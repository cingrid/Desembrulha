'use client';
import { useRef, useState } from 'react';
import s from './pacote.module.css';

const MOTIVOS = [['titulo', 'Conta o título do livro'], ['ofensa', 'Ofende alguém'], ['propaganda', 'É propaganda']] as const;

export function Denuncia({ pacote }: { pacote: string }) {
  const janela = useRef<HTMLDialogElement>(null);
  const [estado, setEstado] = useState<'escolher' | 'enviando' | 'feito' | string>('escolher');

  const enviar = async (motivo: string) => {
    setEstado('enviando');
    try {
      const r = await fetch(`/api/pacotes/${pacote}/denuncia`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ motivo }) });
      setEstado(r.ok ? 'feito' : ((await r.json()).aviso ?? 'Não deu para enviar. Tente de novo.'));
    } catch {
      setEstado('Não deu para enviar. Tente de novo.');
    }
  };
  const feito = estado === 'feito';
  return (
    <>
      <button type="button" className={s.denunciar} onClick={() => { setEstado('escolher'); janela.current?.showModal(); }}>Denunciar</button>
      <dialog ref={janela} className={s.janela} onClick={(e) => e.target === janela.current && janela.current.close()} aria-label="Denunciar este pacote">
        <div>
          <h2>{feito ? 'Denúncia guardada' : 'O que tem de errado?'}</h2>
          {feito
            ? <p>O pacote sai da pilha quando três pessoas diferentes denunciam.</p>
            : MOTIVOS.map(([v, t]) => <button key={v} type="button" className="rotulo preto" disabled={estado === 'enviando'} onClick={() => enviar(v)}>{t}</button>)}
          {!feito && estado !== 'escolher' && estado !== 'enviando' && <p role="alert">{estado}</p>}
          <button type="button" className="rotulo" onClick={() => janela.current?.close()}>Fechar</button>
        </div>
      </dialog>
    </>
  );
}
