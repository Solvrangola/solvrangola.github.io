# AGENTS.md

## Project

SOLVRA — site institucional e catálogo de aplicações (pt-PT, Angola/Luanda), inspirado no padrão visual da Broadcom.
Next.js (App Router) + TypeScript, com dois modos de persistência: ficheiro JSON (demonstração) ou PostgreSQL/Supabase (produção).

## Comandos

```bash
npm run build      # build de produção
npm start          # serve em http://localhost:12000 (porta fixa no script)
npx tsc --noEmit   # verificação de tipos
npm run db:migrate # aplica supabase/migrations/*.sql (precisa de DATABASE_URL)
npm run db:seed    # copia data/db.json para o PostgreSQL (precisa de DATABASE_URL)
./scripts/up.sh    # garante o servidor no ar (idempotente; corre em tmux "solvra")
```

Quando o contentor é reiniciado, o processo do Next morre e o link público devolve 502. Diagnóstico: `curl -s -o /dev/null -w '%{http_code}' http://localhost:12000/` (000 = sem servidor). Recuperar: `./scripts/up.sh`.

## Estrutura

- `src/app/(site)/*` — páginas públicas (home, aplicacoes, solucoes, empresa, suporte, contactos, noticias, pesquisa).
- `src/app/admin/*` — área reservada: login, painel, CRUD de aplicações e notícias, mensagens, segurança.
- `src/app/api/*` — rotas REST (login/logout, apps, notícias, upload, contacto).
- `src/lib/db.ts` — API de persistência (`readDb`, `updateDb`, `publicApps`, `publicNews`, `siteSettings`, `galleryBy`) + geração de assets SVG/PDF no seed. Escolhe o backend: JSON (`data/db.json`) sem `DATABASE_URL`, PostgreSQL com `DATABASE_URL`.
- `src/lib/pg.ts` — backend PostgreSQL (`pg`): leitura de todas as tabelas, escrita por transação com `pg_advisory_xact_lock` e diff por linha (upsert/delete). Mantém a forma `Database` para o resto do código não mudar.
- `src/lib/supabase.ts` — Supabase Auth (REST GoTrue: `signInWithPassword`, Admin API para alterar email/palavra-passe) e Storage (upload para o bucket `media`).
- `src/lib/auth.ts` — sessão em cookie HMAC (`solvra_session`); com Supabase Auth valida credenciais no Supabase e exige o UID em `admins` ou `ADMIN_UID`.
- `supabase/migrations/0001_init.sql` — esquema + RLS; `scripts/migrate.mjs` e `scripts/seed.mjs` são os executores.
- Todo o código que lê dados é assíncrono: `await readDb()`, `await publicApps()`, etc.
- `src/lib/gallery.ts` / `gallery-options.ts` — validação da galeria no servidor e constantes client-safe (`PLACEMENTS`, `PLACEMENT_LABELS`).
- `src/lib/art.ts` — geradores de capas SVG (`buildCoverSvg` faz o cálculo do tamanho do título e quebra em duas linhas) e das mascotes (`buildMascotPortrait`, personagens 640x800 com acessórios por pilar).
- `data/uploads/` — ficheiros servidos em `/media/...`.
- `src/components/FooterGallery.tsx` — carrossel do rodapé (3 s por imagem) + faixa de imagens.
- `src/app/(site)/galeria/page.tsx` — galeria pública (imagens + mascotes).
- `/admin/empresa` — dados legais, contactos, redes sociais e parceiros (`/api/admin/settings`).
- `/admin/galeria` — CRUD de imagens com `placement` (`galeria` | `carrossel` | `rodape` | `mascote`).

## Notas

- `data/db.json` é semeado automaticamente quando não existe. Apagar `data/db.json` + `data/uploads/` regenera todo o conteúdo de demonstração (útil depois de alterar `art.ts`).
- Com `DATABASE_URL`, o seed corre na primeira leitura quando as tabelas estão vazias (transação + advisory lock, sem duplicar em arranques simultâneos). Se `SUPABASE_URL` e a chave de serviço existirem, os assets gerados são enviados para o bucket `media` e as linhas ficam com URLs absolutos.
- O seed escreve os assets com `fs.writeFileSync`; o servidor não os regenera se o ficheiro já existir.
- Login do painel: conta do Supabase Auth (`SUPABASE_URL`) autorizada pelo UID em `ADMIN_UID` /
  `public.admins`; sem Supabase, modo demonstração com palavra-passe gerada em
  `data/.admin-initial-password` (nunca há credencial por omissão no código).
- `SESSION_SECRET` (mín. 32 caracteres) é obrigatória em produção/Vercel; `SITE_URL` define o domínio
  usado em `robots.txt`, `sitemap.xml` e Open Graph.
- Sessão: cookie `solvra_session` assinado com segredo em `data/.session-secret`.
- Coberturas de notícias sem imagem recebem uma capa gerada automaticamente na rota `PUT /api/admin/news/[id]`.
- As mascotes são SVGs gerados no seed (4:5). Para usar fotografias, carregar em Admin → Galeria com `placement: mascote`.
- `/media/*` responde com `must-revalidate` + ETag; as imagens da galeria levam `?v=<createdAt>` para invalidar cache quando o ficheiro muda.
- Em Vercel (`process.env.VERCEL`) o diretório de dados passa para `/tmp/solvra-data` e é semeado no primeiro pedido: as escritas do admin não persistem entre instâncias. Em produção usar `DATABASE_URL` + Supabase Storage.
- `PGSSLMODE=disable` é necessário em PostgreSQL local; URLs Supabase/Neon/Render ativam SSL automaticamente.
- Teste local com PostgreSQL: `pg_ctlcluster 17 main start`, base `solvra`, `DATABASE_URL=postgres://... PGSSLMODE=disable npm run db:migrate` e depois `npm start` com a mesma variável.
- Parceiros, contactos e redes sociais são dados editáveis em `/admin/empresa`; o seed não inventa parceiros (lista vazia).

## Servidor local (importante)

- `scripts/serve.sh` corre `next start` em ciclo. Ao reconstruir, matar o ciclo antigo antes
  (`pkill -f scripts/serve.sh; pkill -f "next-server \(v15"`), senão o processo antigo segura a
  porta 12000 e serve HTML/CSS do build anterior (sintoma: `/_next/static/css/<hash>.css` devolve 404
  e as páginas aparecem sem estilos).
- `data/config.json` (carregado por `loadDeployConfig`) contém `DATABASE_URL`, `SUPABASE_*`,
  `ADMIN_UID` e `SESSION_SECRET`. Com esse ficheiro presente o site usa PostgreSQL; `data/db.json`
  fica vazio e não é a fonte de verdade.
- Para QA do painel sem palavra-passe: gerar o cookie `solvra_session` com HMAC-SHA256 sobre o
  payload `{sub, uid, iat, exp}` usando `SESSION_SECRET` (`src/lib/auth.ts`).
- `next start` não revalida páginas estáticas: depois de criar conteúdo no admin é preciso esperar
  `revalidate` (300 s) ou reiniciar para ver as alterações públicas.

## Jogo `public/jogo/` (A Lei da Vida)

- HTML/CSS/JS puro, sem build. `index.html` carrega `util.js` → `engine.js` → `psychology.js` → `events.js` → `worlds.js` → `possibilities.js` → `validate.js` → `visuals.js` → `trends.js` → `app.js`.
- `engine.js` guarda `state.snapshots` (uma entrada `{year, age, stats}` por escolha) a par de `history`/`timeline`/`flags`; `validate.js` sanitiza `snapshots` (máx. 400) e aceita saves antigos sem o campo.
- `trends.js` expõe `ALV.TRENDS` (`series`, `summary`, `readings`, `sparkline`, `trendBadge`, `mount`): gráfico SVG com escala automática, legenda que isola séries, períodos (toda a vida / 25 / 10 anos), tooltip e leituras geradas a partir dos dados.
- UI: `#openTrends` na HUD (cada cartão de estado recebe sparkline + badge de tendência em `renderStats`) e painel `#endTrends` no ecrã final (`renderEnd` chama `ALV.TRENDS.mount`).
- `scene.js` expõe `ALV.SCENE` (`attach`, `set`, `refresh`, `destroy`): desenha o cenário em canvas atrás do ecrã de vida. `set({ worldKey, stage, seed })` escolhe o tipo (`city`/`coast`/`rural`/`mansion`/`interior` via `KIND_BY_WORLD`) e a luz (`dawn`/`day`/`dusk`/`night` via `TIME_BY_STAGE`), com parallax de ponteiro, poeira e vinheta. Respeita `prefers-reduced-motion` (frame estático).
- Ecrã de vida é um HUD de visual novel: `#lifeScene` (canvas), `.hud` (capítulo `#beatStage`, nome, ano, ações), `#lifeProgress`, `#stats` (tiras compactas), `#narrative` (cartão), `#lifeJournal` (diário com timeline/constelação/semente/textura). `renderLife` atualiza progresso e cenário; `showChapterVeil` faz a transição de capítulo.
- Atalhos no ecrã de vida: `1`–`4` escolhem, `Enter` continua, `J` abre o diário, `Esc` fecha, clique fora do cartão continua.
- Ritmo: `STAGE_BEATS` (8 eventos), `TEXTURE_AGES` (4), perdas limitadas a 2 → ~21 beats por vida. O retrato em cometas dura 30 s por omissão (`#ptDuration`, `Portrait.duration`), com botão `#pSkip`.
- Memória narrativa: escolhas marcam `fx.flags` (ex.: `rua`, `traiu`, `saiu_de_casa`) e eventos declaram `condition: (s) => !!s.flags.x`. Como o plano nasce no parto, a troca é resolvida em `E.remixBeat(state)` (chamado em `renderLife` e `choose`): beat condicional com condição falsa é substituído por um incondicional da mesma fase; beat incondicional cede lugar a um condicional satisfeito, no máximo 3 vezes por vida (`state.memoryCount`). `buildPlan` passa `{ ignoreConditions: true }` para o plano poder ser corrigido depois.
- Os efeitos numéricos ficam escondidos atrás de `#fxToggle` ("Ver efeitos"), com preferência em `localStorage.alv.fx`; `syncFxToggle()` sincroniza botão e lista.
- Reserva de eventos: 85 eventos no `POOL` (primeira 8, infância/adolescência/juventude/adulto/meio 12, maturidade 9, velhice 8), sem ids repetidos — verificar com um `Set` antes de acrescentar.
- `sw.js` usa cache versionada (`alv-shell-vN`): subir o número sempre que se alteram assets do jogo. Ficheiros novos em `public/` só são servidos depois de reiniciar o `next start`.

## Roleta de sorteio `/sorteio`

- `src/lib/prizes.ts` é o catálogo (client-safe): 14 prémios com `kind: "ativo" | "campanha"` e `weight`.
  Só os ativos têm peso; os de campanha aparecem no disco e na legenda, mas nunca são atribuídos.
  Pesos atuais: Nada 40, Parceria Free 20, ADXmoney 18, 50 Kz 12, 0,1 USD 6 (≈41,7 / 20,8 / 18,8 / 12,5 / 6,3 %).
- `src/lib/sorteio.ts` (server-only, `node:crypto`) sorteia com `randomInt` e gera código `SLV-XXXXXX`.
  Não importar este módulo em componentes client — usar `@/lib/prizes` (o webpack falha com `node:crypto`).
- `POST /api/sorteio` valida origem, limita a 10 pedidos/10 min por IP (`lib/ratelimit`) e devolve
  `{ prize: { id, label, note }, code }`. A página importa `PRIZES` para a legenda e os cartões de prémio.
- Apresentação: o disco, a legenda e os cartões mostram os 14 prémios em pé de igualdade (sem revelar que
  só cinco podem sair) e não há tabela de probabilidades — decisão de marketing do cliente. A distinção
  `kind` existe apenas no código.
- `src/components/Roleta.tsx` desenha o disco em SVG (14 setores, ativos em azul, campanha em navy),
  roda com `transform` + transição de 5,2 s e para no setor devolvido pelo servidor (jitter dentro do setor).
  Limite de uma volta por dia em `localStorage.solvra.roleta.ultimo`; o resultado aparece num modal com código.
- Acesso: link "Sorteio" no header (classe `nav-link-accent`), link no footer e faixa `roleta-band` na home.

## Som ambiente do jogo

- `public/jogo/js/audio.js` expõe `ALV.AUDIO` (`toggle`, `start`, `stop`, `setStage`, `arm`): pad de dois
  osciladores com filtro modulado, ruído filtrado e sinos aleatórios, tudo sintetizado (sem ficheiros).
- Arranca só depois de um gesto (política de autoplay); a preferência fica em `localStorage.alv.sound`
  e `arm()` retoma-a no primeiro clique/tecla. `renderLife` chama `ALV.AUDIO.setStage(stageKey)` para
  descer o tom ao longo da vida. Botão `#lifeSoundBtn` na HUD (`aria-pressed`, classe `is-on`).

## Termos do sorteio

- Texto único em `src/lib/sorteio-termos.ts` (`SORTEIO_TERMOS`), usado pela página `/sorteio/condicoes`
  e pelo PDF `GET /api/sorteio/regulamento` (`buildDocumentPdf`, várias páginas, Helvetica/WinAnsi).
- `buildDocumentPdf` normaliza travessões e aspas curvas (`plain()`), porque o WinAnsi não os tem —
  sem isso o texto sai com espaços vazios no PDF.
- Ligações: faixa no fim de `/sorteio` (`.roleta-terms`), footer ("Termos do sorteio") e sitemap.
- `.btn-gold` é o botão dourado para fundos escuros (hero dos termos); `.btn-outline-light` para o secundário.

## Disponibilidade do link público

- O túnel `work-1-...prod-runtime.all-hands.dev` continua válido; o 502 acontece quando o processo Node
  morre (reinício do contentor mata o tmux, o `serve.sh` e o `next-server`).
- `./scripts/up.sh` volta a pôr o site em :12000. `scripts/watchdog.sh` (corre com `setsid nohup`)
  verifica a cada 30 s e chama `up.sh` quando o site não responde; log em `.watchdog.log`.
- `serve.sh` já reinicia o `next start` em ciclo quando o processo cai; o watchdog cobre o caso de o
  `serve.sh`/tmux desaparecer.

## Publicar na Vercel

- `scripts/deploy-vercel.sh` publica uma pré-visualização. Move `.env.local`, `data/config.json` e
  `data/db.json` para /tmp antes do deploy (restaura no fim) — sem isso as credenciais viajam no pacote
  e o build liga-se ao Postgres local, deixando HTML com URLs de ficheiros que não existem na Vercel.
- `.vercelignore` exclui config, db.json, `.env*`, `public/downloads`, `scripts`.
- `outputFileTracingExcludes: { "/**": ["./data/**/*", "./.env*"] }` é obrigatório: o Next traça estes
  caminhos e o Vercel falha com `ENOENT readlink` quando o `.vercelignore` os exclui.
- `src/middleware.ts` usa `runtime: "nodejs"`; a Vercel recusa Edge em deployments anónimos.
- Sem token, `vercel deploy --temporary` cria um URL `*.tmp.now` válido 1 h e imprime um link de
  "claim" (pessoal, não partilhar). Com `VERCEL_TOKEN` o script publica em produção na conta.
- Sem `DATABASE_URL` o site arranca em modo demo: conteúdo gerado em /tmp, edições do admin não
  persistem entre invocações, e `/api/admin/login` responde 401 (falta ADMIN_UID/SESSION_SECRET).
- `data/uploads` fica de fora pelo `.gitignore`; por isso `ensureDemoAssets()` (db.ts) regenera os
  ficheiros em /tmp quando `/media/...` não os encontra. Nomes de capa são determinísticos
  (`assetSuffix`), senão cada instância gerava nomes diferentes e as imagens davam 404.

## Produção (Vercel)

- Projeto `solvra-site`, equipa `adexpress-projects`; produção em **https://solvra-angola.vercel.app**.
- Variáveis na Vercel (produção): `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`,
  `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_UID`, `SESSION_SECRET`. Sem elas o site cai em modo demo.
- A base guarda caminhos `/media/...`; quando o ficheiro não existe no servidor a rota `/media`
  redireciona para o objeto público do Supabase. `scripts/publish-media.mjs` sobe `data/uploads`
  para o bucket e resolve qualquer 404 de imagem (projetos não passam por `publishAssets`).
- Publicar: `VERCEL_TOKEN=... ./scripts/deploy-vercel.sh` (com token publica em produção;
  sem token cria pré-visualização anónima que expira em 1 h).
- `vercel link` acrescenta `VERCEL_OIDC_TOKEN` ao `.env.local`; o script de deploy move esse
  ficheiro para /tmp, por isso não vai no pacote.

## Pesquisa (`/pesquisa`)

- `src/lib/search.ts` constrói o índice a partir do Postgres/JSON (`buildSearchIndex`) e junta
  conteúdo estático: páginas, as 4 soluções (`src/lib/solucoes.ts`), FAQ de suporte
  (`src/lib/suporte-faq.ts`), termos do sorteio, parceiros e dados de contacto.
- Cobre aplicações, downloads de cada aplicação, projetos, notícias, galeria, soluções, ajuda,
  parceiros e páginas institucionais.
- `fold()` baixa para minúsculas e remove acentos preservando o comprimento, para o realce
  (`<mark>`) alinhar com o texto original. `runSearch` usa AND por omissão e cai para OR
  (`match: "any"`) quando não há resultados exatos.
- Sem termo, a página mostra as aplicações (predefinição pedida pelo cliente).
- `PGPOOL_MAX` limita o pool `pg` (2 por processo): o pooler do Supabase em modo sessão corta
  nas 15 ligações e o build em paralelo esgotava-as.
- CSP em `next.config.ts` permite `connect-src https://*.supabase.co` para o prefetch dos
  ficheiros alojados no Storage.

## Analítica e comentários

- Migração `supabase/migrations/0005_analytics.sql`: tabelas `public.events` (type, path, label,
  target, referrer, device, country, session, created_at) e `public.comments`
  (status `pendente|aprovado|rejeitado`).
- `src/lib/analytics.ts`: `trackEvent`, `analyticsOverview(days)`, `recentEvents`,
  `purgeOldEvents` (365 dias, no máximo 1×/hora), CRUD de comentários. Sem `DATABASE_URL`
  devolve estruturas vazias em vez de rebentar.
- `POST /api/track` (204, sem auth, 300/min por IP): deriva dispositivo do user-agent, país de
  `x-vercel-ip-country`, cria o cookie httpOnly `solvra_sid` (1 ano) para visitantes distintos.
- `src/components/Tracker.tsx` (montado em `(site)/layout.tsx`): envia `view` por navegação,
  `search` em `/pesquisa?q=`, e classifica cliques em `download` (ficheiros `/media/` ou extensões),
  `outbound` e `click` (elementos `[data-track]` ou com classe `btn`). Respeita `doNotTrack`.
- Formulários de contacto e parcerias registam `form` no servidor.
- `POST /api/comments` (5/10 min por IP, honeypot `website`); comentários entram como
  `pendente` e só aparecem no site depois de aprovados em `/admin/comentarios`.
- `CommentsSection` é usado nas fichas de aplicação e nas notícias.
- Painéis: `/admin/analitica` (KPIs 7/30/90 dias, gráfico de visitas, rankings, eventos
  recentes) e `/admin/comentarios` (moderação). Ambos protegidos por `requireAdmin`.

## Pacote de código para entrega

`public/downloads/solvra-site.zip` (excluído em `.vercelignore`, por isso só existe na sandbox).
Gerar de novo com `zipfile` incluindo `src`, `supabase`, `scripts`, `public` (sem `downloads`),
`package.json`, `package-lock.json`, `tsconfig.json`, `next.config.ts`, `vercel.json`, `README.md`,
`.gitignore`, `.vercelignore`, `.env.example`; nunca incluir `data/` nem `.env*`.

## Entretenimento

- Página `/entretenimento` reúne os jogos (A Lei da Vida e Roleta SOLVRA); o título é amarelo
  (`--yellow`) sobre o hero escuro. As antigas faixas `game-band` e `roleta-band` da home foram
  removidas, com o CSS respetivo.
- O item de menu "Entretenimento" usa `.nav-link-fun` (fundo amarelo) e substituiu "Sorteio";
  o sorteio continua acessível pelo rodapé, pelo menu móvel e pela própria página.
- Estilos em `globals.css` (`ent-hero`, `ent-card`, `ent-notes`, `ent-cta`); entrada na pesquisa
  (`pagina-entretenimento`) e no `sitemap.ts`.

## SEO

- `src/lib/seo.ts` gera JSON-LD (Organization, WebSite, SoftwareApplication, NewsArticle,
  CreativeWork, BreadcrumbList, ItemList, FAQPage); `src/components/JsonLd.tsx` injeta-o.
- Cada página tem `alternates.canonical` próprio. Não definir `alternates` no layout raiz nem
  `openGraph` numa página sem repetir `images` — Next substitui o objeto e perde o og:image.
- `src/app/opengraph-image.tsx` gera a imagem social 1200×630; `/pesquisa` é `noindex` e fica
  fora do `sitemap.ts`.
- `SITE_URL` está definida na Vercel (`https://solvra-angola.vercel.app`); `src/lib/site.ts` cai
  para `VERCEL_PROJECT_PRODUCTION_URL` e depois para o domínio Vercel.
- `scripts/indexnow.mjs` submete o sitemap ao IndexNow; a chave vive em `public/<chave>.txt`.
- `scripts/build-pages.mjs` gera `pages-dist/` (espelho estático, canónico para o domínio
  principal) usado pelo workflow `.github/workflows/pages.yml`.
- Deploy: `/workspace/.deploy/prod.sh` (fora do repositório). Move `.env.local`,
  `data/config.json` e `.git` para fora antes de publicar — sem isso a Vercel rejeita o deploy
  por o autor do commit não pertencer à equipa.

## Publicação

- Produção: Vercel `solvra-angola` (equipa `adexpress-projects`) → https://solvra-angola.vercel.app
- Repositório: GitHub `Solvrangola/solvrangola.github.io` (branch `main`).
- Espelho estático: https://solvrangola.github.io/ (workflow `pages.yml`; sem admin nem API).

## Conteúdo

- Só entra conteúdo real. Não existe gerador de projetos fictícios (removido em `2d5c0f7`).
  Projetos e aplicações nascem em branco no admin e são preenchidos à mão.
- `ProjectRecord.document` / `documentLabel` (migração `0007_project_download.sql`) definem o
  botão de download na página `/projetos/[slug]`.
- A home mostra os projetos publicados em carrossel (`src/components/ProjectsCarousel.tsx`);
  sem projetos publicados a secção desaparece.

## Segurança

- Escrita na base de dados só pelo servidor: `anon`/`authenticated` têm apenas SELECT
  (ver `supabase/migrations/0006_security.sql`). Nunca conceder INSERT/UPDATE/DELETE a `anon`.
- Eventos suspeitos em `public.security_events`, escritos por `src/lib/security-log.ts`
  (rotas) e `src/lib/security-beacon.ts` (middleware, via REST para não arrastar `pg`).
  Visíveis em `/admin/seguranca`.
- CSRF: `src/middleware.ts` valida a origem em todos os pedidos de escrita a `/api/*`;
  cada rota repete a verificação com `rejectForeignOrigin` (assíncrona, para o registo persistir).
- Segredos: só em variáveis de ambiente (`sensitive`, apenas produção). Nunca em
  `NEXT_PUBLIC_*`, nunca no bundle cliente, nunca em `data/config.json` versionado.
- CSP em `next.config.ts`: `script-src` mantém `'unsafe-inline'` (bootstrap do Next);
  `frame-src` limitado a YouTube-nocookie e Vimeo.
