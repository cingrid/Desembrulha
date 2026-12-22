import { guardarPacote } from '@/lib/pacotes';
import { dentroDoLimite, quem } from '@/lib/quem';
import { conferir } from '@/lib/regras';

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
  if (!(await dentroDoLimite(quem(req), 'pacote', POR_HORA))) {
    return Response.json({ aviso: 'Você já embrulhou muitos livros nesta hora. Volte daqui a pouco.' }, { status: 429 });
  }
  return Response.json(await guardarPacote(r.envio), { status: 201 });
}
