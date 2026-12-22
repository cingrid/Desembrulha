// Capas ilustradas dos seis livros que já vêm no site. Desenhos feitos para o embrulho.
import type { ReactNode } from 'react';

const T = '#15110F', C = '#FFF6E4', R = '#F0401F', V = '#0B5A3E', P = '#FF9EC0', Y = '#FFC814', S = '#9CCBFF', A = '#2440D6';
type Arte = { fundo: string; letra: string; desenho: ReactNode };
const n = (v: number) => Math.round(v * 10) / 10;
const roda = <X,>(q: number, f: (i: number, ang: number) => X) => Array.from({ length: q }, (_, i) => f(i, (i / q) * Math.PI * 2));

const ondas = Array.from({ length: 7 }, (_, k) => {
  let d = `M-60 ${812 + k * 30}`;
  for (let x = -60; x < 860; x += 80) d += ' q20 -34 40 0 t40 0';
  return <path key={k} transform={`translate(${k % 2 ? -34 : 0} 0)`} d={`${d} V1200 H-60Z`} fill={k % 2 ? S : A} />;
});
const cilios = Array.from({ length: 9 }, (_, i) => {
  const t = (i + 0.5) / 9, x = 40 + 720 * t, y = 762 - 190 * Math.sin(Math.PI * t) * 0.98, a = (t - 0.5) * 1.9;
  return <path key={i} d={`M${n(x)} ${n(y)} l${n(Math.sin(a) * 78)} ${n(-Math.cos(a) * 78)}`} stroke={T} strokeWidth="22" strokeLinecap="round" />;
});

export const ILUSTRACOES: Record<string, Arte> = {
  'dom casmurro': { fundo: A, letra: C, desenho: (
    <>
      <clipPath id="olho"><path d="M40 760C190 520 610 520 760 760 610 1000 190 1000 40 760Z" /></clipPath>
      <g clipPath="url(#olho)">
        <rect width="800" height="1200" fill={C} />
        <circle cx="400" cy="752" r="178" fill={R} /><circle cx="400" cy="752" r="92" fill={T} /><circle cx="446" cy="700" r="27" fill={C} />
        {ondas}
      </g>
      <path d="M40 760C190 520 610 520 760 760" fill="none" stroke={T} strokeWidth="26" strokeLinecap="round" />
      {cilios}
    </>
  ) },
  // Uma estrela com o rosto de lado, pequena, no meio de um céu enorme de pontas.
  'a hora da estrela': { fundo: V, letra: P, desenho: (
    <g transform="translate(400 815)">
      <path d={`${roda(24, (i, a) => `${i ? 'L' : 'M'}${n(Math.cos(a) * (i % 2 ? 118 : i % 4 ? 212 : 268))} ${n(Math.sin(a) * (i % 2 ? 118 : i % 4 ? 212 : 268))}`).join('')}Z`} fill={Y} />
      <circle r="104" fill={P} />
      <path d="M-58 -8 q26 24 52 0 M10 -8 q26 24 52 0" fill="none" stroke={T} strokeWidth="13" strokeLinecap="round" />
      <path d="M-30 46 h62" stroke={R} strokeWidth="17" strokeLinecap="round" />
    </g>
  ) },
  // Cabeça costurada, com um raio no lugar da rachadura.
  frankenstein: { fundo: T, letra: S, desenho: (
    <g transform="translate(-124 -330) scale(1.31)">
      <path d="M186 560 H614 V820 Q614 1040 400 1040 Q186 1040 186 820Z" fill={S} />
      <path d="M186 560 H614 V640 L560 612 512 652 462 612 410 652 358 612 306 652 250 612 186 650Z" fill={R} />
      <path d="M452 652 L372 800 H440 L396 962 L520 762 H448 L500 652Z" fill={Y} />
      <circle cx="292" cy="762" r="42" fill={C} /><circle cx="300" cy="766" r="19" fill={T} />
      <path d="M560 742 v44 M538 764 h44" stroke={T} strokeWidth="15" strokeLinecap="round" />
      <path d="M262 928 h112 M288 908 v40 M320 908 v40 M350 908 v40" stroke={T} strokeWidth="13" strokeLinecap="round" />
      <path d="M120 800 h66 M614 800 h66 M120 768 v64 M680 768 v64" stroke={R} strokeWidth="30" />
    </g>
  ) },
  // Elmo de frente, com a crista em pé.
  iliada: { fundo: R, letra: C, desenho: (
    <g>
      <path d="M400 372 C200 372 110 520 100 700 L176 690 C186 560 270 470 400 470 C530 470 614 560 624 690 L700 700 C690 520 600 372 400 372Z" fill={A} />
      {Array.from({ length: 13 }, (_, i) => { const a = Math.PI * (1.08 - (i / 12) * 1.16) ; return <path key={i} d={`M${n(400 + Math.cos(a) * 236)} ${n(690 - Math.sin(a) * 226)} L${n(400 + Math.cos(a) * 292)} ${n(690 - Math.sin(a) * 306)}`} stroke={S} strokeWidth="14" strokeLinecap="round" />; })}
      <path d="M212 720 C212 580 290 508 400 508 C510 508 588 580 588 720 V1010 L470 1056 V800 L520 740 H424 V880 H376 V740 H280 L330 800 V1056 L212 1010Z" fill={Y} />
      <path d="M212 720 C212 580 290 508 400 508 C510 508 588 580 588 720" fill="none" stroke={T} strokeWidth="16" />
      <path d="M280 740 h96 M424 740 h96" stroke={T} strokeWidth="16" />
    </g>
  ) },
  // O inseto deitado de costas, debaixo do cobertor.
  'a metamorfose': { fundo: P, letra: T, desenho: (
    <g transform="translate(400 800)">
      {[-1, 1].flatMap((l) => [-150, -50, 50].map((y, i) => <path key={`${l}${y}`} d={`M${l * 120} ${y + 40} L${l * (250 + i * 14)} ${y - 40 + i * 50} L${l * (330 - i * 10)} ${y + 30 + i * 52}`} fill="none" stroke={T} strokeWidth="24" strokeLinejoin="round" strokeLinecap="round" />))}
      <path d="M-40 -228 Q-90 -330 -190 -316 M40 -228 Q90 -330 190 -316" fill="none" stroke={T} strokeWidth="18" strokeLinecap="round" />
      <ellipse cx="0" cy="-196" rx="92" ry="72" fill={T} /><circle cx="-36" cy="-208" r="19" fill={C} /><circle cx="36" cy="-208" r="19" fill={C} />
      <ellipse cx="0" cy="40" rx="178" ry="222" fill={R} />
      <path d="M-160 -56 Q0 -8 160 -56 M-177 24 Q0 78 177 24 M-168 108 Q0 164 168 108" fill="none" stroke={T} strokeWidth="16" />
      <path d="M0 -180 V262" stroke={T} strokeWidth="16" />
    </g>
  ) },
  // A faca enterrada no chão arado, com o sol em cima.
  'torto arado': { fundo: Y, letra: T, desenho: (
    <g>
      <circle cx="560" cy="640" r="128" fill={R} />
      <path d="M296 494 h88 v196 h-88z" fill={T} /><path d="M272 690 h136 v34 h-136z" fill={V} />
      <path d="M296 724 h88 V1030 Q312 980 296 880Z" fill={C} />
      <circle cx="340" cy="548" r="13" fill={Y} /><circle cx="340" cy="632" r="13" fill={Y} />
      {[0, 1, 2, 3].map((i) => <path key={i} d={`M-20 ${872 + i * 52} q70 -46 140 0 t140 0 140 0 140 0 140 0 140 0 V1080 H-20Z`} fill={i % 2 ? V : T} />)}
      <path d="M0 1062 h800 v138 h-800z" fill={Y} />
    </g>
  ) },
};
