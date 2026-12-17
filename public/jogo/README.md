# A Lei da Vida

Uma experiência narrativa em HTML, CSS e JavaScript puro. Você nasce em outra vida, escolhe, ama, perde e chega ao fim — ou transforma as pessoas da sua vida em cometas e assiste a um retrato de até dois minutos.

Não há build, servidor de aplicação, conta ou banco de dados. Tudo roda no navegador e fica salvo no próprio dispositivo.

## Como abrir

```bash
cd a-lei-da-vida
python3 -m http.server 12000
```

Depois abra <http://localhost:12000>. Também funciona publicado como site estático (GitHub Pages, Netlify, Vercel ou qualquer servidor de arquivos).

## O que tem dentro

### Criar história

- **Aleatório:** escolha classe baixa, média, rica ou elite. O algoritmo sorteia cidade, época, família, temperamento, apego e o jeito como o mundo trata você. A mesma classe nunca garante a mesma vida. São mais de **155 milhões de combinações de origem** (classes × mundos × estruturas familiares × profissões × nomes), multiplicadas pelas escolhas de cada vida.
- **Texturas de vida:** cada vida recebe um **motivo**, um **dom**, uma **ferida**, um **objeto** e um **lugar**. Eles voltam em **8 cenas procedurais** entre os grandes acontecimentos — são **248.832 combinações de cena** só nessa camada, cada uma com escolhas próprias. A textura aparece na lateral da tela e no Markdown exportado.
- **Personalizado:** você escreve seu nome, ano de nascimento, morte (opcional), lugar, tom e as pessoas da sua vida. Cada pessoa é adicionada em um formulário, **uma por vez, até 50**: nome, papel, ano de entrada, ano de saída, destino e uma frase de memória. O jogo transforma isso em capítulos, casamento, despedidas, reencontros e um final.

### Criar retrato

Cada pessoa vira um cometa. A viagem é **vertical**: o **Eu** fica no centro, o **pai à direita** e a **mãe à esquerda**. Todos sobem juntos, com caudas fluidas e movimento suave; a câmera acompanha e abre o enquadramento para ninguém desaparecer sem ser visto.

O ano de saída é o ano em que o cometa desvia; quem muda muda de cor devagar; quem some e volta, some e volta; quem se afasta muito pode voltar ou sumir de vez. O elenco também é montado **uma pessoa por vez, até 50**, no mesmo formulário do modo história. O filme tem no máximo **2 minutos**, com trilha generativa.

Cada retrato pode ser:

- assistido no navegador, com pausa, reinício e tela cheia;
- baixado como **pôster PNG** (1400 × 2000);
- gravado como **vídeo WebM** (VP9 + Opus) no próprio navegador;
- exportado como **JSON** para abrir em outra cópia do jogo.

### Meus arquivos

Histórias vividas, histórias personalizadas e retratos ficam no armazenamento local do navegador. Você pode abrir, exportar, importar e excluir cada arquivo. Nada é enviado para servidor nenhum.

## Exportar e enviar

- **História:** `.json` para reabrir no jogo; `.md` para ler e compartilhar.
- **Retrato:** `.webm` para enviar como vídeo; `.json` para reabrir/editar; `.png` para imprimir ou postar.

A gravação do vídeo acontece em tempo real e usa a tela do próprio navegador. Mantenha a aba visível durante os dois minutos. Navegadores baseados em Chromium (Chrome, Edge, Brave) e Firefox gravam WebM; Safari pode não oferecer gravação de vídeo, mas o pôster, o JSON e o Markdown continuam funcionando.

Se preferir produzir o vídeo em outra ferramenta, exporte o JSON do retrato, abra-o em uma cópia do jogo e grave a tela com OBS, QuickTime ou similar — ou use o próprio botão **Baixar filme**.

### Kit de vídeo

No botão **Exportar** (ou em **Kit de vídeo**, dentro do retrato), o jogo gera um `.zip` com:

- `kit.json` — a história, o retrato e os metadados de produção;
- `producao.html` — uma ficha de produção pronta, com os dados embutidos, instruções, checklist, campos para o operador e um botão **Abrir retrato no jogo**;
- `LEIA-ME.txt` — o passo a passo resumido.

O botão da ficha abre `index.html#kit=...`, que já inicia o retrato sem refazer a história. Se o link não funcionar, o `kit.json` pode ser importado em **Meus arquivos → Importar**. O admin grava a tela por até dois minutos e devolve ao usuário o vídeo, o pôster e o JSON. Nada é enviado a servidor nenhum: o kit é um arquivo local.

## Atlas visual

- Ilustrações SVG originais no herói, nos cartões de modo, nas classes sociais e no céu do retrato.
- Constelações vivas no fim da vida, na história personalizada e no painel lateral da vida.
- Movimento discreto: inclinação dos cartões, revelações ao rolar, números que chegam e poeira estelar.
- Tudo respeita `prefers-reduced-motion`; nenhuma imagem externa, nenhum rastreamento.

## Privacidade

- Sem contas, sem análise, sem rastreamento, sem Supabase.
- Dados no `localStorage` do navegador.
- O vídeo é renderizado e gravado localmente.

## Estrutura

```
a-lei-da-vida/
├── index.html
├── styles.css
├── sw.js               cache offline do jogo
└── js/
    ├── util.js          seed, RNG, datas, downloads
    ├── worlds.js        classes, cidades, famílias, nomes
    ├── psychology.js    traços, apego, estados e insights
    ├── events.js        biblioteca de eventos e escolhas
    ├── possibilities.js texturas procedurais (motivo, dom, ferida, objeto, lugar)
    ├── validate.js      validação e normalização de arquivos importados
    ├── engine.js        motor da vida, modo personalizado e exportações
    ├── portrait.js      filme de cometas, áudio, pôster e gravação
    ├── visuals.js       arte SVG, constelações vivas, inclinação e revelações
    └── app.js           navegação, formulários, biblioteca e controles
```

## Verificações rápidas

```bash
# Sintaxe dos módulos
for f in js/*.js sw.js; do node --check "$f"; done

# Servidor local
python3 -m http.server 12000
```

O fluxo principal foi testado com Chromium: nascimento nas quatro classes, escolhas até a morte, história personalizada, retrato, pôster, gravação WebM, exportação JSON/Markdown, kit ZIP, biblioteca local e retomada de rascunho.

## Compatibilidade

Feito para desktop e celular em orientação retrato. Funciona offline depois de carregado (service worker). Para a melhor experiência de retrato e gravação, use Chrome ou Edge em tela cheia.
