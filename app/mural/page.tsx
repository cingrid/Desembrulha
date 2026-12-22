import type { Metadata } from 'next';
import { Mural } from '@/componentes/mural/Mural';

export const metadata: Metadata = { title: 'Todos os pacotes', description: 'Todos os livros embrulhados do site. Escolha pela resenha.' };
export default function PaginaMural() { return <Mural />; }
