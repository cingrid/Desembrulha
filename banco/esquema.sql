-- Um livro pode ter vários pacotes: cada resenha é um pacote.
create table if not exists livros (
  id         text primary key,
  chave      text not null unique,          -- título + autor sem acento e em minúsculas, para não repetir livro
  titulo     text not null,
  autor      text not null default '',
  capa       text,
  criado_em  timestamptz not null default now()
);

create table if not exists pacotes (
  id         text primary key,
  livro_id   text not null references livros(id),
  resenha    text not null check (char_length(resenha) between 10 and 110),
  papel      text not null check (papel in ('esquilos','verde','marmore','ornamental','listrado','floral')),
  apelido    text check (char_length(apelido) <= 24),
  do_site    boolean not null default false, -- pacotes escritos por quem cuida do site
  escondido  boolean not null default false, -- vira true quando 3 pessoas diferentes denunciam
  criado_em  timestamptz not null default now()
);
create index if not exists pacotes_visiveis on pacotes (criado_em desc) where not escondido;
create index if not exists pacotes_livro on pacotes (livro_id);

create table if not exists denuncias (
  pacote_id  text not null references pacotes(id) on delete cascade,
  quem       text not null,                 -- IP embaralhado, nunca o IP puro
  motivo     text not null check (motivo in ('titulo','ofensa','propaganda')),
  criado_em  timestamptz not null default now(),
  primary key (pacote_id, quem)
);

-- Usada só para limitar quantos envios cada pessoa faz por hora.
create table if not exists envios (
  quem       text not null,
  acao       text not null,
  criado_em  timestamptz not null default now()
);
create index if not exists envios_quem on envios (quem, acao, criado_em);

-- Só o próprio site, que é o dono das tabelas, lê e grava. Sem isto, a "Data API" da Neon poderia
-- entregar as tabelas a qualquer pessoa que criasse uma conta nela.
alter table livros    enable row level security;
alter table pacotes   enable row level security;
alter table denuncias enable row level security;
alter table envios    enable row level security;
