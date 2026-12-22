import { buscarLivros } from '@/lib/busca';
import { temOfensa } from '@/lib/ofensas';
import { guardarPacote } from '@/lib/pacotes';
import { dentroDoLimite, quem } from '@/lib/quem';
import { chaveLivro, conferir } from '@/lib/regras';

const POR_HORA = 20;

export async function POST(req: Request) {
  let corpo: Record<string, unknown>;
  try {
    corpo = await req.json();
    if (!corpo || typeof corpo !== 'object' || Array.isArray(corpo)) throw new Error();
  } catch {
    return Response.json({ aviso: 'O envio chegou incompleto. Tente de novo.' }, { status: 400 });
  }
  // Campo invisível no formulário: pessoa não preenche, robô preenche.
  if (corpo.sobrenome) return Response.json({ aviso: 'Não deu para enviar.' }, { status: 400 });

  const r = conferir(corpo);
  if (!r.ok) return Response.json({ aviso: r.aviso }, { status: 422 });
  const { titulo, autor, resenha, apelido } = r.envio;
  if (temOfensa(resenha)) return Response.json({ aviso: 'Tem uma ofensa no texto. Troque e mande de novo.' }, { status: 422 });
  if (apelido && temOfensa(apelido)) return Response.json({ aviso: 'Não dá para usar esse apelido. Escolha outro.' }, { status: 422 });
  if (!(await dentroDoLimite(quem(req), 'pacote', POR_HORA))) {
    return Response.json({ aviso: 'Você já indicou muitos livros nesta hora. Volte daqui a pouco.' }, { status: 429 });
  }
  // Existe livro com palavrão no título. Se o texto parece ofensa, só passa quando a busca acha esse livro.
  if (temOfensa(titulo) || temOfensa(autor)) {
    const base = chaveLivro(titulo, '');
    const existe = !temOfensa(autor) && (await buscarLivros(titulo)).some((l) => chaveLivro(l.titulo, '') === base);
    if (!existe) return Response.json({ aviso: 'Não achei esse livro. Confira o título e o autor.' }, { status: 422 });
  }
  return Response.json(await guardarPacote(r.envio), { status: 201 });
}
