import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { Analytics } from '@vercel/analytics/next';
import { NOME } from '@/componentes/Marca';
import './globals.css';

const fonte = localFont({ src: './fontes/anybody-latin-standard-normal.woff2', weight: '100 900', declarations: [{ prop: 'font-stretch', value: '50% 150%' }], variable: '--fonte', display: 'swap' });
const fonteExt = localFont({ src: './fontes/anybody-latin-ext-standard-normal.woff2', weight: '100 900', declarations: [{ prop: 'font-stretch', value: '50% 150%' }], variable: '--fonte-ext', display: 'swap', preload: false });

const site = process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000');
const descricao = 'Cada pacote é um livro que alguém indicou. Leia a resenha e rasgue para descobrir qual é.';

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: { default: `${NOME}: rasgue e descubra`, template: `%s | ${NOME}` },
  description: descricao,
  openGraph: { siteName: NOME, locale: 'pt_BR', type: 'website', title: 'Tem um livro aqui dentro', description: descricao, images: [{ url: '/cards/desconhecido.jpg', width: 1200, height: 628, alt: 'Um desconhecido escolheu meu livro. E o seu?' }] },
  twitter: { card: 'summary_large_image' },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#15110F' };

export default function Raiz({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${fonte.variable} ${fonteExt.variable}`}>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
