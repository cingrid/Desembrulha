'use client';
import { useEffect, useRef, useState } from 'react';
import { guardarMeu, lembrar } from '@/lib/memoria';
import type { Papel } from '@/lib/papeis';
import { contaTitulo, MAX_RESENHA, MIN_RESENHA } from '@/lib/regras';
import type { LivroAchado, PacoteFechado } from '@/lib/tipos';

/** Tudo o que a pessoa preenche para embrulhar um livro. Usado na home e nas três telas do celular. */
export function useEnvio(papelInicial: Papel) {
  const [livro, setLivroPuro] = useState<LivroAchado>({ titulo: '', autor: '', capa: null });
  const [resenha, setResenhaPura] = useState('');
  const [papel, setPapel] = useState<Papel>(papelInicial);
  const [apelido, setApelido] = useState('');
  const [aviso, setAviso] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [pronto, setPronto] = useState<PacoteFechado | null>(null);
  const sobrenome = useRef<HTMLInputElement>(null);

  useEffect(() => setApelido(lembrar().apelido), []);

  const conta = contaTitulo(resenha, livro.titulo);
  const nota = conta ? 'Opa, você disse o título. Troque por outra pista.' : aviso || `${MAX_RESENHA - resenha.length} letras sobrando`;

  const enviar = async (): Promise<PacoteFechado | null> => {
    if (enviando || conta) return null;
    if (!livro.titulo.trim()) { setAviso('Falta dizer que livro é.'); return null; }
    if (resenha.trim().length < MIN_RESENHA) { setAviso('Escreva pelo menos uma frase.'); return null; }
    setEnviando(true); setAviso('');
    try {
      const r = await fetch('/api/pacotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...livro, resenha, papel, apelido, sobrenome: sobrenome.current?.value ?? '' }),
      });
      const dados = await r.json();
      if (!r.ok) { setAviso(dados.aviso ?? 'Não deu para enviar. Tente de novo.'); return null; }
      guardarMeu(dados.id, apelido.trim());
      setPronto(dados);
      return dados;
    } catch {
      setAviso('Sem conexão. Sua resenha continua aqui: tente de novo.');
      return null;
    } finally {
      setEnviando(false);
    }
  };

  return {
    livro, resenha, papel, apelido, nota, enviando, pronto, sobrenome, conta, enviar, setPapel, setApelido,
    setLivro: (l: LivroAchado) => { setLivroPuro(l); setAviso(''); setPronto(null); },
    setResenha: (t: string) => { setResenhaPura(t.replace(/\n+/g, ' ').slice(0, MAX_RESENHA)); setAviso(''); setPronto(null); },
    recomecar: () => { setLivroPuro({ titulo: '', autor: '', capa: null }); setResenhaPura(''); setPronto(null); setAviso(''); },
  };
}
export type Envio = ReturnType<typeof useEnvio>;

/** Campo que só robô preenche. Fica fora da tela e fora do teclado. */
export const campoIsca = { name: 'sobrenome', tabIndex: -1, autoComplete: 'off', 'aria-hidden': true, className: 'so-leitor' } as const;
