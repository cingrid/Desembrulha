// As frases da tela "Poste sem dar spoiler". Cada uma tem um cartão pronto em public/cards.
export const FRASES = {
  segredo: { frase: 'Eu já sei que livro é esse. Você não.', post: (r: string) => `“${r}” Eu já sei que livro é esse. Você não. Rasga aqui:` },
  desconhecido: { frase: 'Um desconhecido escolheu meu livro. E o seu?', post: () => 'Um desconhecido escolheu meu próximo livro, e eu só vi a capa depois de rasgar o pacote. E o seu, quem escolhe?' },
  escuro: { frase: 'Escolhi um livro só pela resenha. Sua vez.', post: () => 'Escolhi um livro só pela resenha. Sua vez:' },
  embrulhei: { frase: 'Indiquei um livro sem dizer o título. Quer descobrir?', post: (r: string) => `“${r}” Indiquei um livro sem dizer o título. Quer descobrir?` },
} as const;

export type Card = keyof typeof FRASES;
export const ehCard = (v: unknown): v is Card => typeof v === 'string' && Object.hasOwn(FRASES, v);
