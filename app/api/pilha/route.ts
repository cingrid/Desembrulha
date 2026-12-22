import { levaDaPilha } from '@/lib/pacotes';

const MAXIMO = 24;

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const semente = /^[a-z0-9]{1,12}$/.test(q.get('semente') ?? '') ? q.get('semente')! : 'pilha';
  const depois = /^[a-f0-9]{32}$/.test(q.get('depois') ?? '') ? q.get('depois')! : '';
  const quantos = Math.min(MAXIMO, Math.max(1, Number(q.get('quantos')) || MAXIMO));
  return Response.json(await levaDaPilha(semente, depois, quantos), { headers: { 'Cache-Control': 'no-store' } });
}
