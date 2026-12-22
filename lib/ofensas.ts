// Filtro de ofensas. Só o servidor usa: a lista não vai para o navegador de quem visita.
// A ideia é barrar xingamento contra alguém e contra grupos de pessoas, sem barrar palavrão solto
// ("que livro foda") nem resenha de livro que fala de racismo, prostituição ou de gente LGBT.
// Para barrar mais uma palavra, é só colocar em SEMPRE, sem acento e em minúscula.

/** Barradas em qualquer frase. Aceitam plural. */
const SEMPRE = `fdp filhodaputa fdputa vtnc vsf vaisefoder arrombado arrombada cuzao cuzona cuzoes traveco boiola baitola
viadinho viadagem bichinha retardado retardada mongoloide feminazi negrada judeuzada crioulada putinha putona
buceta bucetuda xereca xoxota piroca punheta punheteiro siririca boquete boqueteira
nigger nigga faggot`.split(/\s+/);

// Só ofendem quando são usadas contra alguém: "seu X", "você é um X".
const XINGA = 'puta|vadi[ao]|vagabund[ao]|idiota|imbecil|otari[ao]|babaca|trouxa|corn[ao]|escrot[ao]|nojent[ao]|desgracad[ao]|viado|bicha|debil mental|verme';
const TAMBEM_BICHO = 'vaca|burr[ao]|cadela|cachorra|macac[ao]|piranha|porc[ao]|baleia|jumento|jumenta|lixo|merda|bosta|animal|gord[ao]|pret[ao]|negr[ao]|judeu|judia|crioul[ao]';
const GRUPO = 'viado|bicha|gay|lesbica|sapatao|sapatoes|sapatona|travesti|trans|pret[ao]|negr[ao]|crioul[ao]|judeu|judia|indi[ao]|nordestin[ao]|gord[ao]|mulher|mulheres|evangelic[ao]|crente|macumbeir[ao]|muculman[ao]|autista|deficiente|favelad[ao]|imigrante|puta';
const SUJO = '(?:de merda|do caralho|imund[ao]s?|nojent[ao]s?|fedid[ao]s?|fedorent[ao]s?|desgracad[ao]s?|maldit[ao]s?)';

const FRASES = [
  'fi[li]h[ao]s? d[aeu](?: uma|ma)? putas?',
  '(?:vai|va|vao|vamos) (?:se |te |tudo )?(?:foder|fuder|fude|fode)',
  'fod[ae] se (?:voce|voces|seus?|suas?)',
  '(?:toma|tomar|tomem|enfia|enfiar|enfie) (?:tudo |isso |ele |esse livro |o livro )?no (?:seu |teu |meio do )?c ?u',
  '(?:chupa|chupe|mama) (?:meu|minha|aqui)',
  'se (?:mata|mate) (?:logo|seu|sua|lixo)', '(?:vai|va) se matar (?:logo|seu|sua|lixo)',
  `(?:seu|sua|seus|suas) (?:${XINGA})s?`,
  `(?:^|\\| )(?:seu|sua|seus|suas) (?:${TAMBEM_BICHO})s?(?: ${SUJO})?(?= \\||$)`, // "Leia, seu burro", mas não "João, sua vaca e um feijão"
  `(?:voce|vc|tu|voces|vcs) (?:e|eh|es|sao) (?:um |uma |uns |umas )?(?:${XINGA}|${TAMBEM_BICHO})s?`,
  '(?:e|eh) um (?:merda|bosta)', '(?:vai pro inferno|cala a boca|some daqui|morre) (?:seu|sua|seus|suas)',
  `(?:${GRUPO})s? ${SUJO}`,
  `(?:${GRUPO})s? (?:e|eh|sao) (?:tudo |tod[ao]s? |um |uma )*(?:doentes?|burr[ao]s?|lixos?|nojent[ao]s?|imund[ao]s?|vagabund[ao]s?|ladrao|ladroes|inferior|inferiores|pragas?|aberracao|aberracoes)`,
  `(?:mata|mate|matem) (?:esse|essa|esses|essas|todo|toda|todos os|todas as) (?:${GRUPO})s?`,
  'bando de (?:viados|bichas|gays|sapatoes|travestis|pret[ao]s|negr[ao]s|crioul[ao]s|judeus|indi[ao]s|nordestin[ao]s|putas|vagabund[ao]s|favelad[ao]s)',
  `(?:odeio|detesto|tenho nojo de) (?:os |as |esses |essas |todos os |todas as |tod[ao] )?(?:${GRUPO})s?`,
  `(?:morte (?:a|ao|aos|as)|morra|morram) (?:os |as |o |todos os |todas as )?(?:${GRUPO})s?`,
  `(?:${GRUPO})s? (?:tem|tinha|tinham|deve|devem|devia|deviam|merece|merecem) (?:que |de )?(?:morrer|apanhar)`,
  '(?:pret[ao]|negr[ao])s? macac[ao]s?', 'volta (?:pra|para a|para) (?:senzala|jaula)',
  'heil hitler', 'sieg heil', 'white power', 'fuck you', 'kill yourself',
].map((f) => new RegExp(f.startsWith('(?:^') ? `${f}(?= |$)` : `(?:^| )(?:${f})(?= |$)`));

const TROCAS: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', $: 's', '!': 'i' };
const semRepetir = (s: string) => s.replace(/(.)\1+/g, '$1');

/** Desfaz os disfarces comuns: acento, "v1ado", "v i a d o", "viaaado". A pontuação vira "|". */
function abrir(texto: string): string {
  return texto
    .normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[a-z0-9@$!*]+/g, (p) => (/[a-z]/.test(p) ? p.replace(/!+$/, '|').replace(/[013457@$!]/g, (c) => TROCAS[c]) : p))
    .replace(/(?<![a-z*])[a-z*](?:[\s._*-]+[a-z*](?![a-z*])){2,}/g, (p) => p.replace(/[^a-z]/g, ''))
    .replace(/([a-z])\1{2,}/g, '$1')
    .replace(/[^a-z0-9*\s_-]+/g, ' | ')
    .replace(/[\s_-]+/g, ' ').trim();
}

// "sua p*ta": o asterisco vira a letra que falta.
const COM_ASTERISCO = ['puta', 'putas', 'viado', 'viados', 'foder', 'fuder', 'vadia', 'bicha', 'bichas'];
const curtas = new Set(SEMPRE.map(semRepetir));
const cabe = (p: string, palavra: string) => /[a-z]/.test(p) && p.length > 3 && new RegExp(`^${p.replace(/\*+/g, '.{1,3}')}$`).test(palavra);
function palavraRuim(p: string): boolean {
  if (p.includes('*')) return SEMPRE.some((r) => cabe(p, r));
  const c = semRepetir(p);
  return curtas.has(c) || (c.endsWith('s') && curtas.has(c.slice(0, -1)));
}

export function temOfensa(texto: string): boolean {
  const t = abrir(texto).split(' ').map((p) => (p.includes('*') && COM_ASTERISCO.find((c) => cabe(p, c))) || p).join(' ');
  return t.split(' ').some(palavraRuim) || FRASES.some((f) => f.test(t));
}
