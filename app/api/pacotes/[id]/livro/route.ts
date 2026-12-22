import { livroDoPacote } from '@/lib/pacotes';

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const livro = await livroDoPacote((await params).id);
  if (!livro) return Response.json({ aviso: 'Este pacote não existe mais.' }, { status: 404 });
  return Response.json(livro, { headers: { 'Cache-Control': 'private, max-age=60', 'X-Robots-Tag': 'noindex' } });
}
