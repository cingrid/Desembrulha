# Me Indica Um Livro

Escolha seu próximo livro sem ver a capa. Uma pessoa embrulha um livro com uma resenha curta, sem dizer o título. Outra escolhe pela resenha, rasga o papel e descobre o livro.

## O que tem aqui

| Endereço | O que faz |
| --- | --- |
| `/` | Home: seis pacotes, formulário para embrulhar, regras |
| `/pilha` | A pilha: um pacote por vez, em ordem sorteada |
| `/mural` | Todos os pacotes numa parede, que carrega aos poucos |
| `/p/[id]` | Um pacote. É o endereço que vai no post |
| `/p/[id]/contar` | Escolher a frase e postar no Twitter |
| `/embrulhar` | Livro, resenha e papel em três telas |
| `/papeis` | Papéis guardados neste aparelho |

- **Next.js** para as telas e para a API, no mesmo projeto.
- **Postgres** para livros, pacotes e denúncias.
- **WebGL** para o papel que rasga (`componentes/rasgo`). O som também é feito ali, sem arquivo de áudio.

## Rodar no computador

Precisa de Node 22 ou mais novo e de um banco Postgres.

```bash
npm install
cp .env.example .env.local   # preencha DATABASE_URL
npm run banco                # cria as tabelas e, se o banco estiver vazio, os seis primeiros pacotes
npm run dev                  # abre em http://localhost:3000
```

Outros comandos: `npm run teste` (regras do formulário), `npm run tipos` (confere os tipos), `npm run build` (versão final).

## No ar

O projeto `desembrulha` da Vercel está ligado a este repositório. Cada envio para a branch `main` atualiza o site. Antes de montar o site, o deploy roda `banco/preparar.mjs`, que cria as tabelas que faltarem no banco Neon. O site e o banco rodam em São Paulo (`vercel.json`).

## Variáveis

| Nome | Obrigatória | Para que serve |
| --- | --- | --- |
| `DATABASE_URL` | sim | Endereço do banco |
| `SEGREDO` | não | Embaralha o IP usado no limite de envios. Sem ele, o site usa o endereço do banco |
| `AMAZON_TAG` | para receber comissão | Seu ID de associado da Amazon. Sem ele, o site não diz que o link é de afiliado |
| `SITE_URL` | não na Vercel | Endereço do site, usado na imagem do post |
| `GOOGLE_BOOKS_KEY` | não | Melhora a busca de livros brasileiros. Sem ela, só a Open Library é usada |

## Regras que o código garante

- O título não vai para o navegador na página fechada nem no post. Ele só é pedido quando o pacote está na frente da pessoa.
- A resenha tem de 10 a 110 letras, não pode ter o título e não pode ter link. O navegador avisa e o servidor confere de novo.
- Cada pessoa pode embrulhar 20 livros por hora.
- Um pacote sai da pilha quando três pessoas diferentes denunciam.
- Só entram capas da Open Library e do Google Books.

## Celular, tablet e PC

É um site só, com três desenhos. A tela escolhe sozinha qual usar.

- **Celular em pé**: até 560 px de largura (ou 760 px, se a tela estiver em pé).
- **Tablet em pé**: a partir de 600 px de largura, com letras e botões maiores.
- **PC, tablet e celular deitados**: quando a largura é maior que a altura.

Os cortes de tela ficam nos arquivos `.module.css` de cada componente. `lib/teclado.ts` faz a tela caber em cima do teclado do celular.

## Com muitos pacotes

Testado com 1.000 e com 20.000 pacotes. A lista vem em levas de até 24, em ordem embaralhada por uma semente, sem repetir nem pular. No mural, só o que está perto da tela é desenhado.

## Onde mexer

- Quantas tiras a pessoa rasga antes de abrir: `TIRAS` em `componentes/pacote/Pacote.tsx`
- Textos das frases do Twitter: `lib/frases.ts`
- Papéis e cores: `lib/papeis.ts` e `public/papeis`
- Regras do formulário: `lib/regras.ts` (com testes em `testes/`)
- Primeiros pacotes: `banco/preparar.mjs`

A fonte é a Anybody, com licença aberta (`app/fontes/LICENCA-Anybody.txt`).
