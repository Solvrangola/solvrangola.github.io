/* ============================================================
   worlds.js — names, social classes, random worlds and families
   ============================================================ */
(function () {
  "use strict";
  const ALV = (window.ALV = window.ALV || {});
  const U = ALV.U;

  const FEMALE = [
    "Helena","Alice","Laura","Maria","Sophia","Manuela","Júlia","Beatriz","Luiza","Valentina",
    "Heloísa","Cecília","Isadora","Lívia","Mariana","Ana","Clara","Emanuelly","Rebecca","Lorena",
    "Rafaela","Joana","Teresa","Rosa","Aparecida","Francisca","Antônia","Conceição","Nazaré","Iracema",
    "Dandara","Luzia","Márcia","Sônia","Regina","Patrícia","Sandra","Andréa","Débora","Priscila",
    "Renata","Viviane","Camila","Bruna","Letícia","Amanda","Carolina","Gabriela","Natália","Olívia",
    "Elisa","Nina","Aurora","Íris","Sol","Luna","Estela","Inês","Bárbara","Mônica",
    "Sílvia","Vera","Neide","Cleide","Ivone","Zilda","Dalva","Nara","Lia","Bia",
    "Cida","Terezinha","Margarida","Madalena","Rita","Sueli","Marlene","Adriana","Cristiane","Fabiana",
    "Juliana","Larissa","Michele","Simone","Talita","Vanessa","Yara","Zuleica","Alzira","Benedita",
  ];
  const MALE = [
    "Miguel","Arthur","Heitor","Bernardo","Davi","Gabriel","Pedro","Lucas","Matheus","Rafael",
    "Guilherme","Enzo","Nicolas","Samuel","João","Antônio","Carlos","Paulo","Francisco","José",
    "Manoel","Sebastião","Raimundo","Edson","Marcos","Luiz","Roberto","Sérgio","Fernando","Ricardo",
    "Eduardo","Marcelo","Bruno","Diego","Thiago","Vinícius","Leonardo","André","Rodrigo","Fábio",
    "Alexandre","Caio","Otávio","Hugo","Murilo","Theo","Noah","Lorenzo","Benjamin","Daniel",
    "Felipe","Gustavo","Henrique","Ícaro","Júlio","César","Augusto","Bento","Tomás","Raul",
    "Olavo","Emanuel","Isaías","Josué","Moisés","Elias","Abner","Cícero","Valter","Genivaldo",
    "Clóvis","Nilton","Wilson","Ademir","Ari","Ivo","Danilo","Tadeu","Wagner","Jorge",
    "Mário","Nelson","Osvaldo","Renan","Vitor","Ubirajara","Juvenal","Anselmo","Custódio","Florêncio",
  ];
  const SURNAMES = [
    "Silva","Santos","Oliveira","Souza","Rodrigues","Ferreira","Alves","Pereira","Lima","Gomes",
    "Costa","Ribeiro","Martins","Carvalho","Almeida","Lopes","Soares","Fernandes","Vieira","Barbosa",
    "Rocha","Dias","Nascimento","Andrade","Moreira","Nunes","Marques","Machado","Mendes","Freitas",
    "Cardoso","Ramos","Gonçalves","Santana","Teixeira","Araújo","Correia","Monteiro","Batista","Fonseca",
    "Pires","Miranda","Campos","Tavares","Reis","Sampaio","Cavalcanti","Albuquerque","Bezerra","Queiroz",
    "Azevedo","Pinheiro","Braga","Maia","Leal","Viana","Prado","Bittencourt","Valadares","Toledo",
    "Siqueira","Paiva","Duarte","Medeiros","Barros","Peixoto","Lacerda","Coelho","Xavier","Furtado",
    "Neves","Aguiar","Bandeira","Falcão","Guedes","Hora","Ibiapina","Jaguaribe","Magalhães","Noronha",
    "Penha","Quaresma","Rangel","Salles","Trindade","Vasconcelos","Wanderley","Zagury","Bulhões","Ouro",
  ];

  const THEMES = {
    self: "#f5e6c8",
    pai: "#8fd6cb",
    mae: "#e9a1ad",
    irmao: "#8fb8e8",
    avo: "#d7b06a",
    amigo: "#b9a2ef",
    amor: "#e7c184",
    conjuge: "#f0b7a0",
    filho: "#a8d8b0",
    mestre: "#9fb7d9",
    outro: "#c9c3b8",
  };

  function roleColor(role) {
    const r = String(role || "").toLowerCase();
    if (/pai|padrasto|pai adotivo/.test(r)) return THEMES.pai;
    if (/m[ãa]e|madrasta|m[ãa]e adotiva/.test(r)) return THEMES.mae;
    if (/irm[ãa]o|irm[ãa]/.test(r)) return THEMES.irmao;
    if (/av[ôo]|av[óo]|v[ôo]|bisav/.test(r)) return THEMES.avo;
    if (/amig|coleg|primo|prima|tio|tia/.test(r)) return THEMES.amigo;
    if (/amor|namorad|noiv|paix/.test(r)) return THEMES.amor;
    if (/c[ôo]njuge|marido|esposa|parceir|par\b/.test(r)) return THEMES.conjuge;
    if (/filh|filha|neto|neta|enteado/.test(r)) return THEMES.filho;
    if (/mestre|professor|mentor|orientador/.test(r)) return THEMES.mestre;
    return THEMES.outro;
  }

  const CITY_REGION = {
    "São Paulo": "Sudeste", "Rio de Janeiro": "Sudeste", "Belo Horizonte": "Sudeste",
    "Campinas": "Sudeste", "Contagem": "Sudeste", "Osasco": "Sudeste", "Ribeirão Preto": "Sudeste",
    "Uberlândia": "Sudeste", "São José do Rio Preto": "Sudeste", "São Carlos": "Sudeste",
    "Viçosa": "Sudeste", "Juiz de Fora": "Sudeste", "Santos": "Sudeste", "Vila Velha": "Sudeste",
    "Vitória": "Sudeste", "Barueri": "Sudeste", "Petrópolis": "Sudeste", "Ouro Preto": "Sudeste",
    "São João del-Rei": "Sudeste", "Uberaba": "Sudeste", "Patos de Minas": "Sudeste",
    "Almenara": "Sudeste", "Aparecida": "Sudeste", "Unaí": "Sudeste",
    "Curitiba": "Sul", "Porto Alegre": "Sul", "Londrina": "Sul", "Joinville": "Sul",
    "Florianópolis": "Sul", "Pelotas": "Sul", "Cascavel": "Sul", "Castro": "Sul",
    "Santa Cruz do Sul": "Sul", "Novo Hamburgo": "Sul", "Balneário Camboriú": "Sul",
    "Recife": "Nordeste", "Salvador": "Nordeste", "Fortaleza": "Nordeste", "Feira de Santana": "Nordeste",
    "Maceió": "Nordeste", "Natal": "Nordeste", "Teresina": "Nordeste", "Petrolina": "Nordeste",
    "Juazeiro": "Nordeste", "Mossoró": "Nordeste", "Sobral": "Nordeste", "Caruaru": "Nordeste",
    "Crato": "Nordeste", "Paulo Afonso": "Nordeste", "Barreiras": "Nordeste", "Itabaiana": "Nordeste",
    "Serrinha": "Nordeste", "Juazeiro do Norte": "Nordeste",
    "Belém": "Norte", "Manaus": "Norte", "Santarém": "Norte", "Macapá": "Norte",
    "Porto Velho": "Norte", "Tefé": "Norte", "Parintins": "Norte", "Marabá": "Norte",
    "Goiânia": "Centro-Oeste", "Brasília": "Centro-Oeste", "Campo Grande": "Centro-Oeste",
    "Cuiabá": "Centro-Oeste", "Rondonópolis": "Centro-Oeste", "Dourados": "Centro-Oeste",
    "Rio Verde": "Centro-Oeste", "Sinop": "Centro-Oeste", "Sorriso": "Centro-Oeste",
  };

  const CLASSES = {
    baixa: {
      key: "baixa", name: "Classe baixa", short: "baixa", color: "#d98b5f",
      blurb: "Pouco dinheiro, muita rua. A vida começa antes do sol e aprende a dividir o pouco.",
      resources: 9, health: 53, purpose: 46, balance: 44,
      income: 1, pressure: 78, network: 34, education: 38,
      parentJobs: ["auxiliar de limpeza","pedreiro","motoboy","empregada doméstica","porteiro","feirante","costureira","eletricista","ajudante de cozinha","vendedor ambulante"],
      structures: [
        ["both", 52], ["mother_only", 22], ["grandparents", 13], ["father_absent", 9], ["adoptive", 4],
      ],
      worlds: [
        {
          key: "periferia_metropole", label: "periferia de metrópole",
          cities: ["São Paulo","Rio de Janeiro","Salvador","Recife","Fortaleza","Belo Horizonte","Contagem","Osasco"],
          region: ["Sudeste","Nordeste"], tone: "a cidade grande começa no ônibus",
          home: "casa de dois cômodos no fundo do quintal da avó",
          street: "beco de terra que virava lama na chuva",
          smell: "açúcar queimado e fumaça de ônibus",
          sound: "funk, sirene e bola batendo no portão",
          motto: "quem tem pouco divide; quem divide tem mais",
          texture: "comunidade forte, Estado ausente",
        },
        {
          key: "interior_seco", label: "interior do sertão",
          cities: ["Petrolina","Juazeiro","Mossoró","Sobral","Caruaru","Feira de Santana","Crato","Paulo Afonso"],
          region: ["Nordeste"], tone: "o sol é o primeiro relógio",
          home: "casa de taipa rebocada, telhado de telha",
          street: "estrada de piçarra que sumia na seca",
          smell: "poeira e lenha",
          sound: "rádio de pilha e moto",
          motto: "Deus dá o frio conforme o cobertor",
          texture: "fé, seca e vizinhança",
        },
        {
          key: "comunidade_rio", label: "comunidade ribeirinha",
          cities: ["Belém","Manaus","Santarém","Macapá","Porto Velho","Tefé"],
          region: ["Norte"], tone: "o rio é rua, estrada e cemitério",
          home: "casa de madeira sobre palafitas",
          street: "o rio, com canoas amarradas",
          smell: "peixe fresco e chuva",
          sound: "motor de rabeta e pássaros",
          motto: "o rio não tem pressa",
          texture: "água que tudo dá e leva",
        },
        {
          key: "zona_rural", label: "zona rural",
          cities: ["Unaí","Rio Verde","Sorriso","Barreiras","Castro","Patos de Minas"],
          region: ["Centro-Oeste","Sudeste","Nordeste"], tone: "a terra acorda antes de todos",
          home: "casa de adobe na beira da plantação",
          street: "estrada de terra entre milharais",
          smell: "terra molhada e curral",
          sound: "galo, trator e cigarra",
          motto: "a terra não mente",
          texture: "trabalho antes do sol",
        },
        {
          key: "favela_litoral", label: "morro à beira-mar",
          cities: ["Rio de Janeiro","Vitória","Maceió","Natal","Salvador","Santos"],
          region: ["Sudeste","Nordeste"], tone: "o mar é o quintal de quem não tem quintal",
          home: "barraco de laje com vista para o mar",
          street: "escadaria de concreto entre casas",
          smell: "maresia e churrasco",
          sound: "pagode e tiro distante",
          motto: "aqui ninguém é sozinho",
          texture: "beleza e violência lado a lado",
        },
        {
          key: "cidade_pequena", label: "cidade pequena",
          cities: ["Itabaiana","Serrinha","Santa Cruz do Sul","Viçosa","Parintins","Almenara"],
          region: ["Nordeste","Sul","Norte"], tone: "todo mundo sabe o nome do seu pai",
          home: "casa geminada na rua principal",
          street: "praça com coreto e banco de madeira",
          smell: "pão e diesel",
          sound: "sino da igreja e moto",
          motto: "todo mundo sabe de tudo",
          texture: "vigilância e cuidado",
        },
      ],
    },
    media: {
      key: "media", name: "Classe média", short: "média", color: "#7fb8a8",
      blurb: "Contas no fim do mês, expectativas no começo. O equilíbrio é uma corda bamba.",
      resources: 42, health: 62, purpose: 55, balance: 52,
      income: 2, pressure: 56, network: 58, education: 62,
      parentJobs: ["professora","técnico de enfermagem","funcionário público","vendedor","contador","bancário","motorista","comerciante","analista","dentista"],
      structures: [
        ["both", 78], ["mother_only", 9], ["grandparents", 5], ["father_absent", 3], ["adoptive", 5],
      ],
      worlds: [
        {
          key: "bairro_urbano", label: "bairro de classe média",
          cities: ["São Paulo","Curitiba","Porto Alegre","Belo Horizonte","Recife","Campinas","Goiânia"],
          region: ["Sudeste","Sul","Nordeste"], tone: "a vida cabe num apartamento de dois quartos",
          home: "apartamento de dois quartos em prédio sem elevador",
          street: "rua arborizada com padaria na esquina",
          smell: "pão quente e gasolina",
          sound: "música de vizinho e entrega",
          motto: "estudar para não cair",
          texture: "ascensão a crédito",
        },
        {
          key: "cidade_media", label: "cidade média",
          cities: ["Ribeirão Preto","Londrina","Uberlândia","Joinville","Feira de Santana","São José do Rio Preto"],
          region: ["Sudeste","Sul","Nordeste"], tone: "grande o bastante para sumir, pequena o bastante para voltar",
          home: "casa em condomínio de casas",
          street: "rua sem saída com crianças na calçada",
          smell: "chuva e churrasco",
          sound: "cachorro e bicicleta",
          motto: "tudo no seu tempo",
          texture: "classe média de província",
        },
        {
          key: "interior_universitario", label: "cidade universitária",
          cities: ["Campinas","São Carlos","Viçosa","Pelotas","Juiz de Fora","Natal"],
          region: ["Sudeste","Sul","Nordeste"], tone: "o futuro tem cheiro de biblioteca",
          home: "casa alugada perto do campus",
          street: "rua de repúblicas e lanchonetes",
          smell: "café e livro velho",
          sound: "moto e violão",
          motto: "o conhecimento abre porta",
          texture: "pais professores",
        },
        {
          key: "litoral_medio", label: "litoral de classe média",
          cities: ["Florianópolis","Santos","Maceió","Fortaleza","Vila Velha","Salvador"],
          region: ["Sul","Sudeste","Nordeste"], tone: "o mar está a três quadras e a dois boletos",
          home: "apartamento a três quadras da praia",
          street: "avenida com ciclovia e quiosque",
          smell: "protetor solar e peixe",
          sound: "gaivota e trânsito",
          motto: "trabalhar para viver",
          texture: "paraíso com boleto",
        },
        {
          key: "capital_servico", label: "capital de serviços",
          cities: ["Brasília","Goiânia","Campo Grande","Vitória","Cuiabá","Teresina"],
          region: ["Centro-Oeste","Sudeste","Nordeste"], tone: "a vida é uma agenda com horários",
          home: "kitnet em prédio funcional",
          street: "quadra de comércio e estacionamento",
          smell: "asfalto quente",
          sound: "ar-condicionado e teclado",
          motto: "estabilidade acima de tudo",
          texture: "vida de concurso",
        },
        {
          key: "fronteira_agro", label: "cidade do agronegócio",
          cities: ["Rondonópolis","Dourados","Cascavel","Rio Verde","Sinop","Uberaba"],
          region: ["Centro-Oeste","Sul"], tone: "a cidade cresce mais rápido que a escola",
          home: "casa de madeira reformada na cidade",
          street: "avenida larga de caminhões",
          smell: "soja e poeira",
          sound: "motor a diesel",
          motto: "quem trabalha vence",
          texture: "dinheiro novo e pressa",
        },
      ],
    },
    rica: {
      key: "rica", name: "Classe rica", short: "rica", color: "#d7b06a",
      blurb: "Portas abertas, salas silenciosas. O privilégio também cobra o seu preço.",
      resources: 76, health: 72, purpose: 56, balance: 48,
      income: 4, pressure: 44, network: 78, education: 82,
      parentJobs: ["empresário","médica","advogado","engenheiro","arquiteta","investidor","diretor","juíza","cirurgião","consultor"],
      structures: [
        ["both", 70], ["mother_only", 8], ["grandparents", 10], ["father_absent", 4], ["adoptive", 8],
      ],
      worlds: [
        {
          key: "bairro_nobre", label: "bairro nobre",
          cities: ["São Paulo","Rio de Janeiro","Curitiba","Belo Horizonte","Porto Alegre"],
          region: ["Sudeste","Sul"], tone: "o silêncio também é um luxo",
          home: "casa de arquiteto com jardim de vidro",
          street: "rua silenciosa de árvores grandes",
          smell: "jasmim e carro novo",
          sound: "passos no mármore",
          motto: "aparências sustentam",
          texture: "conforto e expectativa",
        },
        {
          key: "condominio_fechado", label: "condomínio fechado",
          cities: ["Barueri","Rio de Janeiro","Belo Horizonte","Campinas","Brasília","Florianópolis"],
          region: ["Sudeste","Centro-Oeste","Sul"], tone: "o mundo cabe atrás de um portão",
          home: "casa em condomínio com segurança 24h",
          street: "alameda de ipês e grama aparada",
          smell: "cloro e grama cortada",
          sound: "portão eletrônico e pássaros",
          motto: "proteja o que é seu",
          texture: "mundo murado",
        },
        {
          key: "heranca_familiar", label: "casarão de família",
          cities: ["Petrópolis","Ouro Preto","Salvador","Recife","Campinas","São João del-Rei"],
          region: ["Sudeste","Nordeste"], tone: "os móveis sabem mais da família que você",
          home: "casarão antigo com móveis de família",
          street: "rua histórica de pedra",
          smell: "cera e madeira",
          sound: "relógio de pêndulo",
          motto: "o nome vem antes",
          texture: "tradição e dívida emocional",
        },
        {
          key: "empresa_familiar", label: "família de empresa",
          cities: ["São Paulo","Joinville","Novo Hamburgo","Belo Horizonte","Curitiba"],
          region: ["Sudeste","Sul"], tone: "o jantar também é reunião",
          home: "cobertura com vista da cidade",
          street: "avenida de escritórios",
          smell: "café espresso",
          sound: "helicóptero distante",
          motto: "o negócio é a família",
          texture: "sucessão em disputa",
        },
        {
          key: "cidade_global", label: "vida internacional",
          cities: ["São Paulo","Rio de Janeiro","Brasília","Florianópolis","Salvador"],
          region: ["Sudeste","Centro-Oeste","Sul","Nordeste"], tone: "duas línguas, nenhuma casa",
          home: "apartamento com vista para o parque",
          street: "avenida de embaixadas e museus",
          smell: "flores e asfalto",
          sound: "inglês na escola e trânsito",
          motto: "o mundo é pequeno",
          texture: "liberdade vigiada",
        },
        {
          key: "novo_rico", label: "riqueza recente",
          cities: ["Sorriso","Rondonópolis","Balneário Camboriú","Goiânia","Uberlândia"],
          region: ["Centro-Oeste","Sul"], tone: "o dinheiro chegou antes do pertencimento",
          home: "mansão recém-construída com piscina infinita",
          street: "condomínio novo sem árvores",
          smell: "tinta e churrasco",
          sound: "caminhonete na garagem",
          motto: "chegamos",
          texture: "dinheiro novo, pertencimento em falta",
        },
      ],
    },
    elite: {
      key: "elite", name: "Elite", short: "elite", color: "#b39ae8",
      blurb: "Seu sobrenome abre portas que você nem vê. E fecha outras sem aviso.",
      resources: 92, health: 78, purpose: 58, balance: 46,
      income: 6, pressure: 38, network: 94, education: 92,
      parentJobs: ["herdeiro","deputado","empresário","desembargador","médico da família","diretor-presidente","fazendeiro","colecionador","reitor","banqueiro"],
      structures: [
        ["both", 72], ["mother_only", 4], ["grandparents", 14], ["father_absent", 2], ["adoptive", 8],
      ],
      worlds: [
        {
          key: "tradicao_politica", label: "tradição política",
          cities: ["Brasília","Rio de Janeiro","São Paulo","Recife","Salvador"],
          region: ["Centro-Oeste","Sudeste","Nordeste"], tone: "seu nome está em placas que você nunca leu",
          home: "palacete com retratos de antepassados",
          street: "rua com embaixadas e seguranças",
          smell: "livros e flores",
          sound: "sussurros e taças",
          motto: "servir é governar",
          texture: "poder herdado",
        },
        {
          key: "dinastia_empresarial", label: "dinastia empresarial",
          cities: ["São Paulo","Rio de Janeiro","Belo Horizonte","Curitiba","Porto Alegre"],
          region: ["Sudeste","Sul"], tone: "o legado janta com você",
          home: "fazenda histórica e cobertura na cidade",
          street: "avenida com o nome da família",
          smell: "couro e eucalipto",
          sound: "cavalos e helicóptero",
          motto: "o legado não se discute",
          texture: "expectativa e solidão",
        },
        {
          key: "elite_intelectual", label: "elite intelectual",
          cities: ["Rio de Janeiro","São Paulo","Recife","Belo Horizonte","Porto Alegre"],
          region: ["Sudeste","Nordeste","Sul"], tone: "as paredes são feitas de livros",
          home: "casa cheia de arte e livros",
          street: "bairro boêmio e antigo",
          smell: "tinta e café",
          sound: "piano e conversas",
          motto: "pensar é um dever",
          texture: "brilho e melancolia",
        },
        {
          key: "elite_agro", label: "elite do agronegócio",
          cities: ["Cuiabá","Rondonópolis","Rio Verde","Barreiras","Marabá","Uberaba"],
          region: ["Centro-Oeste","Norte","Nordeste"], tone: "a terra é o poder, e o poder é antigo",
          home: "sede de fazenda com capela e piscina",
          street: "estrada de terra batida",
          smell: "capim e chuva",
          sound: "boi e gerador",
          motto: "a terra é o poder",
          texture: "riqueza e distância",
        },
        {
          key: "elite_global", label: "elite global",
          cities: ["São Paulo","Rio de Janeiro","Brasília","Florianópolis"],
          region: ["Sudeste","Centro-Oeste","Sul"], tone: "o passaporte é a certidão de nascimento",
          home: "apartamento de arte com vista para o parque",
          street: "avenida de museus",
          smell: "perfume e asfalto",
          sound: "trânsito abafado",
          motto: "o mundo é nosso",
          texture: "liberdade vigiada",
        },
        {
          key: "familia_religiosa", label: "família de fé e poder",
          cities: ["Aparecida","Juazeiro do Norte","Belo Horizonte","Salvador","Recife"],
          region: ["Sudeste","Nordeste"], tone: "a bênção vem com expectativa",
          home: "casa-grande ao lado da capela",
          street: "praça da matriz",
          smell: "incenso",
          sound: "sino e oração",
          motto: "Deus, família, tradição",
          texture: "fé e controle",
        },
      ],
    },
  };

  function personName(rng, gender) {
    const pool = gender === "f" ? FEMALE : MALE;
    const first = rng.pick(pool);
    const last = rng.pick(SURNAMES);
    return first + " " + last;
  }

  function firstName(full) { return String(full || "").split(" ")[0]; }

  function buildWorld(rng, classKey) {
    const cls = CLASSES[classKey] || CLASSES.media;
    const tpl = rng.pick(cls.worlds);
    const city = rng.pick(tpl.cities);
    const region = CITY_REGION[city] || rng.pick(tpl.region);
    const birthYear = rng.int(1962, 2004);
    return {
      classKey: cls.key,
      className: cls.name,
      worldKey: tpl.key,
      label: tpl.label,
      city, region, birthYear,
      tone: tpl.tone,
      home: tpl.home,
      street: tpl.street,
      smell: tpl.smell,
      sound: tpl.sound,
      motto: tpl.motto,
      texture: tpl.texture,
      era: Math.floor(birthYear / 10) * 10,
    };
  }

  function weightedStructure(rng, list) {
    const total = list.reduce((s, x) => s + x[1], 0);
    let r = rng.float(0, total);
    for (const [k, w] of list) { r -= w; if (r <= 0) return k; }
    return list[0][0];
  }

  function buildFamily(rng, world, classKey) {
    const cls = CLASSES[classKey] || CLASSES.media;
    const structure = weightedStructure(rng, cls.structures);
    const warmthBase = { baixa: 54, media: 60, rica: 55, elite: 48 }[classKey] || 55;
    const stabilityBase = { baixa: 42, media: 62, rica: 66, elite: 70 }[classKey] || 58;
    const warmth = U.clamp(Math.round(rng.gauss(warmthBase, 16)), 8, 98);
    const stability = U.clamp(Math.round(rng.gauss(stabilityBase, 15)), 8, 98);

    const motherGender = "f";
    const fatherGender = "m";
    const mother = {
      role: "mãe",
      name: personName(rng, motherGender),
      gender: motherGender,
      ageAtBirth: rng.int(19, 38),
      job: rng.pick(cls.parentJobs),
      warmth: U.clamp(Math.round(warmth + rng.gauss(0, 10)), 5, 99),
      presence: U.clamp(Math.round(70 + rng.gauss(8, 16)), 10, 100),
    };
    const father = {
      role: "pai",
      name: personName(rng, fatherGender),
      gender: fatherGender,
      ageAtBirth: rng.int(21, 44),
      job: rng.pick(cls.parentJobs),
      warmth: U.clamp(Math.round(warmth + rng.gauss(-4, 12)), 5, 99),
      presence: U.clamp(Math.round(68 + rng.gauss(4, 18)), 5, 100),
    };

    const siblings = [];
    const count = rng.weighted([0, 1, 2, 3, 4].map((n) => ({ n, w: [24, 30, 26, 14, 6][n] })), (x) => x.w).n;
    for (let i = 0; i < count; i++) {
      const g = rng.chance(0.5) ? "f" : "m";
      siblings.push({
        role: g === "f" ? "irmã" : "irmão",
        name: personName(rng, g),
        gender: g,
        offset: rng.int(-6, 8),
        closeness: U.clamp(Math.round(rng.gauss(60, 20)), 5, 98),
      });
    }

    const structureText = {
      both: "Seus pais ficaram juntos.",
      mother_only: "Sua mãe criou você sozinha.",
      grandparents: "Foram seus avós que criaram você.",
      father_absent: "Seu pai existia mais no nome do que em casa.",
      adoptive: "Você foi adotado por uma família que escolheu você.",
    }[structure];

    const missingFather = structure === "mother_only" || structure === "father_absent";
    if (missingFather) father.presence = U.clamp(father.presence - 55, 0, 100);

    return {
      structure, structureText, warmth, stability, mother, father, siblings,
      familyMotto: world.motto,
      incomeMod: Math.round(rng.gauss(0, 12)),
    };
  }

  function buildCastFromFamily(rng, world, family, playerBirth) {
    const cast = [];
    const motherDeath = playerBirth + family.mother.ageAtBirth + rng.int(68, 96);
    const fatherDeath = playerBirth + family.father.ageAtBirth + rng.int(64, 94);
    cast.push({
      id: U.uid(), name: family.mother.name, role: "mãe", from: playerBirth,
      to: motherDeath, fate: "morre", color: THEMES.mae,
      note: "A mulher que aprendeu a segurar a casa.",
    });
    if (family.structure !== "father_absent" && family.structure !== "mother_only") {
      cast.push({
        id: U.uid(), name: family.father.name, role: "pai", from: playerBirth,
        to: fatherDeath, fate: "morre", color: THEMES.pai,
        note: "Um homem de poucas palavras e muitas contas.",
      });
    }
    family.siblings.forEach((s) => {
      const from = playerBirth + Math.min(0, s.offset);
      const to = playerBirth + 70 + rng.int(0, 28);
      cast.push({
        id: U.uid(), name: s.name, role: s.role, from, to,
        fate: rng.pick(["vive", "vive", "parte", "volta", "muda"]),
        color: THEMES.irmao, note: "Cresceu no mesmo corredor que você.",
      });
    });
    return cast;
  }

  ALV.WORLDS = {
    FEMALE, MALE, SURNAMES, THEMES, CLASSES,
    personName, firstName, buildWorld, buildFamily, buildCastFromFamily, roleColor,
  };
})();
