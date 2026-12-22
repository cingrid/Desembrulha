import type { Metadata } from 'next';
import { Pilha } from '@/componentes/pilha/Pilha';

export const metadata: Metadata = { title: 'Rasgar um pacote', description: 'Livros que outros leitores indicaram sem dizer o título. Escolha pela resenha e rasgue.' };
export default function PaginaPilha() { return <Pilha />; }
