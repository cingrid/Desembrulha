import { COLUNAS as N, FILAS, FOLHA, MAX_RASGOS, PECA, VERTICE_FOLHA, VERTICE_PECA } from './sombreador';
import { contorno, sorteio, type Sorteio } from './linhas';
import type { Som } from './som';

const entre = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const suave = (t: number) => t * t * (3 - 2 * t);
/** O rasgo afina até acabar entre "de" e "ate". */
const ponta = (u: number, de: number, ate: number) => Math.max(0.01, 1 - entre((u - de) / (ate - de), 0, 1) ** 1.8);
const media = (v: Float32Array, i: number, r: number) => {
  let t = 0;
  for (let k = i - r; k <= i + r; k++) t += v[entre(k, 0, v.length - 1)];
  return t / (2 * r + 1);
};

const imagens = new Map<string, Promise<HTMLImageElement>>();
export function carregarImagem(src: string): Promise<HTMLImageElement> {
  let p = imagens.get(src);
  if (!p) {
    p = new Promise((ok, erro) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => { imagens.delete(src); erro(new Error(`Imagem não carregou: ${src}`)); };
      i.src = src;
    });
    imagens.set(src, p);
  }
  return p;
}
function corRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

type V3 = [number, number, number];
/** Um rasgo: começa em (ox, oy), vai na direção (dx, dy) e abre um pouco para cada lado. */
type Rasgo = {
  ox: number; oy: number; dx: number; dy: number;
  ponta: boolean;                 // é a ponta que já vem levantada
  a: Float32Array; b: Float32Array; // contornos sorteados dos dois lados
  centro: number; meia: number; coluna: number; // onde o corte está agora
  baixo: number; alto: number;    // limites da tira, de lado a lado
  c: number; raio: number; inclina: number; // até onde rasgou e a dobra da tira
  estado: 'preso' | 'puxando' | 'saiu' | 'livre'; // livre = desistiu, o lugar pode ser usado de novo
};
/** Um pedaço solto no ar. */
type Peca = {
  fila: number; gomo: [number, number, number, number] | null;
  ox: number; oy: number; dx: number; dy: number; caixa: [number, number, number, number];
  c: number; raio: number; curva: number;
  pos: V3; vel: V3; giro: V3; vgiro: V3;
  presa: number; // segundos até se soltar (gomos primeiro dobram, depois voam)
  idade: number; fimC: number;
};

/**
 * Uma folha que rasga em tiras, em qualquer direção.
 * Cada puxada solta uma tira. Depois da terceira, o que sobrou explode em gomos e o livro sai.
 */
export class Papel {
  private gl: WebGL2RenderingContext;
  private folha!: WebGLProgram; private peca!: WebGLProgram;
  private uf: Record<string, WebGLUniformLocation | null> = {};
  private up: Record<string, WebGLUniformLocation | null> = {};
  private vaoFolha!: WebGLVertexArrayObject; private vaoPeca!: WebGLVertexArrayObject; private indices = 0;
  private texLinhas!: WebGLTexture; private texAssada!: WebGLTexture; private tela2!: WebGLFramebuffer;
  private linhas = new Float32Array(N * FILAS * 4); private linhasMudaram = true;
  private W = 1; private H = 1; private e = 0.68; private k = 1; private alcance = 1;
  private rnd: Sorteio;
  private rasgos: Rasgo[] = []; private pecas: Peca[] = [];
  private ativo: Rasgo | null = null; private inicio = { x: 0, y: 0 };
  private corridas: { r: Rasgo; t: number; ms: number; de: number; ate: number; fim: () => void; volta: boolean }[] = [];
  private explosao: { t: number } | null = null;
  private quadro = 0; private antes = 0; private nitidez = 1; private lentos = 0;
  private puxo = { x: 0, y: 0, dx: 0, dy: 0 };
  private fimExplosao: (() => void) | null = null;
  morto = false; aberta = false;

  constructor(private canvas: HTMLCanvasElement, private sobra: HTMLCanvasElement, private semente: string, private avesso: string, private imagem: HTMLImageElement, private dobras: HTMLImageElement, private som: Som) {
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: true, premultipliedAlpha: true });
    if (!gl) throw new Error('Este navegador não tem WebGL 2.');
    this.gl = gl; this.rnd = sorteio(semente);
    this.montar();
  }

  private montar() {
    const { gl } = this;
    const programa = (vert: string, frag: string, u: Record<string, WebGLUniformLocation | null>) => {
      const p = gl.createProgram()!;
      for (const [tipo, fonte] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]] as const) {
        const s = gl.createShader(tipo)!;
        gl.shaderSource(s, fonte); gl.compileShader(s); gl.attachShader(p, s);
      }
      gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) {
        throw new Error([gl.getProgramInfoLog(p), ...(gl.getAttachedShaders(p) ?? []).map((s) => gl.getShaderInfoLog(s))].join(' '));
      }
      for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i)!.name.replace('[0]', ''); u[n] = gl.getUniformLocation(p, n); }
      return p;
    };
    this.folha = programa(VERTICE_FOLHA, FOLHA, this.uf);
    this.peca = programa(VERTICE_PECA, PECA, this.up);

    const malha = (dados: Float32Array) => {
      const v = gl.createVertexArray()!; gl.bindVertexArray(v);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, dados, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      return v;
    };
    this.vaoFolha = malha(new Float32Array([-1, -1, 3, -1, -1, 3]));
    const A = 44, B = 10, pontos: number[] = [], ind: number[] = [];
    for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) pontos.push(i / A, j / B);
    for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const q = j * (A + 1) + i; ind.push(q, q + 1, q + A + 1, q + 1, q + A + 2, q + A + 1); }
    this.vaoPeca = malha(new Float32Array(pontos)); this.indices = ind.length;
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ind), gl.STATIC_DRAW);

    const textura = (vaga: number, filtro: number, borda: number) => {
      const t = gl.createTexture()!;
      gl.activeTexture(gl.TEXTURE0 + vaga); gl.bindTexture(gl.TEXTURE_2D, t);
      for (const [q, v] of [[gl.TEXTURE_MIN_FILTER, filtro], [gl.TEXTURE_MAG_FILTER, filtro], [gl.TEXTURE_WRAP_S, borda], [gl.TEXTURE_WRAP_T, borda]]) gl.texParameteri(gl.TEXTURE_2D, q, v);
      return t;
    };
    textura(0, gl.LINEAR, gl.MIRRORED_REPEAT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, this.imagem);
    textura(1, gl.LINEAR, gl.MIRRORED_REPEAT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, this.dobras);
    const rnd = sorteio('grao');
    textura(2, gl.LINEAR, gl.REPEAT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 128, 128, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(128 * 128 * 4).map(() => rnd() * 256));
    this.texLinhas = textura(3, gl.NEAREST, gl.CLAMP_TO_EDGE);
    this.texAssada = textura(4, gl.LINEAR, gl.CLAMP_TO_EDGE); this.tela2 = gl.createFramebuffer()!;
    for (const [p, u] of [[this.folha, this.uf], [this.peca, this.up]] as const) {
      gl.useProgram(p);
      gl.uniform1i(u.uPapel, 0); gl.uniform1i(u.uDobras, 1); gl.uniform1i(u.uGrao, 2); gl.uniform1i(u.uLinhas, 3); if (u.uAssada) gl.uniform1i(u.uAssada, 4);
      gl.uniform2f(u.uImagem, this.imagem.naturalWidth, this.imagem.naturalHeight); gl.uniform3f(u.uAvesso, ...corRgb(this.avesso));
    }
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  // ------------------------------------------------------------------ medidas

  get largo() { return this.W > this.H; }
  get pontaX() { return this.W - 68 * this.k; }
  get pontaY() { return this.H * (this.largo ? 0.62 : 0.703); }
  get escala() { return this.k; }
  /** Quantas tiras já saíram, sem contar a que está na mão. */
  get tiras() { return this.rasgos.filter((r) => r.estado === 'saiu').length; }
  get cabeMais() { return this.rasgos.filter((r) => r.estado === 'puxando' || r.estado === 'saiu').length < 3; }
  naPonta(x: number, y: number) { const p = this.rasgos.find((r) => r.ponta); return p?.estado === 'preso' && x > this.pontaX - 70 && Math.abs(y - this.pontaY) < 110 * this.k; }

  medir(W: number, H: number) {
    if (W < 2 || H < 2 || (W === this.W && H === this.H)) return;
    this.W = W; this.H = H;
    this.k = entre(Math.sqrt(W * H) / 574, 0.8, 1.7); this.e = 0.68 * this.k; this.alcance = Math.hypot(W, H) * 1.15;
    this.telaDoTamanho();
    if (this.aberta) return this.restos();
    // Mudou o tamanho da tela: a folha volta inteira, só com a ponta levantada.
    this.rasgos = []; this.pecas = []; this.corridas = []; this.ativo = null; this.rnd = sorteio(this.semente);
    this.moldura();
    const ponta = this.novoRasgo(W + 3, this.pontaY, -1, 0, true);
    this.cortar(ponta, 68 * this.k, 0); ponta.estado = 'preso';
    this.desenhar();
  }
  private telaDoTamanho() {
    const { gl, W, H } = this;
    const dens = Math.min(window.devicePixelRatio || 1, 2, Math.max(1, Math.sqrt(2.4e6 / (W * H)))) * this.nitidez;
    this.canvas.width = Math.round(W * dens); this.canvas.height = Math.round(H * dens);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    for (const [p, u] of [[this.folha, this.uf], [this.peca, this.up]] as const) {
      gl.useProgram(p); gl.uniform2f(u.uTela, W, H); gl.uniform1f(u.uDensidade, this.canvas.width / W); gl.uniform1f(u.uE, this.e); gl.uniform1f(u.uAlcance, this.alcance);
    }
  }
  /** As linhas de cima e de baixo que ficam na tela depois da explosão. */
  private moldura() {
    const { W, H, e, rnd } = this, passo = W / (N - 1), j0 = (FILAS - 1) * N * 4, inclina = this.largo ? 0.02 : 0.1;
    const t = contorno(N, passo, e, rnd), b = contorno(N, passo, e, rnd);
    for (let i = 0; i < N; i++) {
      const dx = i * passo - W / 2, j = j0 + i * 4, a = H * 0.071 - inclina * dx, z = H * (this.largo ? 0.87 : 0.853) + inclina * 0.9 * dx;
      this.linhas[j] = a + t[i]; this.linhas[j + 1] = z + b[i]; this.linhas[j + 2] = a + media(t, i, 14); this.linhas[j + 3] = z + media(b, i, 14);
    }
    this.linhasMudaram = true;
  }

  // ------------------------------------------------------------------ cortar

  private novoRasgo(ox: number, oy: number, dx: number, dy: number, ponta: boolean): Rasgo {
    const passo = this.alcance / (N - 1), vago = this.rasgos.findIndex((r) => r.estado === 'livre'), i = vago < 0 ? this.rasgos.length : vago, e = this.e;
    const larga = contorno(N, passo, e, this.rnd), fina = contorno(N, passo, e, this.rnd);
    for (let c = 0; c < N; c++) { // largura da fibra branca em cada lado
      const j = ((i * 2 + 1) * N + c) * 4;
      this.linhas[j] = Math.abs(fina[c]) * 0.16 + 1.8 * e; this.linhas[j + 1] = Math.abs(larga[c]) * 0.62 + 3 * e;
    }
    const r: Rasgo = {
      ox, oy, dx, dy, ponta, a: contorno(N, passo, e, this.rnd), b: contorno(N, passo, e, this.rnd),
      centro: 0, meia: ponta ? 62 * this.k : 0, coluna: 0, baixo: 0, alto: 0, c: 0, raio: 12 * this.k, inclina: ponta ? -0.22 : 0, estado: 'puxando',
    };
    this.rasgos[i] = r;
    return r;
  }
  private get meiaCheia() { return (this.largo ? 96 : 84) * this.k; }

  /** Grava o corte até "c". Cada coluna é cortada uma vez só, na altura em que a mão estava. */
  private cortar(r: Rasgo, c: number, alvo: number, afinar: (u: number) => number = () => 1) {
    const passo = this.alcance / (N - 1), fila = this.rasgos.indexOf(r) * 2, ate = entre(Math.ceil((c + 14 * this.e) / passo), 0, N - 1);
    for (; r.coluna <= ate; r.coluna++) {
      const u = r.coluna * passo;
      r.centro += (alvo - r.centro) * Math.min(1, passo / (70 * this.k));
      const cheia = this.meiaCheia * (r.ponta ? 1 : Math.min(1, ((u + 5) / (120 * this.k)) ** 0.6));
      r.meia = r.ponta && u < 60 * this.k ? r.meia : r.meia + (cheia - r.meia) * Math.min(1, passo / ((r.ponta ? 80 : 14) * this.k));
      this.gravar(r, fila, r.coluna, r.meia * afinar(u));
    }
    for (let i = r.coluna; i < Math.min(N, r.coluna + 60); i++) this.gravar(r, fila, i, r.meia * afinar(i * passo));
    r.c = c; this.linhasMudaram = true;
  }
  private gravar(r: Rasgo, fila: number, i: number, meia: number) {
    const j = (fila * N + i) * 4, f = Math.min(1, meia / (55 * this.k)), a = r.centro - meia, b = r.centro + meia;
    this.linhas[j] = a + r.a[i] * f; this.linhas[j + 1] = b + r.b[i] * f;
    this.linhas[j + 2] = a + r.a[i] * f * 0.55; this.linhas[j + 3] = b + r.b[i] * f * 0.55;
    r.baixo = Math.min(r.baixo, this.linhas[j]); r.alto = Math.max(r.alto, this.linhas[j + 1]);
  }
  /** Depois do fim do rasgo não há mais buraco. */
  private fechar(r: Rasgo) {
    const fila = this.rasgos.indexOf(r) * 2;
    for (let i = r.coluna; i < N; i++) { const j = (fila * N + i) * 4; this.linhas[j] = this.linhas[j + 2] = 1e4; this.linhas[j + 1] = this.linhas[j + 3] = -1e4; }
    this.linhasMudaram = true;
  }

  // ------------------------------------------------------------------ gesto

  /** A mão começou a puxar em (x, y) na direção (dx, dy). */
  comecar(x: number, y: number, dx: number, dy: number, naPonta: boolean) {
    const m = Math.hypot(dx, dy) || 1;
    this.inicio = { x, y };
    if (naPonta) { this.ativo = this.rasgos.find((r) => r.ponta)!; this.ativo.estado = 'puxando'; }
    else this.ativo = this.novoRasgo(x, y, dx / m, dy / m, false);
  }
  puxar(x: number, y: number) {
    const r = this.ativo;
    if (!r) return;
    const mx = x - this.inicio.x, my = y - this.inicio.y, u = mx * r.dx + my * r.dy, v = -mx * r.dy + my * r.dx;
    const c = Math.max(r.ponta ? 68 * this.k : 0, r.ponta ? 68 * this.k + u * 1.05 : u * 0.86);
    const andou = Math.max(0, c - r.c);
    this.cortar(r, Math.max(c, r.c - 40 * this.k), v * 0.9);
    r.c = c; r.raio = (12 + 9 * suave(entre(c / (260 * this.k), 0, 1))) * this.k; r.inclina += ((r.ponta ? -0.19 : entre(-v / 500, -0.25, 0.25)) - r.inclina) * 0.2;
    this.puxo = { x: r.ox + r.dx * c, y: r.oy + r.dy * c, dx: r.dx * 7 * this.k, dy: r.dy * 7 * this.k };
    this.andado += andou; this.rodar();
  }
  private andado = 0;

  /** A mão soltou. Puxada curta volta para o lugar. As outras correm até o fim e a tira sai voando. */
  soltar(vel = 0): Promise<boolean> {
    const r = this.ativo; this.ativo = null; this.puxo.dx = this.puxo.dy = 0;
    if (!r) return Promise.resolve(false);
    const base = r.ponta ? 68 * this.k : 0;
    const volta = r.c - base < 34 * this.k;
    const sai = this.saida(r);
    let ate = volta ? base : r.c + (90 + Math.min(240, vel * 170)) * this.k;
    if (!volta && ate > sai - 70 * this.k) ate = sai + 50 * this.k;
    return new Promise((ok) => {
      this.corridas.push({ r, t: 0, ms: volta ? 180 : entre((ate - r.c) * 0.9, 120, 260), de: r.c, ate, volta, fim: () => ok(!volta) });
      if (!volta) this.som.soltar();
      this.rodar();
    });
  }
  /** Distância até o rasgo sair da folha. */
  private saida(r: Rasgo) {
    const m = this.meiaCheia;
    const tx = r.dx > 0 ? (this.W + m * Math.abs(r.dy) - r.ox) / r.dx : r.dx < 0 ? (-m * Math.abs(r.dy) - r.ox) / r.dx : 1e5;
    const ty = r.dy > 0 ? (this.H + m * Math.abs(r.dx) - r.oy) / r.dy : r.dy < 0 ? (-m * Math.abs(r.dx) - r.oy) / r.dy : 1e5;
    return Math.min(tx, ty);
  }

  /** Rasga sozinho, para quem usa o botão ou o teclado. Cada vez vem de um lugar diferente. */
  async rasgarSozinho(): Promise<boolean> {
    const { W, H } = this, vez = this.tiras;
    const livre = this.rasgos.find((r) => r.ponta)?.estado === 'preso';
    const [x0, y0, x1, y1] = livre ? [this.pontaX, this.pontaY, W * 0.24, H * 0.6] : vez === 1 ? [W * 0.2, H * 0.24, W * 0.82, H * 0.42] : [W * 0.74, H * 0.3, W * 0.3, H * 0.62];
    this.comecar(x0, y0, x1 - x0, y1 - y0, livre);
    const ms = 430;
    await new Promise<void>((ok) => {
      let ini = 0;
      const passo = (agora: number) => {
        ini ||= agora;
        const t = Math.min(1, (agora - ini) / ms), s = t * t * (2 - t);
        this.puxar(x0 + (x1 - x0) * s, y0 + (y1 - y0) * s - Math.sin(s * 3) * 18 * this.k);
        if (t < 1 && !this.morto) requestAnimationFrame(passo); else ok();
      };
      requestAnimationFrame(passo);
    });
    return this.soltar(1.2);
  }

  // ------------------------------------------------------------------ explodir

  /** O que sobrou se abre em gomos a partir do livro e voa. "saltar" avisa a hora em que o livro pula. */
  explodir(saltar: () => void): Promise<void> {
    const { W, H, k, rnd } = this;
    for (const r of this.rasgos) if (r.estado === 'preso') { const de = r.c; this.cortar(r, de + 40 * k, 0, (u) => ponta(u, de, de + 40 * k)); this.voar(r); }
    this.aberta = true; this.linhasMudaram = true;
    this.assar(); this.restos(true);

    const cx = W * (this.largo ? 0.66 : 0.5), cy = H * 0.49, m = (FILAS - 1) * N * 4;
    const cima = this.linhas[m + N * 2], baixo = this.linhas[m + N * 2 + 1], gomos = 11, desvio = rnd() * 0.5;
    const ang = Array.from({ length: gomos }, (_, i) => ((i + (rnd() - 0.5) * 0.45) / gomos) * Math.PI * 2 + desvio);
    for (let i = 0; i < gomos; i++) {
      const a0 = ang[i], a1 = i + 1 < gomos ? ang[i + 1] : ang[0] + Math.PI * 2, meio = (a0 + a1) / 2, dx = Math.cos(meio), dy = Math.sin(meio);
      let longe = 0, lado = 0;
      for (let s = 0; s <= 8; s++) {
        const a = a0 + ((a1 - a0) * s) / 8, vx = Math.cos(a), vy = Math.sin(a);
        const t = Math.min(vx > 0 ? (W - cx) / vx : -cx / vx, vy > 0 ? (baixo + 60 * k - cy) / vy : (cima - 60 * k - cy) / vy);
        longe = Math.max(longe, t * Math.cos(a - meio)); lado = Math.max(lado, Math.abs(t * Math.sin(a - meio)));
      }
      const forca = 0.8 + rnd() * 0.5;
      this.pecas.push({
        fila: -1, gomo: [a0, a1, i + 1, ((i + 1) % gomos) + 1], ox: cx, oy: cy, dx, dy, caixa: [0, longe + 20 * k, -lado - 34 * k, lado + 34 * k],
        c: 0, raio: 16 * k, curva: Math.PI * 0.97, fimC: longe * (0.62 + rnd() * 0.2), pos: [0, 0, 0],
        vel: [dx * 900 * k * forca, (dy * 760 - 260) * k * forca, (250 + rnd() * 1050) * k], giro: [0, 0, 0],
        vgiro: [-dy * (2 + rnd() * 4), dx * (2 + rnd() * 4), (rnd() - 0.5) * 5], presa: 0.17 + rnd() * 0.07, idade: 0,
      });
    }
    this.explosao = { t: 0 };
    return new Promise((ok) => { this.fimExplosao = ok; this.saltar = saltar; this.desenhar(); this.rodar(); });
  }
  private saltar: (() => void) | null = null;

  /** Tira a tira da folha e joga no ar. */
  private voar(r: Rasgo) {
    const { k, rnd } = this; r.estado = 'saiu'; this.fechar(r);
    const c = r.c; r.raio = 0;
    this.pecas.push({
      fila: this.rasgos.indexOf(r) * 2, gomo: null, ox: r.ox, oy: r.oy, dx: r.dx, dy: r.dy, caixa: [0, c, r.baixo - 4, r.alto + 4],
      c, fimC: c, raio: 21 * k, curva: Math.PI, pos: [0, 0, 0],
      vel: [r.dx * 330 * k, (r.dy * 260 - 640) * k, (420 + rnd() * 300) * k], giro: [0, 0, 0],
      vgiro: [(r.dy + (rnd() - 0.5) * 0.8) * 3.2, (-r.dx + (rnd() - 0.5) * 0.8) * 3.6, (rnd() - 0.5) * 3.4], presa: 0, idade: 0,
    });
  }

  /** Mostra só a moldura rasgada, numa tela comum atrás do livro. */
  restos(manterPecas = false) {
    const { gl } = this;
    this.aberta = true; if (!manterPecas) this.pecas = [];
    if (this.linhas[(FILAS - 1) * N * 4 + 1] === 0) this.moldura();
    this.mandarLinhas(); gl.disable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); this.pintarFolha(2);
    this.sobra.width = this.canvas.width; this.sobra.height = this.canvas.height;
    this.sobra.getContext('2d')?.drawImage(this.canvas, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }
  /** Tira uma foto da folha rasgada, para os gomos usarem como estampa. */
  private assar() {
    const { gl } = this;
    gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, this.texAssada);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, this.canvas.width, this.canvas.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.tela2); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, null, 0);
    // A foto não pode ler a textura em que está sendo gravada, então ela sai do lugar enquanto isso.
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.texAssada, 0); gl.bindTexture(gl.TEXTURE_2D, null);
    this.mandarLinhas(); gl.disable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); this.pintarFolha(1);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, this.texAssada);
  }

  // ------------------------------------------------------------------ desenhar

  private mandarLinhas() {
    if (!this.linhasMudaram) return;
    const { gl } = this; this.linhasMudaram = false;
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.texLinhas);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, N, FILAS, 0, gl.RGBA, gl.FLOAT, this.linhas);
  }
  private pintarFolha(modo: 0 | 1 | 2) {
    const { gl, uf: u, rasgos } = this, n = MAX_RASGOS;
    const rasgo = new Float32Array(n * 4), faixa = new Float32Array(n * 2), dobra = new Float32Array(n * 4);
    rasgos.forEach((r, i) => {
      rasgo.set([r.ox, r.oy, r.dx, r.dy], i * 4); faixa.set([r.baixo, r.alto], i * 2);
      dobra.set([r.c, r.estado === 'saiu' || r.estado === 'livre' ? 0 : r.raio, r.inclina, r.centro], i * 4);
    });
    gl.useProgram(this.folha); gl.bindVertexArray(this.vaoFolha); gl.disable(gl.BLEND);
    gl.uniform1i(u.uQuantos, rasgos.length); gl.uniform4fv(u.uRasgo, rasgo); gl.uniform2fv(u.uFaixa, faixa); gl.uniform4fv(u.uDobra, dobra);
    gl.uniform4f(u.uPuxo, this.puxo.x, this.puxo.y, this.puxo.dx, this.puxo.dy); gl.uniform1i(u.uModo, modo);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  private pintarPecas() {
    const { gl, up: u, W, H } = this;
    if (!this.pecas.length) return;
    gl.useProgram(this.peca); gl.bindVertexArray(this.vaoPeca); gl.enable(gl.BLEND);
    const camera = Math.max(W, H) * 1.5;
    gl.uniform3f(u.uCamera, W / 2, H / 2, camera); gl.uniform2f(u.uMeio, W * (this.largo ? 0.66 : 0.5), H * 0.49);
    for (const sombra of [true, false]) {
      if (sombra) gl.disable(gl.DEPTH_TEST); else gl.enable(gl.DEPTH_TEST);
      gl.uniform2f(u.uDesvio, sombra ? -3 * this.e : 0, sombra ? 15 * this.e : 0);
      for (const p of this.pecas) {
        if (sombra && (this.explosao || p.gomo)) continue; // na explosão o livro já está por cima da folha
        const s = (p.c - p.caixa[0]) / 2, f = Math.min(s / p.raio, p.curva), resto = Math.max(0, s - p.raio * p.curva);
        const x = p.c - p.raio * Math.sin(f) - resto * Math.cos(f), z = p.raio * (1 - Math.cos(f)) + resto * Math.sin(f), v = (p.caixa[2] + p.caixa[3]) / 2;
        gl.uniform4f(u.uRasgo, p.ox, p.oy, p.dx, p.dy); gl.uniform4f(u.uCaixa, ...p.caixa); gl.uniform3f(u.uCurva, p.c, p.raio, p.curva);
        gl.uniform3f(u.uPivo, p.ox + p.dx * x - p.dy * v, p.oy + p.dy * x + p.dx * v, z); gl.uniform3f(u.uMove, ...p.pos);
        gl.uniformMatrix3fv(u.uGiro, false, girar(...p.giro)); gl.uniform1i(u.uFila, p.fila); gl.uniform1f(u.uForca, Math.exp(-p.pos[2] / (170 * this.k))); gl.uniform4f(u.uGomo, ...(p.gomo ?? [0, 0, 0, 0]));
        gl.drawElements(gl.TRIANGLES, this.indices, gl.UNSIGNED_SHORT, 0);
      }
    }
  }
  desenhar() {
    const { gl } = this;
    if (this.morto || gl.isContextLost()) return;
    this.mandarLinhas(); gl.disable(gl.DEPTH_TEST); gl.depthMask(true); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (!this.aberta) this.pintarFolha(0);
    this.pintarPecas();
  }

  // ------------------------------------------------------------------ tempo

  private rodar() { if (!this.quadro && !this.morto) this.quadro = requestAnimationFrame(this.passo); }
  private passo = (agora: number) => {
    this.quadro = 0;
    const real = agora - this.antes; this.antes = agora;
    const ms = real > 100 || real <= 0 ? 16 : real;
    this.cronometrar(real);
    if (this.andado > 0 || this.ativo) this.som.rasgar(this.andado / ms);
    this.andado = 0;

    for (const c of [...this.corridas]) {
      c.t = Math.min(1, c.t + ms / c.ms);
      const t = c.volta ? suave(c.t) : c.t, x = c.de + (c.ate - c.de) * t;
      c.r.inclina *= 0.8;
      if (c.volta) c.r.c = x; else { const inteiro = c.ate > this.saida(c.r); this.cortar(c.r, x, c.r.centro, inteiro ? undefined : (u) => ponta(u, c.de, c.ate)); }
      if (c.t < 1) continue;
      this.corridas.splice(this.corridas.indexOf(c), 1);
      if (!c.volta) this.voar(c.r);
      else if (c.r.ponta) c.r.estado = 'preso';
      else { c.r.estado = 'livre'; c.r.raio = 0; c.r.baixo = c.r.alto = 1e6; }
      c.fim();
    }

    let dt = ms / 1000;
    if (this.explosao) {
      const x = this.explosao; x.t += dt;
      // O tempo quase para quando o livro está mais perto da pessoa.
      dt *= x.t > 0.42 && x.t < 0.74 ? 0.22 : x.t >= 0.74 ? 1.25 : 1;
      if (this.saltar && x.t > 0.07) { const f = this.saltar; this.saltar = null; f(); }
    }
    for (const p of this.pecas) this.mover(p, dt);
    this.pecas = this.pecas.filter((p) => p.pos[1] < this.H * 1.5 && p.idade < 1.6);
    this.desenhar();

    if (this.explosao && !this.pecas.length) { this.explosao = null; this.fimExplosao?.(); this.fimExplosao = null; }
    if (this.ativo || this.corridas.length || this.pecas.length) this.rodar(); else this.som.calar();
  };
  private mover(p: Peca, dt: number) {
    const k = this.k; p.idade += dt;
    if (p.presa > 0) { // o gomo dobra para fora antes de se soltar
      p.presa -= dt; const t = entre(p.idade / (p.idade + Math.max(0, p.presa)), 0, 1);
      p.c = p.fimC * suave(t); p.raio = (16 + 30 * t) * k;
      return;
    }
    p.vel[1] += (p.gomo ? 3300 : 2000) * k * dt; p.vel[0] *= 1 - 0.7 * dt; p.vel[2] *= 1 - 0.5 * dt;
    for (let i = 0; i < 3; i++) { p.pos[i] += p.vel[i] * dt; p.giro[i] += p.vgiro[i] * dt; }
    p.raio += (95 * k - p.raio) * Math.min(1, dt * 4.5); p.curva += (1.5 - p.curva) * Math.min(1, dt * 3.5);
  }
  /** Se o aparelho não dá conta, baixa a nitidez do papel em vez de travar. */
  private cronometrar(ms: number) {
    if (ms > 100 || ms <= 0 || this.aberta) return;
    this.lentos = ms > 30 ? this.lentos + 1 : Math.max(0, this.lentos - 1);
    if (this.lentos < 6 || this.nitidez < 0.5) return;
    this.lentos = 0; this.nitidez *= 0.7; this.telaDoTamanho();
  }
  soltarMemoria() { cancelAnimationFrame(this.quadro); this.morto = true; this.gl.getExtension('WEBGL_lose_context')?.loseContext(); }
}

/** Matriz de giro nos três eixos, em colunas. */
function girar(x: number, y: number, z: number): Float32Array {
  const [a, b, c, d, e, f] = [Math.cos(x), Math.sin(x), Math.cos(y), Math.sin(y), Math.cos(z), Math.sin(z)];
  return new Float32Array([c * e, c * f, -d, b * d * e - a * f, b * d * f + a * e, b * c, a * d * e + b * f, a * d * f - b * e, a * c]);
}
