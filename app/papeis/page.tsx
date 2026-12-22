import type { Metadata } from 'next';
import { Papeis } from '@/componentes/papeis/Papeis';

export const metadata: Metadata = { title: 'Meus papéis', robots: { index: false } };
export default function PaginaPapeis() { return <Papeis />; }
