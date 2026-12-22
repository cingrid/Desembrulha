import test from 'node:test';
import assert from 'node:assert/strict';
import { arroba, arrumarAchados, capaPermitida, chaveLivro, conferir, contaTitulo } from '../lib/regras.ts';

const base = { titulo: 'Dom Casmurro', autor: 'Machado de Assis', resenha: 'Um narrador que jura contar a verdade.', papel: 'esquilos' };
const aviso = (extra: object) => { const r = conferir({ ...base, ...extra }); return r.ok ? null : r.aviso; };

test('aceita um pacote normal e guarda apelido vazio como nulo', () => {
  const r = conferir({ ...base, apelido: '  ' });
  assert.ok(r.ok);
  assert.equal(r.envio.apelido, null);
});
test('percebe o título com outra caixa, sem acento e no meio da frase', () => {
  assert.ok(contaTitulo('Li ILIADA e chorei', 'Ilíada'));
  assert.ok(contaTitulo('dom  casmurro, que livro', 'Dom Casmurro'));
  assert.ok(contaTitulo('o grande sertao todo', 'Grande sertão: veredas'));
});
test('não confunde pedaço de palavra nem título muito curto', () => {
  assert.ok(!contaTitulo('uma mulher emaranhada', 'Emma'));
  assert.ok(!contaTitulo('ela vai embora', 'Ela'));
});
test('recusa o que não segue as regras', () => {
  assert.match(aviso({ titulo: ' ' })!, /que livro/);
  assert.match(aviso({ resenha: 'curta' })!, /uma frase/);
  assert.match(aviso({ resenha: 'a'.repeat(111) })!, /110/);
  assert.match(aviso({ resenha: 'Dom Casmurro é bom demais' })!, /título/);
  assert.match(aviso({ resenha: 'compre em www.loja.com agora' })!, /link/);
  assert.match(aviso({ papel: 'toString' })!, /papel/);
  assert.match(aviso({ apelido: 'x'.repeat(25) })!, /apelido/);
});
test('aceita exatamente 110 letras', () => assert.equal(aviso({ resenha: 'a'.repeat(110) }), null));
test('só aceita capa das buscas', () => {
  assert.ok(capaPermitida('https://covers.openlibrary.org/b/id/123-L.jpg'));
  assert.ok(capaPermitida('https://books.google.com/books/content?id=abc&img=1'));
  assert.equal(capaPermitida('https://exemplo.com/x.jpg'), null);
  assert.equal(capaPermitida('javascript:alert(1)'), null);
  assert.equal(capaPermitida('https://covers.openlibrary.org.mal.com/b/id/1-L.jpg'), null);
});
test('mesmo livro tem a mesma chave', () => {
  assert.equal(chaveLivro('Dom Casmurro (Edição de bolso)', 'Machado de Assis'), chaveLivro('dom casmurro', 'MACHADO DE ASSIS'));
});
test('arroba válida', () => {
  assert.equal(arroba('@leituramanifesta'), 'leituramanifesta');
  assert.equal(arroba('Ana Maria'), null);
  assert.equal(arroba('<script>'), null);
});
test('arruma os livros achados: junta repetido, ordena e tira o que não tem a ver', () => {
  const l = (titulo: string, autor: string, capa: string | null = null) => ({ titulo, autor, capa });
  const areia = arrumarAchados('capitaes da areia', [l('Capitães da Areia', 'Jorge Leal Amado de Faria', 'c1'), l('Jorge Amado', 'Maria da Conceição Coelho', 'c2'), l('Capitães da areia', 'Jorge Amado')]);
  assert.deepEqual(areia, [l('Capitães da Areia', 'Jorge Amado', 'c1')]);
  const meia = arrumarAchados('a biblioteca da meia-noite', [l('The Midnight Library', 'Matt Haig', 'a'), l('A Biblioteca da Meia Noite', 'Matt Haig', 'b'), l('Evangelho Eterno III', '', 'c'), l('Os Mist\uFFFDrios', 'X')]);
  assert.deepEqual(meia.map((x) => x.titulo), ['A Biblioteca da Meia Noite']);
  assert.equal(arrumarAchados('harry pot', [l('Harry Potter e a pedra filosofal', 'J. K. Rowling')]).length, 1);
  assert.equal(arrumarAchados('machado de assis', [l('Dom Casmurro', 'Machado de Assis'), l('Quincas Borba', 'Machado de Assis')]).length, 2);
  assert.equal(arrumarAchados('midnight', [l('A Biblioteca da Meia Noite', 'Matt Haig', 'b')]).length, 1, 'sem nenhum bom, mostra o que veio');
});
test('recusa link e telefone em qualquer campo, sem confundir com título de verdade', () => {
  assert.match(aviso({ titulo: 'Ganhe dinheiro em golpe.com' })!, /link/);
  assert.match(aviso({ autor: 'https://golpe.com' })!, /link/);
  assert.match(aviso({ resenha: 'Chama no zap (11) 99999-9999 agora' })!, /telefone/);
  for (const titulo of ['1984', '2001: uma odisseia no espaço', 'Brasil 1889-1930', 'Dr. Jekyll e Mr. Hyde', 'O ano de 1808', 'S.', 'R.U.R.']) assert.equal(aviso({ titulo }), null, titulo);
  assert.equal(aviso({ autor: 'J. R. R. Tolkien' }), null);
});
