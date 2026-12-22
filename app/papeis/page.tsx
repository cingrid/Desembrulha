import type { Metadata } from 'next';
import { Papeis } from '@/componentes/papeis/Papeis';

export const metadata: Metadata = { title: 'Meus livros', robots: { index: false } };
export default function PaginaPapeis() { return <Papeis />; }
