'use client';
import { useEffect, useId, useState } from 'react';
import { PAPEIS, type Papel } from '@/lib/papeis';
import { simples } from '@/lib/regras';
import { ILUSTRACOES } from './ilustracoes';

/** Reparte o título em até 4 linhas de tamanho parecido. */
export function repartir(titulo: string): string[] {
  const palavras = titulo.toUpperCase().split(/\s+/).filter(Boolean);
  const total = palavras.join(' ').length;
  const linhas = Math.min(palavras.length, total <= 7 ? 1 : total <= 18 ? 2 : total <= 32 ? 3 : 4);
  let melhor = [palavras.join(' ')], nota = Infinity;
  const tentar = (i: number, feito: string[]) => {
    if (feito.length === linhas - 1) {
      const t = [...feito, palavras.slice(i).join(' ')];
      const n = Math.max(...t.map((l) => l.length)) * 2 - Math.min(...t.map((l) => l.length));
      if (n < nota) { nota = n; melhor = t; }
      return;
    }
    for (let j = i + 1; j <= palavras.length - (linhas - feito.length - 1); j++) tentar(j, [...feito, palavras.slice(i, j).join(' ')]);
  };
  tentar(0, []);
  return melhor;
}

type Linha = { texto: string; tamanho: number; estica: number };
const LARGURA = 716; // espaço do texto dentro da capa de 800 x 1200

/** Escolhe a largura da letra para cada linha encostar nas duas margens. */
function ajustar(linhas: string[], alturaMax: number, familia: string): Linha[] {
  const m = document.createElement('span');
  m.style.cssText = `position:absolute;visibility:hidden;white-space:nowrap;font-family:${familia};font-weight:900;font-size:200px`;
  document.body.append(m);
  const medir = (t: string, e: number) => { m.style.fontStretch = `${e}%`; m.textContent = t; return m.getBoundingClientRect().width / 200; };
  const saida = linhas.map((texto) => {
    let tamanho = Math.min(alturaMax, LARGURA / medir(texto, 50));
    let estica = 50;
    for (let e = 150; e > 50; e -= 2) if (medir(texto, e) * tamanho <= LARGURA) { estica = e; break; }
    if (estica === 150) tamanho = Math.min(alturaMax * 1.15, LARGURA / medir(texto, 150));
    return { texto, tamanho, estica };
  });
  m.remove();
  return saida;
}

/** Cor do fundo e da letra. A capa usa o avesso de outro papel, para não sumir no fundo. */
export function coresDaCapa(titulo: string, papel: Papel): { fundo: string; letra: string } {
  return ILUSTRACOES[simples(titulo)] ?? { fundo: papel === 'listrado' ? '#2440D6' : '#FFC814', letra: papel === 'listrado' ? '#FFF6E4' : '#15110F' };
}

/** Capa no estilo do site, para livros que não têm foto de capa. Os seis primeiros têm ilustração própria. */
export function CapaDesenhada({ titulo, autor, papel }: { titulo: string; autor: string; papel: Papel }) {
  const arte = ILUSTRACOES[simples(titulo)];
  const [linhas, setLinhas] = useState<Linha[] | null>(null);
  const [assinatura, setAssinatura] = useState<Linha | null>(null);
  const recorte = useId();

  useEffect(() => {
    let vivo = true;
    document.fonts.ready.then(() => {
      if (!vivo) return;
      const familia = getComputedStyle(document.body).fontFamily;
      const partes = repartir(titulo);
      setLinhas(ajustar(partes, arte ? 216 : partes.length > 2 ? 240 : 330, familia));
      setAssinatura(autor ? ajustar([autor], 52, familia)[0] : null);
    });
    return () => { vivo = false; };
  }, [titulo, autor, arte]);

  const cores = coresDaCapa(titulo, papel);
  let y = 48;
  return (
    <svg viewBox="0 0 800 1200" aria-hidden="true">
      <rect width="800" height="1200" fill={cores.fundo} />
      {linhas?.map((l) => {
        y += l.tamanho * 0.83;
        const linha = <text key={y} x="400" y={y} textAnchor="middle" fill={cores.letra} style={{ fontSize: l.tamanho, fontStretch: `${l.estica}%`, fontWeight: 900 }}>{l.texto}</text>;
        y += l.tamanho * 0.06;
        return linha;
      })}
      {arte?.desenho}
      {!arte && linhas && (
        <>
          <clipPath id={recorte}><path d={`M0 ${y + 60} l60 -18 70 26 80 -34 90 22 70 -12 90 30 80 -26 70 14 80 -20 60 22 50 -10 V1040 l-50 14 -60 -20 -80 22 -70 -14 -80 24 -90 -28 -70 12 -90 -20 -80 30 -70 -24 -60 16z`} /></clipPath>
          <image href={`/papeis/${papel}/pacote.webp`} x="0" y={y + 10} width="800" height={1040 - y} preserveAspectRatio="xMidYMid slice" clipPath={`url(#${recorte})`} />
        </>
      )}
      {assinatura && <text x="400" y="1132" textAnchor="middle" fill={cores.letra} style={{ fontSize: assinatura.tamanho, fontStretch: `${assinatura.estica}%`, fontWeight: 800 }}>{assinatura.texto}</text>}
      <title>{`${titulo} (${PAPEIS[papel].nome})`}</title>
    </svg>
  );
}
