/* ============================================================
   psychology.js — traits, attachment, states and life insights
   ============================================================ */
(function () {
  "use strict";
  const ALV = (window.ALV = window.ALV || {});
  const U = ALV.U;

  const TRAITS = {
    O: { key: "O", name: "Abertura", low: "preferia o conhecido", high: "olhava o mundo como quem abre janelas" },
    C: { key: "C", name: "Conscienciosidade", low: "deixava a vida decidir por você", high: "fazia o que dizia que faria" },
    E: { key: "E", name: "Extroversão", low: "precisava de silêncio para existir", high: "acendia os lugares por onde passava" },
    A: { key: "A", name: "Amabilidade", low: "não baixava a guarda fácil", high: "dava razão antes de discutir" },
    N: { key: "N", name: "Sensibilidade", low: "parecia não se abalar", high: "sentia tudo com o volume alto" },
  };

  const ATTACHMENTS = {
    seguro: {
      key: "seguro", label: "Apego seguro",
      text: "Você aprendeu cedo que o amor não desaparece quando você discorda. Isso não te tornou imune — te tornou capaz de voltar.",
      bondGain: 1.15, conflict: "Você conseguia dizer o que doía sem transformar a dor em guerra.",
    },
    ansioso: {
      key: "ansioso", label: "Apego ansioso",
      text: "O afeto da sua infância era imprevisível: às vezes vinha, às vezes sumia. Você cresceu lendo sinais e temendo o silêncio.",
      bondGain: 1.28, conflict: "Nos conflitos, você procurava garantias antes de ouvir — e às vezes apertava demais para não perder.",
    },
    evitativo: {
      key: "evitativo", label: "Apego evitativo",
      text: "Você aprendeu a se virar sozinho antes de aprender a pedir colo. Perto demais, o corpo pedia distância.",
      bondGain: 0.82, conflict: "Nos conflitos, você se calava e se afastava; a ausência parecia mais segura que a conversa.",
    },
  };

  const TONES = {
    seguranca: {
      key: "seguranca", label: "Segurança", color: "#8fb8e8",
      trait: { C: 1.6, N: -0.7 },
      outcomes: [
        "Você escolheu o caminho que dava para prever. Não foi covardia: foi o corpo pedindo chão. A vida ficou menor em possibilidades — e maior em domínio.",
        "Havia uma porta mais larga, mas você passou pela que tinha fechadura. O que se ganha em estabilidade, às vezes se paga em curiosidade.",
        "Você fez o que dava para fazer sem quebrar. O mundo não aplaudiu, mas continuou de pé — e isso, naquele ano, era muito.",
        "Você preferiu o certo ao bonito. Mais tarde, ia se lembrar dessa escolha com uma gratidão sem glamour.",
      ],
      insights: [
        "Buscar segurança quando o corpo está cansado é regulação, não fraqueza. O custo aparece depois, como uma curiosidade que não foi vivida.",
        "Quem escolhe o previsível muitas vezes está protegendo algo frágil. A pergunta não é se valeu a pena — é o que você protegeu.",
        "Segurança não é imobilidade: é saber onde estão as paredes antes de as empurrar. Quem cresceu sem chão passa a vida a testar o chão.",
        "O previsível cansa menos e ensina menos. Você escolheu o cansaço — é justo que saiba o nome do que trocou.",
      ],
    },
    crescimento: {
      key: "crescimento", label: "Crescimento", color: "#e7c184",
      trait: { O: 2.0, C: 1.0 },
      outcomes: [
        "Você escolheu aprender, mesmo sem garantia de retorno. O corpo estranhou; a cabeça acordou. Toda ambição começa como desconforto.",
        "Você apostou em si mesmo antes de ter prova de que daria certo. Isso não é confiança: é coragem com outro nome.",
        "A porta era mais alta do que você. Você subiu mesmo assim, e cresceu alguns centímetros só de tentar.",
        "Você trocou conforto por movimento. A vida ficou mais instável e mais sua.",
      ],
      insights: [
        "Crescimento sem descanso vira cobrança. O que você aprendeu, aprendeu — mas o corpo também guardou o preço.",
        "Abrir-se ao novo aumenta a abertura na personalidade e, com ela, a tolerância ao incerto. É uma das poucas coisas que a vida ensina de verdade.",
        "Crescer é aceitar ser principiante outra vez. A vergonha de não saber dura menos do que o orgulho de ter aprendido.",
        "Você trocou domínio por curiosidade. A mão tremeu, a cabeça abriu — é assim que uma vida se alarga.",
      ],
    },
    conexao: {
      key: "conexao", label: "Conexão", color: "#e9a1ad",
      trait: { A: 2.0, E: 1.0, N: -0.4 },
      outcomes: [
        "Você escolheu ficar. Não havia solução, havia presença — e presença, naquele momento, era a solução.",
        "Você disse o que sentia antes de ter certeza do que seria dito de volta. O peito abriu um pouco.",
        "Você trocou eficiência por companhia. Perdeu tempo e ganhou um rosto na memória.",
        "Alguém precisava de você, e você não fingiu que não viu. A vida ficou mais lenta e mais quente.",
      ],
      insights: [
        "Vínculos se constroem em repetição, não em gestos grandiosos. A pessoa que você escolheu ouvir hoje é a que vai lembrar de você amanhã.",
        "Apego seguro não é ausência de medo; é saber que o medo pode ser dito. Cada conversa honesta reforça esse músculo.",
        "Ninguém se lembra do que você disse numa terça-feira comum. Lembram-se de você ter estado lá.",
        "Pertencer custa parte da liberdade e devolve parte do medo. A conta é essa, e ninguém a faz por você.",
      ],
    },
    autonomia: {
      key: "autonomia", label: "Autonomia", color: "#b9a2ef",
      trait: { O: 1.2, E: -0.6, C: 0.8 },
      outcomes: [
        "Você escolheu não pedir licença. O caminho ficou mais solitário e mais seu — as duas coisas ao mesmo tempo.",
        "Você disse não. O não teve gosto de perda e cheiro de liberdade.",
        "Você se afastou do que esperavam de você. O silêncio que veio depois era novo, e não era vazio.",
        "Você preferiu a própria companhia à companhia errada. Aprendeu que solidão e liberdade podem morar no mesmo endereço.",
      ],
      insights: [
        "Autonomia saudável não é fazer tudo sozinho; é poder escolher quando pedir ajuda. O isolamento é a caricatura da liberdade.",
        "Dizer não sem culpa é uma habilidade aprendida. Ela protege o sim que você realmente quer dar.",
        "Independência sem vínculo vira muralha. Entre 'não preciso de ninguém' e 'escolho quem fica' está toda a diferença.",
        "Você decidiu sozinho e pagou sozinho. Não é fracasso: é o preço de uma vida que ainda é sua.",
      ],
    },
    dever: {
      key: "dever", label: "Dever", color: "#d7b06a",
      trait: { C: 2.2, A: 1.0, N: 0.4 },
      outcomes: [
        "Você fez o que era seu, mesmo sem vontade. O dever não aquece, mas sustenta — e alguém precisava ser sustentado.",
        "Você ficou porque prometeu. A promessa pesou mais que o cansaço, e a vida seguiu por dentro do que você havia dito.",
        "Você colocou a necessidade dos outros antes da sua. Não foi sacrifício: foi escolha — com um preço que só você via.",
        "Você cumpriu. Não houve aplauso, houve continuidade. Às vezes é isso que o amor pede.",
      ],
      insights: [
        "Dever sem limite vira ressentimento. Cuidar de quem depende de você é ético; esquecer de si até adoecer não é virtude.",
        "Pessoas muito conscienciosas adoecem menos por fora e mais por dentro. O corpo cobra o que a boca não diz.",
        "Quem carrega todos os pesos aprende a andar torto. Ninguém agradece a coluna curvada.",
        "Você cumpriu. A palavra dada foi honrada — repare só se não confundiu responsabilidade com desaparecimento.",
      ],
    },
    prazer: {
      key: "prazer", label: "Prazer", color: "#f0b7a0",
      trait: { E: 1.6, O: 1.0, C: -0.8 },
      outcomes: [
        "Você escolheu sentir antes de calcular. A noite foi boa; a manhã, honesta. Nem todo prazer pede desculpa.",
        "Você riu alto no meio de um ano difícil. O riso não resolveu nada, mas devolveu o corpo a você.",
        "Você disse sim ao que era gostoso, e não ao que era apenas correto. A vida ganhou uma cor que não estava no plano.",
        "Por algumas horas, você não foi útil a ninguém. Foi só feliz. Isso também é uma forma de saúde.",
      ],
      insights: [
        "Prazer é uma necessidade, não um prêmio. Quem só se permite descansar depois de produzir transforma o corpo em dívida.",
        "A busca de prazer sem freio pode virar fuga. A diferença está em saber voltar — e em quem você machuca no caminho.",
        "O corpo também tem opinião. Uma vida sem prazer é uma dívida que se paga em doença.",
        "Você se permitiu. Não é frouxidão: é reconhecer que a vida acontece no corpo, não só no currículo.",
      ],
    },
    verdade: {
      key: "verdade", label: "Verdade", color: "#9fb7d9",
      trait: { O: 1.0, A: -0.4, C: 1.0 },
      outcomes: [
        "Você disse a verdade mesmo sabendo o custo. A paz que veio depois era menor e mais limpa.",
        "Você parou de fingir que estava tudo bem. O silêncio ao redor foi o primeiro som de respeito.",
        "Você olhou para o que doía sem desviar. A verdade não curou tudo, mas tirou o peso de carregar mentira.",
        "Você escolheu ser honesto em vez de ser querido. Perdeu aplauso e ganhou espelho.",
      ],
      insights: [
        "A verdade dita sem cuidado fere; dita com cuidado, liberta. A habilidade não está no conteúdo, mas no tom e no tempo.",
        "Evitar conflito a qualquer custo costuma custar mais caro: o corpo guarda o que a boca não disse.",
        "Dizer a verdade cedo custa uma conversa; tarde, custa a relação inteira.",
        "Você preferiu o desconforto do real à macieza da mentira. Há um preço e um alívio — os dois são seus.",
      ],
    },
    fuga: {
      key: "fuga", label: "Fuga", color: "#98a0b6",
      trait: { N: 1.6, C: -1.0, E: -0.6 },
      outcomes: [
        "Você se afastou antes de ser afastado. Doeu menos na hora; doeu mais tarde, do jeito que as coisas guardadas doem.",
        "Você não respondeu. O não-dito ocupou o quarto inteiro e ficou morando com você.",
        "Você escolheu não olhar. A vida continuou, mas uma parte sua ficou parada naquele dia.",
        "Você fugiu do que não sabia resolver. Foi humano — e foi uma dívida que você pagaria em silêncio.",
      ],
      insights: [
        "Fugir alivia o agora e cobra juros no futuro. Evitação é um analgésico, não um tratamento.",
        "Quando o corpo aprende que o perigo passa ao se esconder, ele repete a estratégia. Reconhecer isso já é começar a sair.",
        "O que você não olhou continua lá, do outro lado do tempo, à sua espera.",
        "Esconder-se funciona até ao dia em que o esconderijo começa a parecer a vida inteira.",
      ],
    },
    risco: {
      key: "risco", label: "Risco", color: "#e98b8b",
      trait: { O: 2.2, E: 1.4, C: -1.0, N: -0.4 },
      outcomes: [
        "Você apostou sem rede. O coração bateu como se estivesse vivo — e estava. O chão veio depois, ou não veio.",
        "Você fez a coisa perigosa. Não por imprudência, mas porque o seguro já não cabia em você.",
        "Você atravessou sem saber o que havia do outro lado. A vida ficou mais curta em garantias e mais larga em história.",
        "Você escolheu o incerto. Ganhou uma cicatriz ou uma memória — às vezes as duas.",
      ],
      insights: [
        "Risco é uma linguagem: diz o que você está disposto a perder. O problema não é arriscar, é não saber por quê.",
        "Adolescentes e jovens adultos subestimam riscos porque o cérebro ainda calibra consequências. Não é burrice; é biologia — mas as consequências são reais.",
        "Quem nunca arrisca não perde nada — e não descobre nada. A vida fica segura e estreita.",
        "Você apostou. Algumas apostas voltaram, outras cobraram. Nenhuma o deixou igual.",
      ],
    },
    cuidado: {
      key: "cuidado", label: "Cuidado", color: "#a8d8b0",
      trait: { A: 2.2, C: 1.2, N: 0.2 },
      outcomes: [
        "Você cuidou. Não havia plateia, havia alguém que precisava — e isso bastou para o dia fazer sentido.",
        "Você ficou perto quando a única coisa possível era ficar. O cuidado não resolveu o mundo, mas segurou o chão.",
        "Você colocou as mãos no que estava quebrado. A vida ficou mais lenta, mais concreta, mais sua.",
        "Você aprendeu que cuidar também é uma forma de ser visto. Alguém, em algum lugar, lembrará do seu nome com gratidão.",
      ],
      insights: [
        "Cuidar dá sentido e pode esgotar. Compaixão sem limite vira burnout; o cuidado precisa de revezamento.",
        "Quem cuida também precisa ser cuidado. Pedir ajuda não desmonta o papel — humaniza.",
        "Cuidar de todos é uma forma elegante de não cuidar de si. O cansaço não avisa: cobra.",
        "Você esteve presente quando ninguém estava a ver. É a bondade que não rende aplauso, mas sustenta casas.",
      ],
    },
  };

  function toneInfo(key) { return TONES[key] || TONES.seguranca; }

  function makeTraits(rng, classKey, family) {
    const mods = {
      baixa: { O: 0, C: 0, E: 4, A: 5, N: 7 },
      media: { O: 3, C: 6, E: 0, A: 1, N: 1 },
      rica: { O: 5, C: 5, E: 2, A: -1, N: 0 },
      elite: { O: 7, C: 7, E: 3, A: -2, N: -1 },
    }[classKey] || {};
    const warmth = family ? family.warmth : 50;
    const stability = family ? family.stability : 50;
    const t = {
      O: 50 + (mods.O || 0) + rng.gauss(0, 10),
      C: 50 + (mods.C || 0) + rng.gauss(0, 10) + (stability - 50) * 0.08,
      E: 50 + (mods.E || 0) + rng.gauss(0, 11),
      A: 50 + (mods.A || 0) + rng.gauss(0, 10) + (warmth - 50) * 0.12,
      N: 50 + (mods.N || 0) + rng.gauss(0, 11) - (warmth - 50) * 0.1 - (stability - 50) * 0.06,
    };
    for (const k in t) t[k] = Math.round(U.clamp(t[k], 4, 96));
    return t;
  }

  function makeAttachment(family) {
    if (!family) return ATTACHMENTS.seguro;
    const w = family.warmth, s = family.stability;
    if (w >= 62 && s >= 58) return ATTACHMENTS.seguro;
    if (s < 46 && w >= 52) return ATTACHMENTS.ansioso;
    if (w < 46) return ATTACHMENTS.evitativo;
    if (w >= 55 && s >= 50) return ATTACHMENTS.seguro;
    return s < 50 ? ATTACHMENTS.ansioso : ATTACHMENTS.seguro;
  }

  function makeStats(rng, classKey, family, traits, attachment) {
    const cls = ALV.WORLDS.CLASSES[classKey] || ALV.WORLDS.CLASSES.media;
    const warmth = family ? family.warmth : 50;
    const stability = family ? family.stability : 50;
    const sibs = family ? family.siblings.length : 0;
    const attMod = { seguro: 6, ansioso: -4, evitativo: -6 }[attachment.key] || 0;
    const stats = {
      saude: Math.round(cls.health + rng.gauss(0, 7) + (warmth - 50) * 0.06),
      vinculos: Math.round(30 + warmth * 0.42 + sibs * 2.5 + (traits.A - 50) * 0.12),
      proposito: Math.round(cls.purpose + (traits.O - 50) * 0.16 + (traits.C - 50) * 0.1 + rng.gauss(0, 7)),
      recursos: Math.round(cls.resources + (family ? family.incomeMod : 0) + rng.gauss(0, 6)),
      equilibrio: Math.round(34 + stability * 0.26 + (100 - traits.N) * 0.18 + attMod),
    };
    for (const k in stats) stats[k] = Math.round(U.clamp(stats[k], 4, 96));
    return stats;
  }

  const STAT_META = {
    saude: { label: "Saúde", short: "Saúde", desc: "corpo e energia" },
    vinculos: { label: "Vínculos", short: "Vínc.", desc: "amor e pertencimento" },
    proposito: { label: "Propósito", short: "Prop.", desc: "sentido e direção" },
    recursos: { label: "Recursos", short: "Rec.", desc: "dinheiro e segurança" },
    equilibrio: { label: "Equilíbrio", short: "Equil.", desc: "paz interior" },
  };

  function applyEffects(state, fx) {
    const deltas = [];
    if (!fx) return deltas;
    for (const key of ["saude", "vinculos", "proposito", "recursos", "equilibrio"]) {
      if (typeof fx[key] === "number" && fx[key] !== 0) {
        const before = state.stats[key];
        state.stats[key] = Math.round(U.clamp(before + fx[key], 0, 100));
        deltas.push({ key, label: STAT_META[key].label, amount: state.stats[key] - before });
      }
    }
    if (fx.traits) {
      for (const k in fx.traits) {
        if (!(k in state.traits)) continue;
        const before = state.traits[k];
        state.traits[k] = Math.round(U.clamp(before + fx.traits[k], 1, 99));
        if (Math.abs(state.traits[k] - before) >= 2) {
          deltas.push({ key: "trait-" + k, label: TRAITS[k].name, amount: state.traits[k] - before });
        }
      }
    }
    if (typeof fx.bond === "number" && state.partner) {
      state.partner.bond = Math.round(U.clamp((state.partner.bond || 50) + fx.bond, 0, 100));
    }
    if (typeof fx.risk === "number") state.risk = U.clamp((state.risk || 0) + fx.risk, 0, 100);
    if (typeof fx.healthRisk === "number") state.healthRisk = U.clamp((state.healthRisk || 0) + fx.healthRisk, 0, 100);
    if (fx.flags) {
      if (!state.flags) state.flags = {};
      for (const k in fx.flags) state.flags[k] = fx.flags[k] === false ? false : true;
    }
    return deltas;
  }

  function describeTraits(traits) {
    const pairs = [
      ["O", traits.O], ["C", traits.C], ["E", traits.E], ["A", traits.A], ["N", traits.N],
    ];
    const high = pairs.filter((p) => p[1] >= 62).sort((a, b) => b[1] - a[1]).slice(0, 2);
    const low = pairs.filter((p) => p[1] <= 38).sort((a, b) => a[1] - b[1]).slice(0, 1);
    const parts = [];
    if (high.length) {
      parts.push("Você era alguém que " + high.map((h) => TRAITS[h[0]].high).join(" e "));
    } else {
      parts.push("Você era alguém de meio-termo: nem o mais ousado da sala, nem o mais quieto");
    }
    if (low.length) {
      parts.push("e que " + TRAITS[low[0][0]].low);
    }
    parts.push("Uma pessoa feita de dias comuns que, somados, viraram um jeito único de estar no mundo.");
    const text = parts.map((p) => String(p).replace(/[.]+$/, "")).join(". ");
    return text + ".";
  }

  function insightSet(state) {
    const out = [];
    const tones = state.toneCounts || {};
    const sorted = Object.keys(tones).sort((a, b) => tones[b] - tones[a]);
    const top = sorted[0];
    const second = sorted[1];

    if (top) {
      const t = toneInfo(top);
      const n = tones[top];
      const map = {
        seguranca: "Sua vida foi construída sobre chão firme. Você repetiu o que sabia fazer: proteger, prever, não cair. O preço talvez tenha sido uma curiosidade que ficou na gaveta — mas o que você sustentou não foi pouco.",
        crescimento: "Você escolheu aprender mais vezes do que descansar. A vida virou uma sequência de portas altas. O cansaço também foi seu, e talvez tenha sido a parte que você menos contou.",
        conexao: "Você apostou nas pessoas. Nem todas ficaram, mas as que ficaram souberam que você estava lá. Isso é uma forma rara de riqueza.",
        autonomia: "Você preferiu ser inteiro a ser aprovado. A solidão que veio não era vazia: era o espaço onde você cabia sem se dobrar.",
        dever: "Você carregou o que prometeu carregar. O reconhecimento foi pouco; a confiança que você inspirou, enorme. Só o corpo cobrou o que a boca calou.",
        prazer: "Você lembrou que estar vivo também é sentir. Riu, amou, experimentou. Talvez tenha exagerado em alguma noite — mas não morreu sem ter vivido.",
        verdade: "Você escolheu olhar. Doeu, mas o que você construiu depois não precisou de mentira para se sustentar.",
        fuga: "Você se afastou de algumas dores. Elas não desapareceram; esperaram. Ainda assim, você seguiu — e há coragem em seguir com o que não foi resolvido.",
        risco: "Você se jogou. Ganhou histórias que ninguém mais tem e pagou por algumas delas. O chão que faltou também te ensinou a voar.",
        cuidado: "Você cuidou. De gente, de casa, de memória. O mundo não retribuiu na mesma moeda, mas alguém sobreviveu melhor por sua causa.",
      };
      out.push({ title: "O que você repetiu", text: map[top] || map.seguranca });
      if (second && tones[second] > 1 && second !== top) {
        out.push({ title: "A outra força", text: "Havia também " + toneInfo(second).label.toLowerCase() + " em você: " + (second === "conexao" ? "a vontade de ficar perto mesmo quando doía." : second === "risco" ? "a vontade de apostar quando a vida ficou pequena." : second === "verdade" ? "a recusa de viver de aparência." : "um jeito de responder ao mundo que apareceu mais de uma vez.") });
      }
    }

    const att = state.attachment || ATTACHMENTS.seguro;
    const love = state.married
      ? " Você escolheu dividir a vida com alguém — e descobriu que intimidade é um verbo, não um estado."
      : state.divorced
        ? " Você também conheceu o fim de um amor. A separação não apagou o que houve; mudou o jeito de lembrar."
        : " Você não se casou, mas aprendeu que vínculo não precisa de certidão para ser real.";
    out.push({ title: "Como você amou", text: att.text + love });

    if (state.stats.saude < 35) {
      out.push({ title: "O corpo cobrou", text: "Você pediu muito do corpo e ouviu pouco. No fim, ele falou mais alto. Saúde não é recompensa por virtude: é o que sobra quando o resto cansa." });
    } else if (state.stats.saude >= 70) {
      out.push({ title: "O corpo respondeu", text: "Você cuidou do que era possível cuidar: sono, comida, movimento, pausa. Não foi sorte — foi uma decisão repetida em dias em que ninguém estava vendo." });
    } else {
      out.push({ title: "O corpo aguentou", text: "Você viveu no limite do que o corpo permitia. Ele segurou até onde deu. Nem todo mundo tem essa sorte." });
    }

    if (state.children && state.children.length) {
      out.push({ title: "O que ficou", text: "Você deixou " + state.children.length + (state.children.length === 1 ? " filho" : " filhos") + " e uma versão de você que continua andando sem você. Legado não é dinheiro: é o jeito de alguém lembrar do seu nome." });
    } else if (state.noChildren) {
      out.push({ title: "O que ficou", text: "Você escolheu não ter filhos, e essa também foi uma forma de cuidar do tempo que tinha. Deixou presença, trabalho e memória — coisas que não precisam de sobrenome para continuar." });
    } else if (state.stats.proposito >= 65) {
      out.push({ title: "O que ficou", text: "Você não deixou herdeiros, mas deixou obra: um trabalho, uma casa, uma ideia, uma pessoa que mudou de rumo por sua causa. Isso também é continuar." });
    } else {
      out.push({ title: "O que ficou", text: "Talvez você não tenha construído um monumento. Deixou pegadas menores — um favor, uma frase, uma presença. O mundo raramente registra, mas o mundo sente." });
    }

    if (state.retired || state.workingLate || state.reinvented) {
      const work = state.reinvented
        ? "Você se reinventou depois dos sessenta e cinco. A idade não foi um ponto final; foi uma mudança de assunto."
        : state.workingLate
          ? "Você continuou trabalhando enquanto o corpo deixava. A rotina sustentou a casa e adiou uma pergunta sobre quem você era sem ela."
          : "Você parou quando era possível parar. A agenda vazia assustou no começo e depois virou espaço.";
      out.push({ title: "O trabalho", text: work });
    }

    return out.slice(0, 5);
  }

  function epitaph(state) {
    const age = state.ageAtDeath || 0;
    const name = (state.player && state.player.name) || "alguém";
    const first = ALV.WORLDS.firstName(name);
    const s = state.stats;
    if (age < 25) return "Aqui viveu " + first + ", que teve pouco tempo e ainda assim deixou um rastro de luz.";
    if (age < 45 && s.vinculos >= 65) return "Aqui viveu " + first + ", que amou cedo e amou fundo — e não teve tempo de aprender a parar.";
    if (age < 45) return "Aqui viveu " + first + ", interrompido no meio de uma frase que ainda fazia sentido.";
    if (s.vinculos >= 72 && s.equilibrio >= 62) return "Aqui viveu " + first + ", que fez do tempo uma casa e deixou a porta aberta.";
    if (s.proposito >= 70) return "Aqui viveu " + first + ", que encontrou uma direção e teve coragem de segui-la.";
    if (s.recursos >= 75 && s.vinculos < 45) return "Aqui viveu " + first + ", que teve muito e tocou pouco — e aprendeu tarde o que faltava.";
    if (s.saude < 35) return "Aqui viveu " + first + ", que gastou o corpo para sustentar a vida.";
    return "Aqui viveu " + first + ", que atravessou o que pôde e deixou o resto para o tempo.";
  }

  function finalPortrait(state) {
    const s = state.stats;
    const parts = [];
    parts.push(describeTraits(state.traits));
    if (s.vinculos >= 65) parts.push("As pessoas foram o seu lugar. Você media o ano pelas mesas em que se sentou, não pelas conquistas que assinou.");
    else if (s.vinculos < 40) parts.push("Você foi mais ilha do que porto. Não por falta de amor, mas por medo do que o amor pediria de volta.");
    if (s.proposito >= 68) parts.push("Havia uma direção em você — e mesmo quando ela mudou de nome, continuou te puxando para frente.");
    if (s.recursos >= 70 && state.player.classKey === "baixa") parts.push("Você saiu de onde nasceu sem esquecer de onde veio. Isso é uma das formas mais difíceis de vencer.");
    if (state.ageAtDeath >= 80) parts.push("Você viveu o suficiente para ver o mundo mudar de opinião mais de uma vez — e para saber que quase nada é definitivo.");
    return parts.join(" ");
  }

  ALV.PSYCH = {
    TRAITS, ATTACHMENTS, TONES, STAT_META,
    toneInfo, makeTraits, makeAttachment, makeStats, applyEffects,
    describeTraits, insightSet, epitaph, finalPortrait,
  };
})();
