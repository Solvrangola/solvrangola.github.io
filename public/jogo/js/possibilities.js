/* ============================================================
   possibilities.js — procedural life textures
   Each life receives a motif, a gift, a wound, an object and a
   place. They return as small, human scenes between milestones.
   ============================================================ */
(function () {
  "use strict";
  const ALV = (window.ALV = window.ALV || {});

  const MOTIFS = [
    { key: "estrada", label: "a estrada", line: "A estrada voltou a chamar, como se soubesse o seu nome." },
    { key: "casa", label: "a casa", line: "A casa — a sua ou a que você carrega — voltou a ser o centro de tudo." },
    { key: "dinheiro", label: "o dinheiro", line: "O dinheiro apareceu como pergunta, não como resposta." },
    { key: "silencio", label: "o silêncio", line: "O silêncio voltou, mas desta vez não era vazio: era espera." },
    { key: "familia", label: "a família", line: "A família voltou a ocupar a mesa inteira." },
    { key: "trabalho", label: "o trabalho", line: "O trabalho pediu mais do que você tinha para dar." },
    { key: "fe", label: "a fé", line: "A fé apareceu sem igreja, no meio de uma tarde comum." },
    { key: "arte", label: "a arte", line: "A arte voltou a ser o único lugar onde as coisas faziam sentido." },
    { key: "corpo", label: "o corpo", line: "O corpo falou mais alto que a cabeça." },
    { key: "cidade", label: "a cidade", line: "A cidade mudou de ritmo, e você sentiu antes de entender." },
    { key: "amizade", label: "a amizade", line: "Uma amizade antiga voltou a bater na porta." },
    { key: "amor", label: "o amor", line: "O amor apareceu de novo, com outro rosto e a mesma pergunta." },
  ];

  const GIFTS = [
    { key: "escuta", label: "a escuta", line: "Você sempre soube ouvir o que as pessoas não diziam." },
    { key: "coragem", label: "a coragem", line: "Você tinha uma coragem que não pedia permissão." },
    { key: "paciencia", label: "a paciência", line: "Você sabia esperar o tempo das coisas." },
    { key: "palavra", label: "a palavra", line: "Você sabia dizer o que os outros só conseguiam sentir." },
    { key: "maos", label: "as mãos", line: "Suas mãos resolviam o que a palavra não alcançava." },
    { key: "memoria", label: "a memória", line: "Você lembrava de tudo, inclusive do que os outros preferiam esquecer." },
    { key: "riso", label: "o riso", line: "Seu riso abria portas que a seriedade fechava." },
    { key: "teimosia", label: "a teimosia", line: "Você não desistia fácil — às vezes isso era virtude, às vezes armadilha." },
    { key: "imaginacao", label: "a imaginação", line: "Você via mundos onde os outros viam paredes." },
    { key: "lealdade", label: "a lealdade", line: "Você era leal de um jeito que assustava e aquecia." },
    { key: "cuidado", label: "o cuidado", line: "Você cuidava antes de perguntar se podia." },
    { key: "duvida", label: "a dúvida", line: "Você duvidava de tudo, e isso te manteve acordado." },
  ];

  const WOUNDS = [
    { key: "abandono", label: "o abandono", line: "O abandono tinha deixado uma porta entreaberta dentro de você." },
    { key: "comparacao", label: "a comparação", line: "Você aprendeu cedo a se medir pelo olhar dos outros." },
    { key: "faltar", label: "o medo de faltar", line: "O medo de faltar dinheiro, afeto ou tempo nunca foi embora de todo." },
    { key: "violencia", label: "a violência", line: "Uma violência antiga ainda morava nos seus reflexos." },
    { key: "vergonha", label: "a vergonha", line: "A vergonha aparecia nos lugares mais improváveis." },
    { key: "perda", label: "a perda", line: "Uma perda antiga continuava a organizar suas escolhas." },
    { key: "excesso", label: "o excesso", line: "Você aprendeu a pedir demais porque nunca teve o bastante." },
    { key: "solidao", label: "a solidão", line: "A solidão era um quarto que você conhecia bem." },
    { key: "culpa", label: "a culpa", line: "A culpa chegava antes do perdão." },
    { key: "silencio", label: "o silêncio", line: "O silêncio da casa ainda falava mais alto que muitas vozes." },
    { key: "doenca", label: "a doença", line: "O corpo tinha sido o primeiro lugar onde o mundo cobrou." },
    { key: "mudanca", label: "a mudança", line: "Você mudou de lugar tantas vezes que deixou pedaços em cada um." },
  ];

  const OBJECTS = [
    { key: "radio", label: "um rádio", line: "O rádio antigo ainda funcionava; bastava girar o botão." },
    { key: "bicicleta", label: "uma bicicleta", line: "A bicicleta encostada na parede parecia esperar por você." },
    { key: "caderno", label: "um caderno", line: "Um caderno de capa gasta guardava frases que você não tinha coragem de dizer." },
    { key: "fotografia", label: "uma fotografia", line: "Uma fotografia dobrada no fundo da gaveta continuava olhando para você." },
    { key: "chave", label: "uma chave", line: "Uma chave que não abria mais nenhuma porta conhecida." },
    { key: "relogio", label: "um relógio", line: "Um relógio que atrasava sempre no mesmo minuto." },
    { key: "casaco", label: "um casaco", line: "Um casaco grande demais, de alguém que já tinha partido." },
    { key: "carta", label: "uma carta", line: "Uma carta que você nunca terminou de escrever." },
    { key: "disco", label: "um disco", line: "Um disco que só tocava a faixa que doía." },
    { key: "panela", label: "uma panela", line: "Uma panela que fazia a casa cheirar a infância." },
    { key: "bilhete", label: "um bilhete", line: "Um bilhete guardado no bolso, já sem tinta." },
    { key: "planta", label: "uma planta", line: "Uma planta que sobrevivia sem que ninguém entendesse como." },
  ];

  const PLACES = [
    { key: "cozinha", label: "a cozinha", line: "A cozinha era o último lugar onde todo mundo ainda cabia." },
    { key: "quintal", label: "o quintal", line: "O quintal guardava o que a casa não sabia dizer." },
    { key: "janela", label: "a janela", line: "A janela era o lugar de onde você via o mundo sem ser visto." },
    { key: "rua", label: "a rua", line: "A rua era o primeiro e o último professor." },
    { key: "onibus", label: "o ponto de ônibus", line: "O ponto de ônibus media as distâncias da sua vida." },
    { key: "escola", label: "a escola", line: "A escola ainda aparecia nos seus sonhos, com corredores maiores do que eram." },
    { key: "trabalho", label: "o trabalho", line: "O trabalho era o lugar onde você se tornava útil antes de se tornar inteiro." },
    { key: "igreja", label: "a igreja", line: "A igreja era o lugar onde você pedia e agradecia sem saber a diferença." },
    { key: "cemiterio", label: "o cemitério", line: "O cemitério era o lugar onde as histórias da família ficavam em silêncio." },
    { key: "estrada", label: "a estrada", line: "A estrada era uma promessa que nunca terminava." },
    { key: "mar", label: "o mar", line: "O mar aparecia na memória como uma coisa que você ainda devia a si mesmo." },
    { key: "quarto", label: "o quarto", line: "O quarto era o único lugar onde você podia ser exatamente o que era." },
  ];

  const TITLES = [
    "Uma coisa antiga voltou",
    "O ano em que você escolheu",
    "Pequenas decisões",
    "O que ficou da casa",
    "A vida pediu passagem",
    "Um lugar fora do mapa",
    "O peso de uma coisa pequena",
    "Quando ninguém estava olhando",
    "A pergunta que voltou",
    "O que você carregou",
    "Um ano sem placas",
    "A vida em voz baixa",
  ];

  const OPENERS = [
    "Naquele ano, a vida não veio com um grande acontecimento. Veio com uma coisa pequena que você não conseguiu ignorar.",
    "Havia dias em que o mundo parecia pedir uma decisão. Naquele ano, ele pediu.",
    "Foi um ano sem placas. Você só percebeu que tinha escolhido quando já estava do outro lado.",
    "A vida voltou a fazer perguntas antigas, com uma voz nova.",
    "Nada explodiu. Nada terminou. E, ainda assim, alguma coisa mudou de lugar.",
    "Você acordou com a sensação de que uma parte sua estava esperando em outro cômodo.",
    "O ano começou comum e terminou com uma pergunta que você não sabia onde guardar.",
    "Havia uma coisa que você vinha adiando. Naquele ano, ela deixou de caber no adiamento.",
  ];

  const CLOSERS = [
    "Você não sabia se aquilo era começo, repetição ou despedida. Só sabia que precisava responder.",
    "A vida não pediu uma resposta grande. Pediu uma pequena, dita em voz alta.",
    "Você olhou em volta e entendeu que o mundo não ia mudar sozinho.",
    "Havia gente demais dentro de você para caber em uma única escolha.",
    "O tempo não parou. Mas, por um instante, você parou.",
    "Depois daquele ano, nada seria exatamente igual — mesmo que ninguém de fora percebesse.",
  ];

  const ACTIONS = [
    {
      label: "Usar o que você tem de melhor",
      tone: "autonomia",
      fx: { proposito: 5, recursos: 2, traits: { C: 1, O: 1 } },
      outcome: (t) => "Você apoiou o peso em " + t.gift.label + ". Deu certo por um tempo; o cansaço veio depois, como sempre vem.",
    },
    {
      label: "Dizer a verdade, mesmo com a voz falhando",
      tone: "verdade",
      fx: { vinculos: 5, equilibrio: 3, traits: { A: 1 } },
      outcome: (t) => "A verdade saiu torta, mas saiu. Alguém ouviu. Isso mudou o peso de " + t.wound.label + ".",
    },
    {
      label: "Pedir ajuda a quem estava por perto",
      tone: "conexao",
      fx: { vinculos: 6, saude: 2, equilibrio: 2, traits: { A: 1 } },
      outcome: (t) => "Você estendeu a mão. Não foi humilhação; foi " + t.place.label + " voltando a ser um lugar de gente.",
    },
    {
      label: "Fazer o que sempre fez quando o medo chegou",
      tone: "fuga",
      fx: { equilibrio: -3, saude: -1, traits: { N: 1 } },
      outcome: (t) => "Você repetiu o gesto antigo. O alívio durou pouco; a pergunta ficou, maior que " + t.object.label + ".",
    },
    {
      label: "Arriscar uma coisa que ninguém entenderia",
      tone: "risco",
      fx: { proposito: 4, saude: -2, recursos: -1, traits: { O: 2, E: 1 }, risk: 4 },
      outcome: (t) => "Você arriscou. O mundo não aplaudiu; também não acabou. Você ficou com " + t.gift.label + " e uma história.",
    },
    {
      label: "Cuidar de alguém antes de cuidar de si",
      tone: "cuidado",
      fx: { vinculos: 6, proposito: 3, saude: -1, traits: { A: 2 } },
      outcome: (t) => "Você cuidou. " + t.place.label + " ficou mais quente, e você ficou com a conta que ninguém viu.",
    },
    {
      label: "Ficar em silêncio com o que estava sentindo",
      tone: "autonomia",
      fx: { equilibrio: 3, proposito: 2, traits: { O: 1 } },
      outcome: (t) => "Você ficou consigo. O silêncio não era vazio: era " + t.motif.label + " esperando uma palavra sua.",
    },
    {
      label: "Mudar uma coisa pequena na rotina",
      tone: "verdade",
      fx: { saude: 2, equilibrio: 2, proposito: 2, traits: { C: 1 } },
      outcome: (t) => "Você mudou pouco. Foi o suficiente para " + t.object.label + " deixar de mandar no seu dia.",
    },
    {
      label: "Voltar atrás e pedir outra chance",
      tone: "conexao",
      fx: { vinculos: 4, equilibrio: -1, traits: { A: 1, N: 1 } },
      outcome: (t) => "Você voltou. Nem tudo foi perdoado, mas " + t.gift.label + " encontrou uma porta aberta.",
    },
  ];

  function makeTexture(rng) {
    const pick = (arr) => arr[rng.int(0, arr.length - 1)];
    const motif = pick(MOTIFS);
    const gift = pick(GIFTS);
    const wound = pick(WOUNDS);
    const object = pick(OBJECTS);
    const place = pick(PLACES);
    return {
      motif, gift, wound, object, place,
      key: [motif.key, gift.key, wound.key, object.key, place.key].join("-"),
    };
  }

  function makeChoices(texture, rng) {
    const pool = ACTIONS.slice();
    const out = [];
    for (let i = 0; i < 3 && pool.length; i++) {
      const action = pool.splice(rng.int(0, pool.length - 1), 1)[0];
      out.push({
        label: action.label,
        tone: action.tone,
        fx: Object.assign({}, action.fx),
        outcome: action.outcome(texture),
      });
    }
    return out;
  }

  function makeTextureBeat(texture, age, rng) {
    const title = rng.pick(TITLES);
    const opener = rng.pick(OPENERS);
    const closer = rng.pick(CLOSERS);
    const text = [
      opener,
      texture.object.line,
      texture.motif.line,
      texture.place.line,
      texture.gift.line,
      texture.wound.line,
      closer,
    ].join(" ");
    return {
      id: "tex-" + age + "-" + texture.key,
      title,
      text,
      choices: makeChoices(texture, rng),
    };
  }

  function countScenes() {
    return MOTIFS.length * GIFTS.length * WOUNDS.length * OBJECTS.length * PLACES.length;
  }

  ALV.POSSIBILITIES = {
    MOTIFS, GIFTS, WOUNDS, OBJECTS, PLACES, TITLES,
    makeTexture, makeTextureBeat, countScenes,
  };
})();
