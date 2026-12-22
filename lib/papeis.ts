// Os seis papéis do site. "avesso" é a cor de dentro e "tinta" é a cor do texto sobre ela.
export const PAPEIS = {
  esquilos: { nome: 'Esquilos', avesso: '#F0401F', tinta: '#15110F' },
  verde: { nome: 'Verde e azul', avesso: '#FF9EC0', tinta: '#0C3B22' },
  marmore: { nome: 'Marmorizado', avesso: '#9CCBFF', tinta: '#15110F' },
  ornamental: { nome: 'Ornamental', avesso: '#2440D6', tinta: '#FFF6E4' },
  listrado: { nome: 'Listrado', avesso: '#FFC814', tinta: '#15110F' },
  floral: { nome: 'Floral', avesso: '#0B5A3E', tinta: '#FF9EC0' },
} as const;

export type Papel = keyof typeof PAPEIS;
export const NOMES_PAPEIS = Object.keys(PAPEIS) as Papel[];
export const ehPapel = (v: unknown): v is Papel => typeof v === 'string' && Object.hasOwn(PAPEIS, v);
