import type { Metadata } from 'next';
import { Pilha } from '@/componentes/pilha/Pilha';

export const metadata: Metadata = { title: 'A pilha', description: 'Pacotes que outros leitores deixaram. Escolha pela resenha e rasgue.' };
export default function PaginaPilha() { return <Pilha />; }
