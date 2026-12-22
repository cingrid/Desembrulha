import assert from 'node:assert/strict';
import { test } from 'node:test';
import { temOfensa } from '../lib/ofensas.ts';

test('barra ofensa, também disfarçada', () => {
  const passou: string[] = [];
  for (const t of [
    'O autor é um filho da puta', 'filho de uma puta esse autor', 'FDP escreveu isso', 'f.d.p. escreveu isso', 'vai se foder com esse livro', 'vai tomar no cu', 'Vá tomar no c u',
    'seu viado, leia isso', 'Seu v1ado', 'coisa de v i a d i n h o', 'viadiiiinho lendo', 'sua puta', 'sua vagabunda', 'você é um idiota', 'vc é uma vaca', 'Leia, seu burro', 'Seu macaco',
    'bando de viados', 'preto imundo', 'negro macaco', 'odeio gays', 'odeio os judeus', 'morte aos judeus', 'gays têm que morrer', 'volta pra senzala', 'heil hitler sempre', 'mulher nojenta',
    'que arrombado', 'ARROMBADOS', 'cuzão', 'c*zão', 'cuuuzão', 'traveco', 'retardada mental', 'chupa minha rola', 'foto de buceta', 'se mata logo', 'esse autor é um arr0mb@do',
    'esse autor é um merda', 'todo gay é doente', 'nordestino é tudo burro', 'fiIho da puta', 'sua p*ta', 'mata esse judeu', 'vai pro inferno sua cadela', 'v!ado nojento', 'seus bostas', 'seu macaco imundo',
  ]) if (!temOfensa(t)) passou.push(t);
  assert.deepEqual(passou, []);
});

test('não barra palavrão solto nem assunto difícil', () => {
  const barrou: string[] = [];
  for (const t of [
    'Que livro foda!', 'Puta livro bom', 'É do caralho, leia agora', 'Porra, chorei no ônibus', 'Foda-se o final, amei o meio', 'Uma vida de merda contada com graça', 'Puta que pariu, que final',
    'Um velho, uma puta e noventa anos', 'Um menino viado crescendo no interior', 'Duas bichas atravessam o país', 'Uma travesti conta a própria vida', 'Ser mulher e negra em 1950', 'Um homem negro e o país que não o vê',
    'João, sua vaca e um feijão', 'Um velho e seu burro cruzam o sertão', 'Ela escreve sobre seu lixo e sua fome', 'O menino e seu macaco', 'Um bando de macacos toma a cidade', 'Um judeu escondido no porão',
    'Abriram a boceta de Pandora', 'Uma disputa entre deputadas', 'O aviador e o viaduto', 'Um corno ciumento conta a história', 'Ele odeia todo mundo. Eu também.', 'Ela mora com os índios', 'Vai se matar de rir',
    'Não morra antes de ler', 'Um cu do mundo cheio de gente boa', 'A culpa é do marido', 'Você é um leitor corajoso? Leia', 'Seu pai volta depois de morto', 'Cuidado: vicia', 'Rola um crime no trem', 'É um animal? É um homem?',
    'Ele vira bicho. A família só pensa no aluguel.', 'Uma mulher decide enterrar seu parente.', 'A 1ª guerra em 100 páginas!!!', 'Leia!!! 10/10', 'Um idiota de bom coração', 'Seu animal de estimação vai te olhar diferente', 'Sua merda de vida muda numa carta', 'Ela manda todos à merda no final', 'Os negros tinham que se esconder', 'Homens trans contam suas histórias', 'Esse mundo é uma merda', 'Ela mata o marido e janta', 'E a vida segue, e o amor não',
  ]) if (temOfensa(t)) barrou.push(t);
  for (const t of ['Memória de minhas putas tristes', 'Putas assassinas', 'O idiota', 'Bom-Crioulo', 'O mulato', 'A sutil arte de ligar o f*da-se', 'Orgulho e preconceito', 'Preto no branco', 'O judeu errante']) if (temOfensa(t)) barrou.push(t);
  assert.deepEqual(barrou, []);
});
