import Link from 'next/link';

export const NOME = 'Me Indica Um Livro';

/** O nome do site em duas linhas da mesma largura. Na home ele não é link, porque a pessoa já está lá. */
export function Marca({ link = true }: { link?: boolean }) {
  const nome = <><span>me indica</span><span>um livro</span></>;
  return link
    ? <Link href="/" className="rotulo preto marca" aria-label={`${NOME}, início`}>{nome}</Link>
    : <span className="rotulo preto marca" role="img" aria-label={NOME}>{nome}</span>;
}
