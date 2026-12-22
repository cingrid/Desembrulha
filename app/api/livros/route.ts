import { buscarLivros } from '@/lib/busca';

export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get('q') ?? '').trim().slice(0, 100);
  if (q.length < 3) return Response.json({ livros: [] });
  return Response.json({ livros: await buscarLivros(q) }, { headers: { 'Cache-Control': 'public, s-maxage=3600, max-age=300' } });
}
