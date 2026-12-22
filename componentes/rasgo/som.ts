// O som do papel é feito na hora, sem arquivo de áudio: chiado com estalos, mais rápido quando a mão é mais rápida.
// No iPhone, a chave de silencioso também cala este som.

type Contexto = BaseAudioContext;

export class Som {
  private ctx: Contexto | null = null;
  private saida!: GainNode;
  private chiado!: AudioBuffer;
  private filtro!: BiquadFilterNode;
  private volume!: GainNode;
  mudo = false;

  /** O navegador só libera som depois de um toque, então isto é chamado no primeiro toque. */
  acordar(ctx?: Contexto) {
    if (this.mudo && !ctx) return;
    try {
      if (!this.ctx) {
        this.ctx = ctx ?? new AudioContext();
        this.montar(this.ctx);
      }
      if (this.ctx instanceof AudioContext && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    } catch {
      this.ctx = null; // navegador sem som: a animação segue calada
    }
  }

  private montar(ctx: Contexto) {
    // Cada estalo é um pico que morre rápido. Muitos juntos soam como papel rasgando.
    const taxa = ctx.sampleRate, n = Math.floor(taxa * 1.6);
    this.chiado = ctx.createBuffer(1, n, taxa);
    const d = this.chiado.getChannelData(0);
    let pico = 0;
    for (let i = 0; i < n; i++) {
      if (Math.random() < 1100 / taxa) pico = Math.max(pico, Math.random() ** 3 * 1.4 + 0.12);
      d[i] = (Math.random() * 2 - 1) * (0.09 + pico);
      pico *= Math.exp(-1 / (taxa * 0.0011));
    }
    this.saida = ctx.createGain(); this.saida.gain.value = 0.9;
    const teto = ctx.createDynamicsCompressor(); teto.threshold.value = -10; teto.ratio.value = 8;
    const agudo = ctx.createBiquadFilter(); agudo.type = 'lowpass'; agudo.frequency.value = 7500; // papel não apita
    this.saida.connect(agudo).connect(teto).connect(ctx.destination);
    const fonte = ctx.createBufferSource(); fonte.buffer = this.chiado; fonte.loop = true;
    this.filtro = ctx.createBiquadFilter(); this.filtro.type = 'bandpass'; this.filtro.Q.value = 0.55; this.filtro.frequency.value = 2400;
    this.volume = ctx.createGain(); this.volume.gain.value = 0;
    fonte.connect(this.filtro).connect(this.volume).connect(this.saida); fonte.start();
  }

  /** Chamado a cada quadro enquanto a pessoa puxa. "v" é a velocidade em pixels por milissegundo. */
  rasgar(v: number, quando = this.ctx?.currentTime ?? 0) {
    if (!this.ctx || this.mudo) return;
    const f = Math.min(1, v / 2.4);
    this.volume.gain.setTargetAtTime(v < 0.02 ? 0 : 0.16 + 0.75 * f, quando, 0.018);
    this.filtro.frequency.setTargetAtTime(1300 + 2600 * f, quando, 0.03);
  }
  calar(quando = this.ctx?.currentTime ?? 0) { if (this.ctx) this.volume.gain.setTargetAtTime(0, quando, 0.03); }

  private rajada(t: number, dur: number, de: number, ate: number, forca: number) {
    const ctx = this.ctx!, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = this.chiado; s.playbackRate.value = 0.9 + Math.random() * 0.35;
    f.type = 'bandpass'; f.Q.value = 0.6; f.frequency.setValueAtTime(de, t); f.frequency.exponentialRampToValueAtTime(ate, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(forca, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(this.saida); s.start(t, Math.random() * 1.2, dur + 0.05);
  }
  private baque(t: number, de: number, ate: number, dur: number, forca: number) {
    const ctx = this.ctx!, o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(de, t); o.frequency.exponentialRampToValueAtTime(ate, t + dur);
    g.gain.setValueAtTime(forca, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.saida); o.start(t); o.stop(t + dur + 0.02);
  }

  /** A tira se soltando da folha. */
  soltar(t = this.ctx?.currentTime ?? 0) {
    this.calar(t);
    if (!this.ctx || this.mudo) return;
    this.rajada(t, 0.26, 1700, 4200, 2.2);
  }
  /** O papel explodindo. */
  explodir(t = this.ctx?.currentTime ?? 0) {
    this.calar(t);
    if (!this.ctx || this.mudo) return;
    this.baque(t + 0.1, 170, 46, 0.26, 0.8);
    for (let i = 0; i < 7; i++) this.rajada(t + 0.09 + i * 0.028 + Math.random() * 0.02, 0.2 + Math.random() * 0.16, 1300 + Math.random() * 1500, 3600 + Math.random() * 3000, 1.25);
    for (let i = 0; i < 6; i++) this.rajada(t + 0.42 + i * 0.1 + Math.random() * 0.05, 0.13, 2800, 2200, 0.24);
  }
  /** O livro parando no lugar. */
  pousar(t = this.ctx?.currentTime ?? 0) {
    if (!this.ctx || this.mudo) return;
    this.baque(t, 120, 52, 0.17, 0.75); this.rajada(t, 0.05, 900, 500, 0.5);
  }
}

/** Um som só para o site inteiro. */
export const som = new Som();

// No celular, o som só é liberado quando o dedo sai da tela. Por isso qualquer toque anterior já serve.
if (typeof window !== 'undefined') for (const e of ['pointerup', 'touchend', 'keydown']) window.addEventListener(e, () => som.acordar(), { passive: true });
