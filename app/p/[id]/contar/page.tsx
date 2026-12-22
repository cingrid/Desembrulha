import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Contar } from '@/componentes/contar/Contar';
import { pacotePorId } from '@/lib/pacotes';

export const metadata: Metadata = { title: 'Poste sem dar spoiler', robots: { index: false } };

export default async function PaginaContar({ params }: { params: Promise<{ id: string }> }) {
  const pacote = await pacotePorId((await params).id);
  if (!pacote) notFound();
  return <Contar pacote={pacote} />;
}
