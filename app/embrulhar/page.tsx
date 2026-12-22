import type { Metadata } from 'next';
import { Embrulhar } from '@/componentes/embrulhar/Embrulhar';

export const metadata: Metadata = { title: 'Indicar um livro', description: 'Indique um livro que você leu, sem dizer o título.' };
export default function PaginaEmbrulhar() { return <Embrulhar />; }
