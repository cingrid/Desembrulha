import { buscarLivros } from '@/lib/busca';
import { dentroDoLimite, quem } from '@/lib/quem';

const POR_HORA = 200; // cada busca nova consulta sites de fora

export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get('q') ?? '').trim().slice(0, 100);
  if (q.length < 3) return Response.json({ livros: [] });
  if (!(await dentroDoLimite(quem(req), 'busca', POR_HORA))) return Response.json({ livros: [] }, { status: 429 });
  return Response.json({ livros: await buscarLivros(q) }, { headers: { 'Cache-Control': 'public, s-maxage=3600, max-age=300' } });
}
