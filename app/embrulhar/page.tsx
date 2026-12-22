import type { Metadata } from 'next';
import { Embrulhar } from '@/componentes/embrulhar/Embrulhar';

export const metadata: Metadata = { title: 'Embrulhar um livro', description: 'Conte de um livro que você leu, sem dizer o título, e deixe na pilha.' };
export default function PaginaEmbrulhar() { return <Embrulhar />; }
