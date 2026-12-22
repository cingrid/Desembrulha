import { denunciar } from '@/lib/pacotes';
import { dentroDoLimite, quem } from '@/lib/quem';

const MOTIVOS = ['titulo', 'ofensa', 'propaganda'];

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { motivo } = await req.json().catch(() => ({}));
  if (!MOTIVOS.includes(motivo)) return Response.json({ aviso: 'Escolha um motivo.' }, { status: 422 });
  const pessoa = quem(req);
  if (!(await dentroDoLimite(pessoa, 'denuncia', 30))) return Response.json({ aviso: 'Você já denunciou muitos pacotes nesta hora.' }, { status: 429 });
  const achou = await denunciar((await params).id, pessoa, motivo);
  return achou ? new Response(null, { status: 204 }) : Response.json({ aviso: 'Este pacote não existe mais.' }, { status: 404 });
}
