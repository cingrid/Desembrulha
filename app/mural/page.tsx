import type { Metadata } from 'next';
import { Mural } from '@/componentes/mural/Mural';

export const metadata: Metadata = { title: 'Livros secretos', description: 'Todos os livros indicados no site. Escolha pela resenha e rasgue para descobrir o título.' };
export default function PaginaMural() { return <Mural />; }
