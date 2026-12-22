// Linhas irregulares de papel rasgado, feitas com ruído em várias escalas (ondas grandes + fiapos).

export type Sorteio = () => number;

/** Sorteio com semente: o mesmo pacote rasga sempre com o mesmo desenho. */
export function sorteio(semente: string): Sorteio {
  let a = 2166136261;
  for (const c of semente) a = Math.imul(a ^ c.charCodeAt(0), 16777619);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Ruído de uma dimensão entre -1 e 1, com "celula" pixels entre um ponto sorteado e o próximo. */
export function ruido(n: number, passo: number, celula: number, oitavas: number, rnd: Sorteio, ganho = 0.55): Float32Array<ArrayBuffer> {
  const saida = new Float32Array(n);
  let peso = 1;
  let total = 0;
  for (let o = 0; o < oitavas; o++) {
    const c = Math.max(1.2, celula / 2 ** o);
    const pontos = Float32Array.from({ length: Math.ceil((n * passo) / c) + 4 }, () => rnd() - 0.5);
    for (let i = 0; i < n; i++) {
      const x = (i * passo) / c + 1;
      const k = Math.floor(x);
      const t = x - k;
      const [p0, p1, p2, p3] = [pontos[k - 1], pontos[k], pontos[k + 1], pontos[k + 2] ?? 0];
      saida[i] += peso * (p1 + 0.5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0))));
    }
    total += peso;
    peso *= ganho;
  }
  for (let i = 0; i < n; i++) saida[i] = (saida[i] / total) * 2;
  return saida;
}

/** Contorno de um rasgo: ondas, dentes e fiapos somados. "e" é a escala do papel na tela. */
export function contorno(n: number, passo: number, e: number, rnd: Sorteio): Float32Array<ArrayBuffer> {
  const a = ruido(n, passo, 240 * e, 3, rnd);
  const b = ruido(n, passo, 46 * e, 4, rnd);
  const c = ruido(n, passo, 9 * e, 3, rnd);
  return a.map((v, i) => (v * 40 + b[i] * 15 + c[i] * 4.5) * e);
}
