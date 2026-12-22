// As frases do "Conta sem contar". Cada uma tem um cartão pronto em public/cards.
export const FRASES = {
  segredo: { frase: 'Eu já sei que livro é esse. Você não.', post: (r: string) => `“${r}” Eu já sei que livro é esse. Você não. Rasga aqui:` },
  desconhecido: { frase: 'Um desconhecido escolheu meu livro. E o seu?', post: () => 'Um desconhecido escolheu meu próximo livro, e eu só vi a capa depois de rasgar o pacote. E o seu, quem escolhe?' },
  escuro: { frase: 'Tirei meu próximo livro no escuro. Sua vez.', post: () => 'Tirei meu próximo livro no escuro. Sua vez:' },
  embrulhei: { frase: 'Embrulhei um livro pra um desconhecido. É você?', post: (r: string) => `“${r}” Embrulhei um livro pra um desconhecido. É você?` },
} as const;

export type Card = keyof typeof FRASES;
export const ehCard = (v: unknown): v is Card => typeof v === 'string' && Object.hasOwn(FRASES, v);
