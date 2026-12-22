'use client';
import { useEffect, type RefObject } from 'react';

/** Com o teclado do celular aberto, a tela encolhe para caber em cima dele. Sem isso, a lista de livros fica escondida atrás. */
export function useAcimaDoTeclado(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const v = window.visualViewport;
    if (!v) return;
    const medir = () => {
      const el = ref.current;
      if (!el) return;
      const aberto = v.scale < 1.05 && document.documentElement.clientHeight - v.height > 120;
      el.style.top = aberto ? `${v.offsetTop}px` : '';
      el.style.height = aberto ? `${v.height}px` : '';
      el.style.bottom = aberto ? 'auto' : '';
    };
    v.addEventListener('resize', medir); v.addEventListener('scroll', medir);
    return () => { v.removeEventListener('resize', medir); v.removeEventListener('scroll', medir); };
  }, [ref]);
}

/** No celular, leva o campo para o topo da tela, para sobrar lugar para o que aparece embaixo dele. */
export function campoNoTopo(campo: HTMLElement) {
  if (!matchMedia('(pointer: coarse)').matches) return;
  setTimeout(() => campo.parentElement?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 320);
}
