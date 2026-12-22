import Link from 'next/link';
import s from '@/componentes/aviso.module.css';

export default function NaoAchou() {
  return (
    <main className={s.tela}>
      <h1><span>Esse pacote</span><span>sumiu</span></h1>
      <p>Ele pode ter saído da pilha, ou o link veio cortado.</p>
      <Link href="/pilha" className="rotulo preto">Rasgar outro pacote</Link>
      <Link href="/" className="rotulo">Ir para o começo</Link>
    </main>
  );
}
