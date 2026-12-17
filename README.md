# SOLVRA — site institucional e catálogo de aplicações

Site institucional da SOLVRA — Comércio e Prestação de Serviços, Lda (Luanda, Angola), com catálogo de
aplicações, área de notícias, galeria e painel de administração protegido por palavra-passe.

Stack: Next.js 15 (App Router) + React 19 + TypeScript.

Dois modos de armazenamento, escolhidos pelas variáveis de ambiente:

| Modo | Quando | Onde fica o conteúdo |
| --- | --- | --- |
| Demonstração | sem `DATABASE_URL` | ficheiro `data/db.json` + `data/uploads/` |
| Produção | com `DATABASE_URL` | PostgreSQL (Supabase) + Supabase Storage |

O código é o mesmo nos dois modos: `src/lib/db.ts` expõe `readDb()` / `updateDb()` e delega no
ficheiro JSON ou no PostgreSQL (`src/lib/pg.ts`).

## Arrancar localmente

```bash
npm install
npm run build
npm start          # http://localhost:12000
```

Em desenvolvimento: `npm run dev` (também na porta 12000).

O conteúdo de demonstração (aplicações, notícias, galeria, mascotes, imagens e fichas técnicas em PDF)
é gerado automaticamente no primeiro arranque. Para o regenerar, apague `data/db.json` e `data/uploads/`.

## Acesso ao painel

- URL: `/admin/login` (botão **Dojean** no rodapé)
- Com `SUPABASE_URL` definido, o login usa a conta do **Supabase Auth**: email e palavra-passe dessa
  conta, e o acesso só é concedido se o **UID** estiver autorizado (`ADMIN_UID` ou `public.admins`).
  Não existe palavra-passe local nem credencial temporária.
- Sem Supabase (modo demonstração), a palavra-passe inicial vem de `ADMIN_PASSWORD` ou é gerada
  aleatoriamente em `data/.admin-initial-password`.

Variáveis de ambiente (ver `.env.example`): `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `SESSION_SECRET` (obrigatório
em produção), `SITE_URL`.

## Painel

| Área | O que faz |
| --- | --- |
| Painel | Resumo, últimas alterações e atalhos |
| Aplicações | Criar, editar, publicar/despublicar e eliminar apps; cada app gera uma página própria |
| Notícias | Criar, editar, publicar e eliminar notícias |
| Galeria | Imagens da página `/galeria`, do carrossel do rodapé (6 s por imagem, com pausa), da faixa do rodapé e das mascotes |
| Empresa | Designação social, NIF, contactos, endereço, redes sociais e parceiros |
| Mensagens | Pedidos recebidos pelo formulário de contacto |
| Segurança | Alteração de email e palavra-passe do administrador |

## Base de dados e Supabase (produção)

O modo de produção usa PostgreSQL (Supabase) para o conteúdo e Supabase Auth + Storage para o acesso
e para os ficheiros. Sem estas variáveis o site continua a funcionar em modo demonstração.

### 1. Criar o projeto no Supabase

1. Crie um projeto em <https://supabase.com>.
2. Em **Project Settings → Database → Connection string**, copie a URI (modo *Session pooler*).
3. Em **Storage**, crie um bucket chamado `media` marcado como público.

### 2. Aplicar o esquema

```bash
export DATABASE_URL="postgresql://postgres.<ref>:<password>@aws-0-<região>.pooler.supabase.com:5432/postgres"
npm run db:migrate
```

`npm run db:migrate` aplica os ficheiros de `supabase/migrations/` por ordem e registra cada um em
`schema_migrations`, por isso pode ser repetido sem risco.

O esquema cria as tabelas `apps`, `news`, `messages`, `gallery`, `site_settings`, `site_meta`,
`admin_users`, `admins` e `schema_migrations`, com RLS ligado:

- leitura pública apenas de conteúdo publicado (`apps`, `news`, `gallery`) e das definições do site;
- `messages`, `admins` e `admin_users` sem acesso para `anon`/`authenticated`;
- todas as escritas passam pela chave de serviço usada no servidor (nunca no browser).

### 3. Conteúdo inicial

O site arranca **vazio de propósito**: só os dados institucionais da empresa são criados. As
aplicações, notícias e imagens são adicionadas no painel. Não há conteúdo fictício na base de dados.

```bash
npm run db:migrate           # esquema + endurecimento (0001 a 0003)
npm run db:seed              # copia data/db.json para a base de dados
npm run db:demo              # OPCIONAL: carrega conteúdo de demonstração (scripts/demo-data.json)
```

Para ver o site com conteúdo de exemplo em modo local (JSON), arranque com `SOLVRA_DEMO=1`.

### 3.1. O que a base de dados garante

| Mecanismo | Efeito |
| --- | --- |
| `public.rate_limits` + `rate_limit_hit()` | Limites de login e de contacto partilhados por todas as instâncias (não se perdem num deploy) |
| `public.audit_log` + triggers | Registo de quem criou, alterou ou apagou cada aplicação, notícia, imagem, definição e administrador |
| Colunas `search` (GIN, português) | Pesquisa em texto integral pronta para crescer |
| Restrições `check` | Slugs, tamanho de mensagens e formato de email validados pela própria base de dados |
| Bucket `media` público | Imagens e documentos servidos pelo Supabase Storage |
| RLS | `anon` só lê conteúdo publicado; mensagens, contas e auditoria ficam inacessíveis ao cliente |

### 3.2. Configuração aplicada no projeto Supabase

Estes ajustes já estão feitos no projeto `SOLVRA` (região `eu-west-1`) e devem ser repetidos em
qualquer projeto novo:

- `disable_signup: true` — ninguém cria conta pela chave pública; só o administrador definido existe.
- `site_url: https://solvra.co.ao` e lista de redirecionamentos com o domínio, o preview e `localhost`.
- Email do administrador confirmado (`email_confirmed_at`), para o login não ser bloqueado.
- Bucket `media` público, criado pela migração `0003_production.sql`.

As chaves do projeto (`SUPABASE_ANON_KEY` e `SUPABASE_SERVICE_ROLE_KEY`) ficam **apenas** no
`.env.local` e nas variáveis de ambiente do alojamento — nunca no repositório.

### 3.3. Cópias de segurança

O projeto está no plano gratuito: não há cópias diárias nem PITR. Para produção a sério, ative o
plano Pro (cópias diárias) e o add-on PITR no painel do Supabase — nenhuma destas opções se ativa
por SQL nem pela API de gestão.

### 4. Administrador com Supabase Auth

1. Em **Authentication → Users**, crie o utilizador do administrador (email + palavra-passe).
2. Copie o **UID** desse utilizador e registe-o como administrador autorizado:

```sql
insert into public.admins (uid, email, role)
values ('<UID-do-utilizador>', 'admin@solvra.co.ao', 'owner')
on conflict (uid) do update set email = excluded.email;
```

Em alternativa, defina `ADMIN_UID` nas variáveis de ambiente — nesse caso só esse UID entra, sem
consultar a tabela. A palavra-passe do administrador passa a ser gerida no Supabase
(`/admin/seguranca` atualiza a conta através da Admin API).

### 5. Variáveis de ambiente

```env
DATABASE_URL=postgresql://...            # obrigatório para sair do modo demonstração
SUPABASE_URL=https://<ref>.supabase.co   # Supabase Auth
SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...            # só no servidor
ADMIN_UID=                               # opcional (UID autorizado)
SUPABASE_STORAGE_BUCKET=media
SESSION_SECRET=<48 caracteres aleatórios, mínimo 32>
SITE_URL=https://solvra.co.ao
```

Sem `SUPABASE_URL` o login usa as credenciais locais (`ADMIN_EMAIL` / `ADMIN_PASSWORD`, guardadas em
`admin_users` quando existe `DATABASE_URL`).

### 6. Publicar no Vercel

1. Importe o projeto.
2. Defina as variáveis acima em **Settings → Environment Variables** — `SESSION_SECRET` é obrigatória:
   sem ela o login do painel recusa-se a arrancar (um segredo por instância invalidaria as sessões).
3. Deploy. Com `DATABASE_URL` definido, o conteúdo e os uploads persistem entre deploys e instâncias.

As páginas de listagem usam ISR (5 minutos) e são revalidadas após cada gravação no painel. As páginas
de detalhe (`/aplicacoes/[slug]`, `/noticias/[slug]`) são dinâmicas para que uma aplicação apagada
deixe de existir de imediato (sem 404 em cache). O painel e a pesquisa são sempre dinâmicos.

## Segurança

- Sessão em cookie `solvra_session` (`httpOnly`, `sameSite=lax`, `secure` em produção), assinada com
  HMAC-SHA256 usando `SESSION_SECRET`, com validade de 7 dias.
- Login limitado por IP (8), por conta (10) e globalmente (120) em 10 minutos — o limite por conta
  protege mesmo quando o cabeçalho `X-Forwarded-For` é falsificado.
- Rotas de escrita validam `Origin` (middleware + verificação na rota).
- Upload validado por assinatura de ficheiro (magic bytes) e SVG com script é rejeitado; ficheiros SVG
  são servidos como `attachment` para não correrem na origem do site.
- `/media` serve por streaming, com `Range` e `ETag`, sem bloquear o processo.
- Com Supabase Auth, as credenciais são verificadas pelo Supabase (API GoTrue quando existe
  `SUPABASE_ANON_KEY`; caso contrário comparação bcrypt com `auth.users`) e o UID tem de constar em
  `public.admins` ou coincidir com `ADMIN_UID`.
- Palavras-passe locais guardadas com `scrypt` (sal aleatório por conta).
- Escritas na base de dados apenas no servidor, com a chave de serviço; RLS impede leitura pública de
  mensagens e de contas.
- Ligações SQL sempre parametrizadas; o conteúdo é validado em `src/lib/validate.ts` e
  `src/lib/gallery.ts` antes de chegar à base de dados.

## Estrutura

```
src/app/(site)      páginas públicas
src/app/admin       painel (login + área reservada)
src/app/api         rotas REST (login, apps, notícias, galeria, empresa, contacto, upload)
src/app/media       entrega de ficheiros de data/uploads
src/components      componentes de interface
src/lib             tipos, persistência (JSON/PostgreSQL), autenticação, geração de imagens/PDF
supabase/migrations esquema SQL versionado
scripts             migrações e seed da base de dados
```

### Logotipo e identidade

O logotipo é a arte original da empresa em PNG, com fundo removido (transparente), definido num único
sítio — `src/components/Logo.tsx` — com três variantes: `compact` (cabeçalho e rodapé), `mono` (fundo
escuro) e `full` (com a assinatura "COMÉRCIO E PRESTAÇÃO DE SERVIÇOS, Lda").

Ficheiros em `public/brand/`:

| Ficheiro | Uso |
|---|---|
| `logo-solvra.png` | versão completa com assinatura, fundo claro |
| `logo-solvra-compacto.png` | barras + SOLVRA, cabeçalho e rodapé |
| `logo-solvra-branco.png` | texto a branco para fundos escuros (barras coloridas) |
| `capa-solvra.png` / `operacao-solvra.png` | imagens de destaque da home e da empresa |

O favicon é `src/app/icon.png` (512×512) e `src/app/apple-icon.png` (180×180), recortados das barras.
Cores: azul `#0B5CD5`, vermelho `#E01B24`, amarelo `#F7B500`, verde `#12A150`, azul-marinho `#0A2540`.

