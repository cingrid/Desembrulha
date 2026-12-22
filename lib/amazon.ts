/** Só avisa que o link é de afiliado quando ele é mesmo. */
export const temAfiliado = () => !!process.env.AMAZON_TAG?.trim();

/** Busca do livro na Amazon do Brasil, com o ID de associado quando ele estiver configurado. */
export function linkAmazon(titulo: string, autor: string): string {
  const u = new URL('https://www.amazon.com.br/s');
  u.searchParams.set('k', `${titulo} ${autor}`.trim());
  u.searchParams.set('i', 'stripbooks');
  const tag = process.env.AMAZON_TAG?.trim();
  if (tag) u.searchParams.set('tag', tag);
  return u.href;
}
