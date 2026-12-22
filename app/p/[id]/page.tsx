import { NOME } from '@/componentes/Marca';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { PacoteSozinho } from '@/componentes/pacote/PacoteSozinho';
import { ehCard } from '@/lib/frases';
import { pacotePorId } from '@/lib/pacotes';
import { arroba } from '@/lib/regras';

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ c?: string; por?: string }> };
const achar = cache(pacotePorId);

// O cartão que aparece no Twitter mostra a resenha e nunca o título.
export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const pacote = await achar((await params).id);
  if (!pacote) return { title: 'Pacote não encontrado' };
  const { c } = await searchParams;
  const card = ehCard(c) ? c : 'desconhecido';
  const titulo = `“${pacote.resenha}”`;
  const descricao = 'Que livro é esse? Rasgue o pacote para descobrir.';
  const images = [{ url: `/cards/${card}.jpg`, width: 1200, height: 628, alt: descricao }];
  return { title: { absolute: titulo }, description: descricao, openGraph: { title: titulo, description: descricao, images, type: 'website', locale: 'pt_BR', siteName: NOME }, twitter: { card: 'summary_large_image' } };
}

export default async function PaginaPacote({ params, searchParams }: Props) {
  const [{ id }, { c, por }] = await Promise.all([params, searchParams]);
  const pacote = await achar(id);
  if (!pacote) notFound();
  return <PacoteSozinho pacote={pacote} card={ehCard(c) ? c : null} por={arroba(por)} />;
}
