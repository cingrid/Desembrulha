'use client';
import s from '@/componentes/aviso.module.css';

export default function Erro({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className={s.tela}>
      <h1><span>A página não</span><span>abriu</span></h1>
      <p>O site não conseguiu carregar esta página. Tente de novo em alguns segundos.</p>
      <button type="button" className="rotulo preto" onClick={() => reset()}>Tentar de novo</button>
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- recarrega tudo de propósito */}
      <a href="/" className="rotulo">Ir para o começo</a>
    </main>
  );
}
