/* ============================================================
   events.js — life events, milestones and psychological choices
   ============================================================ */
(function () {
  "use strict";
  const ALV = (window.ALV = window.ALV || {});

  const ch = (label, tone, fx, outcome, tag) => ({ label, tone, fx, outcome: outcome || null, tag: tag || null });
  const ev = (id, stage, weight, text, choices, opts) =>
    Object.assign({ id, stage, weight, text, choices, once: true }, opts || {});

  const STAGES = {
    primeira: { key: "primeira", label: "Primeira infância", range: [0, 5] },
    infancia: { key: "infancia", label: "Infância", range: [6, 11] },
    adolescencia: { key: "adolescencia", label: "Adolescência", range: [12, 17] },
    juventude: { key: "juventude", label: "Juventude", range: [18, 24] },
    adulto: { key: "adulto", label: "Vida adulta", range: [25, 34] },
    meio: { key: "meio", label: "Meio da vida", range: [35, 49] },
    maturidade: { key: "maturidade", label: "Maturidade", range: [50, 64] },
    velhice: { key: "velhice", label: "Velhice", range: [65, 120] },
  };

  const POOL = [];
  const MILESTONES = [];

  /* ============================================================
     PRIMEIRA INFÂNCIA — 0 a 5
     ============================================================ */
  POOL.push(
    ev("p_quintal", "primeira", 4, (c) =>
      "Suas primeiras lembranças têm cheiro de " + c.world.smell + ". A casa era " + c.world.home + ", e o mundo começava ali: no " + c.world.street + ", no barulho de " + c.world.sound + ".",
    [
      ch("Explorar até onde a perna alcançava", "risco", { flags: { rua: true }, saude: 2, proposito: 4, equilibrio: 2, traits: { O: 2, E: 1 }, risk: 4 },
        "Você voltou com o joelho ralado e uma descoberta que ninguém podia te dar: o mundo continuava depois da esquina."),
      ch("Ficar perto da sua mãe, ouvindo a casa", "conexao", { vinculos: 6, equilibrio: 3, traits: { A: 1 } },
        "Você aprendeu o cheiro do colo antes de aprender o nome das coisas. Talvez seja por isso que, mais tarde, reconheceria abrigo em tão pouco."),
      ch("Observar tudo do canto, sem fazer barulho", "autonomia", { proposito: 3, vinculos: -2, traits: { O: 1, N: 1 } },
        "Você viu mais do que falou. O silêncio virou um jeito de entender o mundo sem se machucar nele."),
    ]),

    ev("p_doenca", "primeira", 3, (c) =>
      "Uma febre alta te derrubou por dias. " + c.mom + " não dormiu; " + c.dad + " buscava remédio e benzimento, o que viesse primeiro. Você entendeu, sem palavras, que o corpo também fala.",
    [
      ch("Deixar que cuidassem de você", "conexao", { saude: 4, vinculos: 6, equilibrio: 3, traits: { A: 1 } },
        "Você deixou o corpo ser cuidado. Aprendeu que pedir colo não é fraqueza — é uma forma de confiar."),
      ch("Fingir que já estava bem", "fuga", { saude: -3, vinculos: -2, traits: { N: 2, C: 1 } },
        "Você escondeu o que sentia para não dar trabalho. O corpo guardou a conta, e você guardou o hábito."),
      ch("Perguntar o que acontece quando a gente morre", "verdade", { proposito: 4, equilibrio: -2, traits: { O: 2 } },
        "A resposta não te tranquilizou. A pergunta, porém, ficou — e nunca mais te deixou completamente sozinho."),
    ]),

    ev("p_briga", "primeira", 3, (c) =>
      "Naquela noite, a voz de " + c.mom + " e a de " + c.dad + " atravessaram a parede. Você ficou imóvel, contando os segundos entre uma frase e outra.",
    [
      ch("Entrar no meio e pedir que parassem", "conexao", { vinculos: 3, equilibrio: -4, traits: { A: 1, N: 1 } },
        "Você disse 'pare' com a voz pequena. Não pararam naquela noite, mas alguém ali aprendeu que você existia no meio do barulho."),
      ch("Cobrir a cabeça e esperar passar", "fuga", { equilibrio: -3, traits: { N: 2 } },
        "Você aprendeu a desaparecer sem sair do lugar. O silêncio virou esconderijo."),
      ch("Consolar quem estava chorando", "cuidado", { vinculos: 5, proposito: 2, traits: { A: 2 } },
        "Você enxugou um rosto que não era o seu. Naquele dia, descobriu que cuidar também acalma quem cuida."),
    ]),

    ev("p_mudanca", "primeira", 2, (c) =>
      "A família juntou o que cabia em caixas. O novo endereço ficava longe do que você conhecia, e ninguém perguntou sua opinião.",
    [
      ch("Despedir-se de cada canto da casa antiga", "conexao", { vinculos: 4, equilibrio: 2, traits: { O: 1, N: 1 } },
        "Você tocou a parede do quarto como quem aperta a mão de alguém. Aprendeu cedo que despedida também é uma forma de amor."),
      ch("Chegar no lugar novo como quem não tem medo", "risco", { proposito: 4, saude: 1, traits: { E: 2, O: 1 } },
        "Você entrou primeiro, falou primeiro, caiu primeiro. A casa nova virou sua mais rápido do que os adultos."),
      ch("Guardar o endereço antigo na memória e não olhar para trás", "autonomia", { equilibrio: 2, vinculos: -2, traits: { C: 1 } },
        "Você decidiu que o passado não precisava de testemunha. Funcionou por um tempo."),
    ]),

    ev("p_irmao", "primeira", 2, (c) =>
      c.sib ? (c.sib + " nasceu. A casa ficou menor, mais barulhenta e menos sua. Todo mundo dizia que você agora era '" + (c.player.gender === "f" ? "a mais velha" : "o mais velho") + "'.") : "Uma criança nova chegou à casa. A casa ficou menor, mais barulhenta e menos sua.",
    [
      ch("Proteger o bebê como se fosse seu", "cuidado", { vinculos: 6, proposito: 3, equilibrio: -1, traits: { A: 2, C: 1 } },
        "Você aprendeu a dividir o colo e, com ele, uma responsabilidade que ninguém te pediu formalmente."),
      ch("Disputar cada migalha de atenção", "verdade", { vinculos: -3, equilibrio: -2, traits: { E: 1, N: 1 } },
        "Você fez barulho para ser visto. Às vezes funcionava; às vezes só aumentava o cansaço de todos."),
      ch("Recolher-se para o seu canto", "autonomia", { proposito: 2, vinculos: -4, traits: { O: 1, N: 1 } },
        "Você descobriu que a solidão também pode ser um quarto só seu. O problema é quando ela passa a ter fechadura."),
    ]),

    ev("p_dinheiro", "primeira", 3, (c) =>
      "Você viu " + c.mom + " contar moedas sobre a mesa, separar o que era para o pão e o que era para o remédio. Ela sorriu quando percebeu que você estava olhando.",
    [
      ch("Dizer que não estava com fome", "cuidado", { vinculos: 3, saude: -3, traits: { A: 2, N: 1 } },
        "Você aprendeu a encolher o próprio desejo para caber no orçamento. Isso te fez gentil e, por muito tempo, invisível."),
      ch("Perguntar por que faltava", "verdade", { flags: { dinheiro_cedo: true }, proposito: 3, vinculos: 2, traits: { O: 1, C: 1 } },
        "A resposta foi curta, mas você entendeu o suficiente para começar a fazer contas antes da idade."),
      ch("Sair para brincar e esquecer a mesa", "fuga", { equilibrio: 2, proposito: -1, traits: { E: 1 } },
        "Você escolheu a rua porque a mesa pesava. A rua também ensinava, só que com outros preços."),
    ], { classes: ["baixa", "media"] }),

    ev("p_ausencia", "primeira", 3, (c) =>
      "A casa era grande, e o silêncio também. " + c.mom + " e " + c.dad + " viajavam; quem ficava com você tinha nome, horário e um sorriso profissional.",
    [
      ch("Fazer de tudo para ser notado", "conexao", { vinculos: 2, equilibrio: -4, traits: { E: 2, N: 2 } },
        "Você aprendeu a performar para merecer atenção. O palco ficou confortável; a plateia, rara."),
      ch("Refugiar-se nos livros e no mundo inventado", "autonomia", { proposito: 6, vinculos: -3, traits: { O: 3, E: -1 } },
        "Você encontrou companhia em páginas. O mundo de fora podia esperar."),
      ch("Testar os limites da casa e das pessoas", "risco", { saude: -2, equilibrio: -2, traits: { O: 2, E: 1 }, risk: 5 },
        "Você quebrou algo para ver se alguém vinha. Vieram — mas o que ficou depois foi mais silêncio."),
    ], { classes: ["rica", "elite"] }),

    ev("p_historia", "primeira", 2, (c) =>
      "Um dos mais velhos da família te colocou no colo e começou a contar uma história que começava antes de você existir. A voz era lenta, como se cada palavra precisasse de espaço.",
    [
      ch("Ouvir até o fim e pedir outra", "conexao", { flags: { historias: true }, vinculos: 5, proposito: 4, traits: { O: 2, A: 1 } },
        "Você guardou a história como se guarda um mapa. Anos depois, ainda saberia o caminho de volta."),
      ch("Perguntar se era verdade", "verdade", { proposito: 3, traits: { O: 2, C: 1 } },
        "A pessoa riu e disse que toda história é verdadeira do jeito que precisa ser. Você nunca esqueceu a frase."),
      ch("Fingir que estava ouvindo e pensar em outra coisa", "fuga", { equilibrio: 1, vinculos: -2, traits: { N: 1 } },
        "Você deixou a história passar. Só muito depois entendeu que tinha deixado passar também uma parte de você."),
    ]),
  );

  /* ============================================================
     INFÂNCIA — 6 a 11
     ============================================================ */
  POOL.push(
    ev("i_escola", "infancia", 4, (c) =>
      "No primeiro dia de aula, a professora pediu que cada criança dissesse o que queria ser quando crescesse. Quando chegou sua vez, a sala inteira virou um rosto só, esperando.",
    [
      ch("Dizer o sonho que ninguém esperava", "crescimento", { flags: { sonho: true }, proposito: 7, vinculos: -2, traits: { O: 3, E: 1 } },
        "Você disse. Alguns riram, outros se lembraram. O sonho não virou plano naquele dia, mas virou permissão."),
      ch("Dizer uma profissão que dava dinheiro", "seguranca", { recursos: 4, proposito: -2, traits: { C: 2 } },
        "Você deu a resposta que os adultos aprovavam. Aprendeu cedo que segurança também é uma linguagem."),
      ch("Dizer que ainda não sabia", "verdade", { equilibrio: 3, proposito: 1, traits: { O: 1, N: 1 } },
        "Você admitiu o não-saber. A professora sorriu como quem reconhece coragem. Você guardou aquele sorriso."),
    ]),

    ev("i_amigo", "infancia", 4, (c) =>
      "Você tinha um amigo de segredo e de recreio. Um dia, ele quebrou uma regra e pediu que você mentisse por ele. A mentira tinha o tamanho exato da amizade.",
    [
      ch("Mentir para protegê-lo", "conexao", { flags: { lealdade: true }, vinculos: 7, equilibrio: -2, traits: { A: 2, C: -1 } },
        "Você ficou do lado dele. A amizade saiu maior; a sua paz, um pouco menor."),
      ch("Dizer a verdade, mesmo perdendo o amigo", "verdade", { vinculos: -5, proposito: 5, traits: { C: 2, A: -1 } },
        "Você escolheu a verdade. Perdeu um amigo e ganhou um espelho — nem sempre é um bom negócio, mas foi o seu."),
      ch("Se afastar sem dizer nada", "fuga", { vinculos: -6, equilibrio: -2, traits: { N: 1 } },
        "Você deixou a amizade morrer de silêncio. Foi mais fácil do que dizer não."),
    ]),

    ev("i_bullying", "infancia", 4, (c) =>
      "Alguém começou a rir do seu jeito de falar. Primeiro foi uma piada; depois, todo dia. A sala aprendeu rápido o nome que doía.",
    [
      ch("Responder com força", "risco", { saude: -2, equilibrio: -1, vinculos: 1, traits: { E: 2, A: -1 } },
        "Você levantou a voz. O riso parou por alguns dias e voltou de outro jeito. Você aprendeu que enfrentar também cansa."),
      ch("Contar para um adulto", "verdade", { flags: { pediu_ajuda: true }, vinculos: 4, equilibrio: 3, traits: { C: 1, A: 1 } },
        "Você pediu ajuda. Não foi mágico, mas alguém dividiu o peso — e você descobriu que denunciar não é fraqueza."),
      ch("Rir junto para não ser o alvo", "fuga", { flags: { vergonha: true }, equilibrio: -4, vinculos: -2, traits: { N: 2, A: -1 } },
        "Você aprendeu a se esconder dentro do próprio riso. A sala parou de te machucar; você continuou."),
    ]),

    ev("i_talento", "infancia", 3, (c) =>
      "Havia uma coisa que você fazia melhor do que as outras crianças. Não era grande, mas era sua: " + c.pick(["um desenho que parecia vivo", "uma conta que ninguém acompanhava", "um gol que ninguém esperava", "uma história que fazia os outros calarem", "um conserto que ninguém te ensinou"]) + ".",
    [
      ch("Treinar escondido, só por prazer", "autonomia", { proposito: 6, equilibrio: 3, traits: { O: 2, C: 1 } },
        "Você praticou sem plateia. O talento virou um lugar seu, onde ninguém podia entrar sem convite."),
      ch("Mostrar para todos e buscar aplauso", "crescimento", { vinculos: 4, proposito: 3, traits: { E: 2, N: 1 } },
        "Você mostrou. O aplauso aqueceu e criou fome. Aprendeu que ser visto também pode virar necessidade."),
      ch("Guardar para não estragar", "fuga", { proposito: -2, equilibrio: 1, traits: { N: 1 } },
        "Você escondeu o que sabia fazer para não ser cobrado. O talento esperou; você também."),
    ]),

    ev("i_dinheiro", "infancia", 3, (c) =>
      "O passeio da turma custava mais do que a sua família tinha naquela semana. O bilhete ficou na mesa, e você fingiu não ter visto.",
    [
      ch("Pedir ajuda à escola ou a um adulto", "verdade", { vinculos: 4, proposito: 2, traits: { A: 1, C: 1 } },
        "Você pediu. Alguém resolveu sem fazer disso um espetáculo. Aprendeu que ajuda existe, mesmo quando envergonha pedir."),
      ch("Dizer que não queria ir", "fuga", { vinculos: -4, equilibrio: -2, traits: { N: 2 } },
        "Você inventou uma desculpa. A turma foi; você ficou com a sensação de ser de menos."),
      ch("Juntar moedas com um trabalho pequeno", "crescimento", { recursos: 5, proposito: 4, saude: -1, traits: { C: 2 } },
        "Você trabalhou por algo que queria. O dinheiro veio com calo, e o calo veio com orgulho."),
    ]),

    ev("i_professora", "infancia", 3, (c) =>
      "Uma professora começou a te olhar de um jeito diferente. Não era pena: era expectativa. Ela dizia que você podia mais, e você não sabia se acreditava.",
    [
      ch("Aceitar o empurrão e tentar", "crescimento", { proposito: 6, recursos: 2, traits: { C: 2, O: 1 } },
        "Você tentou por causa dela. A nota subiu, e junto subiu uma ideia nova: talvez você fosse capaz."),
      ch("Tentar apenas para não decepcioná-la", "dever", { proposito: 3, equilibrio: -3, traits: { C: 2, N: 1 } },
        "Você estudou para corresponder. O resultado veio; o prazer, não. Aprendeu cedo a diferença entre querer e dever."),
      ch("Duvidar e não entregar nada", "fuga", { proposito: -3, equilibrio: 1, traits: { N: 2, O: -1 } },
        "Você se protegeu da expectativa não tentando. Foi seguro; foi também uma porta que ficou entreaberta."),
    ]),

    ev("i_fe", "infancia", 2, (c) =>
      "A família frequentava um lugar de fé. Havia música, silêncio, promessas e gente que parecia saber o que fazer com a dor. Você olhava tudo com curiosidade e um pouco de medo.",
    [
      ch("Pertencer e encontrar consolo", "conexao", { vinculos: 5, equilibrio: 4, traits: { A: 2 } },
        "Você encontrou um lugar onde não precisava explicar o que sentia. A fé virou abrigo antes de virar pergunta."),
      ch("Fazer perguntas que ninguém queria responder", "verdade", { proposito: 4, vinculos: -2, traits: { O: 2 } },
        "Você perguntou. Algumas respostas te afastaram, outras te aproximaram de um jeito mais seu."),
      ch("Cumprir o ritual sem sentir nada", "dever", { vinculos: 2, equilibrio: -1, traits: { C: 1 } },
        "Você aprendeu a participar por fora. O corpo estava ali; a cabeça, em outro lugar."),
    ]),

    ev("i_doenca_familia", "infancia", 3, (c) =>
      c.mom + " adoeceu. A casa mudou de ritmo: as refeições ficaram mais simples, as vozes mais baixas, e você passou a andar como quem não quer acordar ninguém.",
    [
      ch("Ajudar em tudo o que podia", "cuidado", { vinculos: 6, proposito: 3, saude: -2, traits: { A: 2, C: 2 } },
        "Você cresceu alguns anos naquele mês. Alguém precisava, e você estava ali."),
      ch("Fingir que nada estava acontecendo", "fuga", { equilibrio: -3, vinculos: -2, traits: { N: 2 } },
        "Você continuou indo à escola, brincando, sorrindo. Por dentro, o chão se mexia."),
      ch("Rezar e esperar um milagre", "conexao", { equilibrio: 2, vinculos: 3, traits: { A: 1, N: 1 } },
        "Você pediu em silêncio. Não sabe se foi ouvido, mas sabe que não estava sozinho enquanto pedia."),
    ]),

    ev("i_mudanca_escola", "infancia", 2, (c) =>
      "Você mudou de escola no meio do ano. Os grupos já estavam formados, as piadas já tinham dono, e você era a única pessoa que não sabia onde ficava o banheiro.",
    [
      ch("Se reinventar como alguém mais ousado", "crescimento", { proposito: 4, vinculos: 3, traits: { E: 2, O: 1 } },
        "Você usou a mudança como ensaio. A nova versão não era falsa: era uma parte que ainda não tinha tido espaço."),
      ch("Ficar quieto até alguém se aproximar", "autonomia", { equilibrio: 2, vinculos: -2, traits: { E: -1, O: 1 } },
        "Você esperou. Demorou, mas alguém chegou — e a amizade veio sem esforço de palco."),
      ch("Rebelar-se contra a escola inteira", "risco", { vinculos: -3, equilibrio: -2, saude: -1, traits: { E: 1, A: -2 }, risk: 4 },
        "Você virou o problema antes de virar aluno. Era mais fácil ser temido do que tentar pertencer."),
    ]),
  );

  /* ============================================================
     ADOLESCÊNCIA — 12 a 17
     ============================================================ */
  POOL.push(
    ev("a_corpo", "adolescencia", 4, (c) =>
      "Seu corpo começou a mudar sem pedir licença. O espelho virou um estranho, e você passou a se vestir como quem se esconde.",
    [
      ch("Aceitar o corpo como ele era", "verdade", { equilibrio: 5, saude: 3, traits: { N: -1, A: 1 } },
        "Você parou de negociar com o espelho. Não foi amor à primeira vista, mas foi o começo de uma trégua."),
      ch("Comparar-se com todo mundo", "fuga", { equilibrio: -4, saude: -2, traits: { N: 2, E: -1 } },
        "Você mediu seu valor com a régua dos outros. Nenhuma régua era sua."),
      ch("Transformar o corpo em projeto", "crescimento", { saude: 4, proposito: 2, traits: { C: 2 } },
        "Você encontrou no corpo uma coisa que podia treinar. A disciplina te deu chão — e, às vezes, cobrou demais."),
    ]),

    ev("a_grupo", "adolescencia", 4, (c) =>
      "O grupo tinha regras que ninguém escreveu: o jeito de falar, a roupa, a música, o desprezo por quem ficava de fora. Você queria pertencer, mas alguma coisa em você fazia ruído.",
    [
      ch("Entrar no grupo e seguir as regras", "conexao", { vinculos: 5, proposito: -3, traits: { E: 2, A: -1 } },
        "Você foi aceito. O grupo te deu um lugar e, sem você perceber, uma parte da sua voz."),
      ch("Ficar fora e inventar o seu próprio jeito", "autonomia", { flags: { fora_do_grupo: true }, proposito: 5, vinculos: -4, traits: { O: 2, E: -1 } },
        "Você ficou de fora. Doeu, mas o seu jeito de falar continuou sendo seu."),
      ch("Entrar sem acreditar em nada", "fuga", { vinculos: 2, equilibrio: -3, traits: { N: 1, A: -1 } },
        "Você aprendeu a rir das coisas em que não acreditava. O grupo não percebeu; você, sim."),
    ]),

    ev("a_amor", "adolescencia", 4, (c) =>
      "Havia alguém que fazia o recreio passar mais rápido. Vocês se olhavam, se desviavam, se procuravam de novo. Ninguém tinha coragem de dizer o que era.",
    [
      ch("Dizer o que sentia", "verdade", { flags: { primeiro_amor: true }, vinculos: 7, equilibrio: -1, traits: { E: 2, N: 1 } },
        "Você disse. A resposta não foi o que você imaginou, mas o peito ficou mais leve por ter falado."),
      ch("Esperar um sinal claro", "seguranca", { vinculos: 2, equilibrio: 1, traits: { C: 1, N: 1 } },
        "Você esperou. O sinal nunca foi claro o bastante, e o ano acabou antes da coragem."),
      ch("Provocar para ver se a pessoa se importava", "fuga", { flags: { amor_escondido: true }, vinculos: -2, equilibrio: -2, traits: { E: 1, N: 2 } },
        "Você testou em vez de falar. A pessoa se cansou do teste antes de entender o sentimento."),
    ]),

    ev("a_estudo", "adolescencia", 4, (c) =>
      "A escola passou a valer nota, e a nota passou a valer futuro. Havia festa na sexta e prova na segunda, e você precisava escolher onde colocar a cabeça.",
    [
      ch("Estudar com método e abrir mão de algumas festas", "seguranca", { flags: { disciplina: true }, proposito: 6, recursos: 4, vinculos: -3, traits: { C: 3 } },
        "Você trocou noites por notas. O boletim agradeceu; os amigos, nem tanto."),
      ch("Equilibrar estudo e vida", "conexao", { proposito: 3, vinculos: 4, equilibrio: 2, traits: { C: 1, A: 1 } },
        "Você aprendeu a dosar. Não foi perfeito, mas foi sustentável — e sustentável dura mais."),
      ch("Deixar a escola em segundo plano", "prazer", { vinculos: 5, proposito: -4, recursos: -2, traits: { E: 2, C: -2 } },
        "Você viveu o presente com intensidade. O futuro chegou de qualquer jeito, com uma conta um pouco maior."),
    ]),

    ev("a_risco", "adolescencia", 3, (c) =>
      "A festa era longe, a bebida apareceu e alguém sugeriu voltar de carro com quem já tinha bebido. Todo mundo riu. Você sentiu o frio subir pela nuca.",
    [
      ch("Recusar e chamar alguém para buscar", "verdade", { saude: 4, equilibrio: 3, vinculos: -2, traits: { C: 2, A: -1 } },
        "Você foi chamado de careta. Chegou em casa inteiro. Naquela noite, careta era outro nome para vivo."),
      ch("Entrar no carro para não ficar de fora", "risco", { flags: { risco_jovem: true }, saude: -3, equilibrio: -2, traits: { E: 1, C: -2 }, risk: 14, healthRisk: 8 },
        "Você entrou. O carro chegou, dessa vez. O susto ficou no corpo por semanas."),
      ch("Ir embora sozinho sem avisar ninguém", "autonomia", { saude: 1, vinculos: -4, equilibrio: 1, traits: { O: 1, E: -1 } },
        "Você sumiu na noite. Ninguém soube onde você estava, e você gostou e odiou isso ao mesmo tempo."),
    ]),

    ev("a_familia", "adolescencia", 3, (c) =>
      "A relação com a sua casa virou uma negociação diária: horário, roupa, nota, namoro, futuro. Você queria ser ouvido; eles queriam te proteger. Ninguém sabia falar a mesma língua.",
    [
      ch("Discutir e dizer tudo o que estava entalado", "verdade", { vinculos: -3, equilibrio: 2, proposito: 3, traits: { E: 1, A: -1 } },
        "Você falou alto. Algumas verdades saíram, outras viraram ferida. A casa ficou mais honesta e mais tensa."),
      ch("Obedecer e esperar a fase passar", "seguranca", { vinculos: 4, proposito: -2, equilibrio: -1, traits: { C: 2, N: 1 } },
        "Você engoliu. A paz voltou à mesa, e uma parte de você ficou esperando do lado de fora."),
      ch("Sair de casa sempre que possível", "fuga", { vinculos: -5, equilibrio: 1, traits: { E: 1, O: 1 } },
        "Você passou a viver na rua, na casa dos amigos, em qualquer lugar menos ali. A casa virou endereço, não abrigo."),
    ]),

    ev("a_trabalho", "adolescencia", 3, (c) =>
      "Apareceu a chance de trabalhar. O dinheiro resolveria coisas em casa, mas comeria o tempo de estudar, de dormir, de ser adolescente.",
    [
      ch("Aceitar e ajudar em casa", "dever", { recursos: 7, vinculos: 4, saude: -3, proposito: 2, traits: { C: 2, A: 1 } },
        "Você virou adulto antes da hora. O dinheiro entrou, e com ele uma dignidade que ninguém te deu de graça."),
      ch("Recusar e priorizar os estudos", "crescimento", { proposito: 5, recursos: -3, vinculos: -2, traits: { C: 2, O: 1 } },
        "Você disse não ao dinheiro para dizer sim a um futuro que ainda não existia. Foi uma aposta."),
      ch("Trabalhar escondido dos pais", "autonomia", { recursos: 4, vinculos: -3, saude: -2, traits: { E: 1, C: 1 } },
        "Você escondeu o emprego como se fosse um vício. O dinheiro era seu; o cansaço também."),
    ], { classes: ["baixa", "media"] }),

    ev("a_sonho", "adolescencia", 3, (c) =>
      "Você descobriu uma coisa que te fazia perder a noção do tempo. Não era o que a família chamava de futuro — era o que te fazia acordar.",
    [
      ch("Levar o sonho a sério, mesmo sem apoio", "crescimento", { proposito: 8, recursos: -3, vinculos: -2, traits: { O: 3, C: 1 } },
        "Você escolheu o sonho antes de ter certeza de que daria certo. A vida ficou mais estreita e mais sua."),
      ch("Guardar o sonho como hobby", "seguranca", { proposito: 3, equilibrio: 3, traits: { C: 1, O: 1 } },
        "Você manteve o sonho vivo sem colocá-lo no centro. Talvez tenha sido prudência; talvez tenha sido medo com boa educação."),
      ch("Abandonar o sonho para não sofrer", "fuga", { proposito: -6, equilibrio: -2, traits: { N: 2, O: -1 } },
        "Você matou o sonho antes que ele te matasse. A vida ficou mais segura e um pouco mais cinza."),
    ]),

    ev("a_online", "adolescencia", 3, (c) =>
      "A vida online começou a competir com a vida de carne e osso. Você podia ser outra pessoa ali: mais bonito, mais engraçado, mais corajoso. Às vezes era difícil voltar.",
    [
      ch("Usar a internet para aprender e encontrar gente parecida", "crescimento", { proposito: 5, vinculos: 3, traits: { O: 2, E: 1 } },
        "Você encontrou uma comunidade onde o seu jeito não era defeito. A tela virou ponte, não esconderijo."),
      ch("Performar uma versão ideal de você", "conexao", { vinculos: 2, equilibrio: -4, traits: { E: 1, N: 2 } },
        "Você recebeu likes e perdeu contato com o rosto sem filtro. A plateia cresceu; a intimidade, não."),
      ch("Desligar e ficar mais sozinho", "autonomia", { equilibrio: 3, vinculos: -4, traits: { E: -2, O: 1 } },
        "Você saiu da vitrine. O silêncio foi um alívio e, em alguns dias, uma cela."),
    ]),
  );

  /* ============================================================
     JUVENTUDE — 18 a 24
     ============================================================ */
  POOL.push(
    ev("j_cidade", "juventude", 4, (c) =>
      "A cidade natal começou a ficar pequena. Havia uma oportunidade em outro lugar — estudo, trabalho, amor, ou só a vontade de descobrir se você era outra pessoa longe dali.",
    [
      ch("Partir, mesmo sem saber o que encontraria", "crescimento", { flags: { saiu_de_casa: true }, proposito: 8, recursos: -3, vinculos: -5, traits: { O: 3, E: 1 }, risk: 5 },
        "Você fez as malas. A cidade ficou no retrovisor, e a pessoa que você era ficou junto com ela."),
      ch("Ficar perto da família e do que conhecia", "dever", { vinculos: 7, recursos: 2, proposito: -3, traits: { A: 2, C: 1 } },
        "Você ficou. A casa continuou cheia, e a pergunta sobre quem você poderia ter sido continuou baixa, mas presente."),
      ch("Ir e voltar sempre, sem escolher de verdade", "fuga", { vinculos: 1, proposito: -2, equilibrio: -2, traits: { N: 1 } },
        "Você viveu com um pé em cada lugar. Nunca foi inteiramente de ninguém — nem de você."),
    ]),

    ev("j_amor", "juventude", 4, (c) =>
      "Havia uma pessoa que já não era só um encontro. Vocês dividiam silêncios, contas e planos que ainda não tinham nome. Em algum momento, ficou claro que era preciso decidir o que aquilo era.",
    [
      ch("Apostar na relação e construir junto", "conexao", { vinculos: 9, proposito: 2, equilibrio: 2, traits: { A: 2, C: 1 }, bond: 12 },
        "Você escolheu dividir. A vida ficou mais complicada e mais quente — as duas coisas que o amor faz ao mesmo tempo."),
      ch("Manter leve, sem prometer demais", "autonomia", { vinculos: -2, equilibrio: 2, proposito: 2, traits: { O: 1, E: 1 }, bond: -5 },
        "Você protegeu a própria liberdade. A pessoa entendeu, ou fingiu entender. O tempo diria."),
      ch("Terminar antes que desse errado", "fuga", { vinculos: -8, equilibrio: -3, traits: { N: 2, C: -1 }, bond: -20 },
        "Você saiu antes de ser deixado. Doeu do mesmo jeito, só que sem a chance de descobrir o que poderia ter sido."),
    ]),

    ev("j_dinheiro", "juventude", 4, (c) =>
      "O primeiro salário caiu na conta. Era menor do que você imaginava e maior do que qualquer coisa que já tinha sido sua. Junto com ele veio a primeira fatura de cartão.",
    [
      ch("Guardar e aprender a viver com pouco", "seguranca", { flags: { poupanca: true }, recursos: 7, equilibrio: 3, vinculos: -1, traits: { C: 3 } },
        "Você aprendeu o valor de um mês. O dinheiro não virou liberdade total, mas virou chão."),
      ch("Gastar com o que nunca teve", "prazer", { recursos: -5, equilibrio: 2, vinculos: 3, traits: { E: 1, C: -2 } },
        "Você comprou o que a infância não pôde. O prazer foi real; a conta também."),
      ch("Ajudar em casa antes de qualquer coisa", "dever", { vinculos: 6, recursos: -4, proposito: 3, traits: { A: 2, C: 1 } },
        "Você devolveu antes de receber. A casa respirou, e você aprendeu que dinheiro também é uma forma de abraço."),
    ]),

    ev("j_amizade", "juventude", 3, (c) =>
      (c.friendPronoun === "ela" ? "Uma amiga" : "Um amigo") + " entrou em apuros e apareceu na sua porta tarde da noite. " + (c.friendPronoun === "ela" ? "Ela" : "Ele") + " precisava de um lugar para ficar, de dinheiro ou de alguém que não fizesse perguntas.",
    [
      ch("Abrir a porta sem cobrar explicação", "conexao", { vinculos: 8, recursos: -3, equilibrio: -1, traits: { A: 2 } },
        (c) => "Você abriu. " + (c.friendPronoun === "ela" ? "Ela" : "Ele") + " dormiu no sofá por três dias e nunca esqueceu. Amizade também se paga em presença."),
      ch("Ajudar com limites claros", "verdade", { vinculos: 4, equilibrio: 3, traits: { C: 1, A: 1 } },
        "Você ajudou e disse até onde podia ir. Foi menos romântico e mais sustentável."),
      ch("Dizer que não podia naquele momento", "seguranca", { vinculos: -4, equilibrio: 1, traits: { C: 1 } },
        "Você disse não. A amizade esfriou, mas o seu limite ficou de pé."),
    ]),

    ev("j_familia", "juventude", 3, (c) =>
      "Em casa, alguém precisava de você. " + c.pick(["Uma conta atrasada.", "Um irmão mais novo em apuros.", "Uma mãe cansada demais.", "Um pai que não sabia pedir."]) + " O pedido não veio em palavras; veio no jeito de olhar.",
    [
      ch("Assumir a responsabilidade", "dever", { vinculos: 8, recursos: -4, saude: -2, traits: { C: 2, A: 1 } },
        "Você assumiu. A família ficou mais segura e você, mais velho do que a idade permitia."),
      ch("Ajudar sem abandonar os próprios planos", "verdade", { vinculos: 4, proposito: 3, equilibrio: 2, traits: { C: 1, A: 1 } },
        "Você encontrou um meio. Não foi heroico, foi possível — e possível também salva."),
      ch("Fingir que não viu", "fuga", { vinculos: -7, equilibrio: -3, traits: { N: 2, A: -1 } },
        "Você virou as costas. A casa não cobrou, mas você cobrou de si mesmo por anos."),
    ]),

    ev("j_saude_mental", "juventude", 3, (c) =>
      "Começou com noites sem dormir e uma tristeza que não tinha nome. Depois vieram os dias em que levantar da cama parecia uma tarefa grande demais.",
    [
      ch("Procurar ajuda profissional", "verdade", { saude: 6, equilibrio: 7, vinculos: 2, recursos: -4, traits: { C: 2, N: -1 } },
        "Você pediu ajuda. Não foi rápido nem linear, mas você aprendeu que a dor mental também tem tratamento."),
      ch("Esconder e seguir funcionando", "fuga", { saude: -6, equilibrio: -6, vinculos: -2, traits: { N: 3, C: 1 } },
        "Você continuou. Ninguém percebeu, e você aprendeu a sorrir por fora enquanto desaparecia por dentro."),
      ch("Buscar alívio no que estava à mão", "prazer", { saude: -5, equilibrio: -4, recursos: -3, traits: { N: 2, C: -2 }, healthRisk: 5 },
        "Você encontrou um botão de desligar. Ele funcionava por algumas horas e cobrava no dia seguinte."),
    ]),

    ev("j_oportunidade", "juventude", 3, (c) =>
      "Uma oportunidade apareceu: maior do que você, longe do que era seguro, com prazo para responder. Alguém acreditou em você antes de você mesmo.",
    [
      ch("Aceitar e crescer no susto", "risco", { proposito: 8, recursos: 5, equilibrio: -3, traits: { O: 2, E: 2 }, risk: 4 },
        "Você aceitou sem estar pronto. Aprendeu no caminho, com o coração acelerado. Era assim que se crescia."),
      ch("Negociar condições antes de aceitar", "verdade", { proposito: 5, recursos: 4, equilibrio: 2, traits: { C: 2, E: 1 } },
        "Você pediu o que precisava. A oportunidade ficou menor e mais sua."),
      ch("Recusar por medo de não dar conta", "fuga", { proposito: -6, equilibrio: 1, traits: { N: 2, O: -1 } },
        "Você disse não. A vida continuou, mas a pergunta ficou: e se você tivesse tentado?"),
    ]),

    ev("j_causa", "juventude", 3, (c) =>
      "Uma causa começou a te chamar: um bairro, uma greve, uma igreja, um partido, uma pessoa invisível que precisava de voz. Participar custaria tempo e talvez segurança.",
    [
      ch("Entrar de corpo e alma", "crescimento", { flags: { causa: true }, proposito: 8, vinculos: 5, recursos: -3, saude: -1, traits: { O: 2, A: 2 } },
        "Você encontrou um lugar onde a sua voz importava. A causa te deu um propósito e uma comunidade."),
      ch("Apoiar de longe, sem se expor", "seguranca", { proposito: 2, equilibrio: 2, traits: { C: 1 } },
        "Você ajudou sem aparecer. Foi prudente; também foi uma forma de manter a dor à distância."),
      ch("Acreditar que não era problema seu", "fuga", { proposito: -3, vinculos: -2, traits: { A: -1 } },
        "Você seguiu. A causa continuou sem você, e uma parte de você continuou sem a causa."),
    ]),
  );

  /* ============================================================
     VIDA ADULTA — 25 a 34
     ============================================================ */
  POOL.push(
    ev("ad_carreira", "adulto", 4, (c) =>
      "Você já tinha um caminho profissional, mas apareceu outro: mais arriscado, mais interessante, menos seguro. O salário antigo pagava as contas; o novo prometia um futuro diferente.",
    [
      ch("Trocar e apostar no novo", "risco", { flags: { apostou: true }, recursos: 3, proposito: 8, equilibrio: -3, vinculos: -2, traits: { O: 2, E: 2 }, risk: 4 },
        "Você trocou. O começo foi instável e vivo. Pela primeira vez em anos, segunda-feira não era só obrigação."),
      ch("Negociar uma transição segura", "verdade", { recursos: 5, proposito: 5, equilibrio: 2, traits: { C: 2, E: 1 } },
        "Você conversou, planejou, saiu pela porta da frente. Não foi o mais ousado; foi o mais sustentável."),
      ch("Ficar onde estava, pelo salário", "seguranca", { recursos: 6, proposito: -5, equilibrio: 1, traits: { C: 2, N: 1 } },
        "Você ficou. O contracheque agradeceu. Uma parte de você começou a contar os anos."),
    ]),

    ev("ad_casa", "adulto", 3, (c) =>
      "A casa deixou de ser a casa dos seus pais. Você precisava decidir onde morar, com quem e por quanto tempo — e cada opção dizia algo sobre o futuro que você queria.",
    [
      ch("Comprar, mesmo com dívida longa", "seguranca", { recursos: -5, equilibrio: 3, vinculos: 3, traits: { C: 3 } },
        "Você assinou. A casa era sua e o banco também. Havia um orgulho novo e um peso novo."),
      ch("Alugar e manter a liberdade", "autonomia", { recursos: -2, equilibrio: 4, proposito: 2, traits: { O: 1, C: 1 } },
        "Você escolheu poder mudar. O teto era alugado; a vida, menos."),
      ch("Voltar para a casa da família", "dever", { vinculos: 6, recursos: 4, proposito: -3, traits: { A: 2, C: 1 } },
        "Você voltou. A casa te acolheu e te cobrou um preço que só quem volta conhece."),
    ]),

    ev("ad_amizade", "adulto", 3, (c) =>
      "Os amigos começaram a se espalhar: casamento, filho, mudança, trabalho. O grupo que se via toda semana virou um grupo de mensagens que ninguém respondia.",
    [
      ch("Marcar encontros e manter o vínculo", "conexao", { vinculos: 7, equilibrio: 3, traits: { A: 2, E: 1 } },
        "Você insistiu. Alguns encontros foram ruins, outros salvaram o ano. A amizade não morreu de agenda."),
      ch("Aceitar que as pessoas mudam", "verdade", { vinculos: 2, equilibrio: 4, traits: { O: 2, A: 1 } },
        "Você deixou ir com gratidão. Algumas amizades não acabaram: só viraram outra coisa."),
      ch("Desistir de todos e focar na sua vida", "fuga", { vinculos: -7, proposito: 2, traits: { C: 1, E: -2 } },
        "Você fechou a porta para não sentir a falta. A vida ficou mais eficiente e mais estreita."),
    ]),

    ev("ad_burnout", "adulto", 4, (c) =>
      "Você começou a acordar cansado antes do dia começar. O trabalho ocupava tudo, e o corpo começou a mandar sinais que você preferia ignorar.",
    [
      ch("Diminuir o ritmo e pedir ajuda", "verdade", { saude: 7, equilibrio: 6, recursos: -4, traits: { C: 2, N: -1 } },
        "Você parou antes de quebrar. O mundo não acabou; a sua cabeça voltou a caber em você."),
      ch("Aguentar mais um pouco", "dever", { saude: -7, equilibrio: -4, recursos: 3, traits: { C: 2, N: 2 }, healthRisk: 4 },
        "Você aguentou. O trabalho ficou em dia; o corpo ficou devendo."),
      ch("Mudar de vida radicalmente", "risco", { saude: 3, proposito: 5, recursos: -6, vinculos: -2, traits: { O: 2, E: 1 } },
        "Você largou o que não cabia mais. Foi assustador e, por algum tempo, foi a coisa mais honesta que você fez."),
    ]),

    ev("ad_tentacao", "adulto", 3, (c) =>
      "Alguém apareceu no seu caminho com a facilidade de quem não carrega as suas responsabilidades. A conversa era leve, o olhar era novo, e você sentiu uma parte sua acordar.",
    [
      ch("Cortar o contato antes que virasse algo", "verdade", { vinculos: 4, equilibrio: 4, traits: { C: 2, A: 1 } },
        "Você recuou. Não por falta de desejo, mas por respeito ao que havia construído."),
      ch("Deixar acontecer e esconder", "fuga", { flags: { traiu: true }, vinculos: -8, equilibrio: -5, traits: { N: 2, C: -2 } },
        "Você viveu o que queria e escondeu o que podia. A mentira ocupou um quarto dentro de casa."),
      ch("Conversar com o par sobre o que estava faltando", "conexao", { vinculos: 6, equilibrio: 3, traits: { A: 2, C: 1 } },
        "Você levou a falta para a mesa. Doeu, mas foi a primeira conversa honesta em muito tempo."),
    ]),

    ev("ad_familia", "adulto", 3, (c) =>
      "Um irmão ou um primo apareceu pedindo dinheiro emprestado. A quantia era grande para você e pequena para o problema dele. Não havia resposta fácil.",
    [
      ch("Emprestar o que podia perder", "cuidado", { vinculos: 6, recursos: -4, equilibrio: -1, traits: { A: 2 } },
        "Você emprestou sem prometer que seria fácil. A família lembrou. O dinheiro, talvez, não voltasse."),
      ch("Emprestar com um acordo claro", "verdade", { vinculos: 3, recursos: -2, equilibrio: 3, traits: { C: 2, A: 1 } },
        "Você ajudou e escreveu as regras. Foi menos caloroso e mais respeitoso."),
      ch("Recusar e explicar o motivo", "seguranca", { vinculos: -3, recursos: 2, equilibrio: 2, traits: { C: 2, A: -1 } },
        "Você disse não. A relação esfriou; o seu limite ficou claro."),
    ]),

    ev("ad_dinheiro", "adulto", 3, (c) =>
      "Uma proposta de investimento prometia multiplicar o que você tinha. Pessoas de confiança estavam dentro. O medo e a ganância usavam o mesmo rosto.",
    [
      ch("Investir o que podia perder", "risco", { recursos: -3, equilibrio: -2, traits: { O: 1, E: 1 }, risk: 6 },
        "Você entrou com o que podia. O retorno veio, ou não veio; o aprendizado veio de qualquer forma."),
      ch("Estudar antes de decidir", "seguranca", { recursos: 4, equilibrio: 3, traits: { C: 3 } },
        "Você leu as letras pequenas. Não ficou rico da noite para o dia, mas continuou de pé."),
      ch("Recusar e guardar o que tinha", "seguranca", { recursos: 3, equilibrio: 4, traits: { C: 2, N: -1 } },
        "Você disse não à promessa. O dinheiro ficou parado e você também — em paz."),
    ]),
  );

  /* ============================================================
     MEIO DA VIDA — 35 a 49
     ============================================================ */
  POOL.push(
    ev("m_carreira", "meio", 4, (c) =>
      "Você chegou a um lugar profissional que custou anos. Agora havia duas perguntas: subir mais ou mudar de direção? O corpo já não tinha a mesma pressa da cabeça.",
    [
      ch("Subir, mesmo que custe a vida pessoal", "crescimento", { recursos: 8, proposito: 5, saude: -4, vinculos: -5, traits: { C: 2, E: 1 } },
        "Você subiu. O cargo veio com uma vista melhor e menos gente ao redor da mesa."),
      ch("Mudar de área e recomeçar", "risco", { recursos: -4, proposito: 9, equilibrio: 2, traits: { O: 3, E: 1 }, risk: 5 },
        "Você recomeçou. O susto foi grande; a sensação de estar vivo, maior."),
      ch("Ficar e proteger o que construiu", "seguranca", { recursos: 4, equilibrio: 3, proposito: -3, traits: { C: 2, N: 1 } },
        "Você ficou. A estabilidade te abraçou e, em alguns dias, te apertou."),
    ]),

    ev("m_corpo", "meio", 4, (c) =>
      "O corpo mandou um aviso: pressão alta, coluna, um exame que pediu atenção. Não era sentença, mas era um recado escrito em letras que você não podia mais ignorar.",
    [
      ch("Mudar hábitos de verdade", "verdade", { saude: 8, equilibrio: 5, recursos: -3, traits: { C: 3, N: -1 } },
        "Você mudou o que dava para mudar. Não foi estético: foi sobre continuar aqui."),
      ch("Tomar o remédio e seguir como antes", "seguranca", { saude: 2, equilibrio: 1, recursos: -2, traits: { C: 1, N: 1 } },
        "Você tratou o sintoma e manteve a rotina. O corpo agradeceu em parte e continuou esperando o resto."),
      ch("Ignorar e confiar na sorte", "fuga", { saude: -7, equilibrio: -3, traits: { N: 2, C: -2 }, healthRisk: 8 },
        "Você guardou o exame na gaveta. A sorte foi chamada para uma reunião que não era dela."),
    ]),

    ev("m_pais", "meio", 4, (c) =>
      c.mom + " começou a precisar de você do jeito que você precisou dela. As posições se inverteram sem aviso: agora era você quem segurava a mão, marcava consulta e fingia que não tinha medo.",
    [
      ch("Cuidar de perto, mesmo cansado", "cuidado", { flags: { cuidou_pais: true }, vinculos: 8, saude: -3, proposito: 4, traits: { A: 2, C: 2 } },
        (c) => "Você cuidou. Não foi " + (c.player.gender === "f" ? "a filha perfeita" : "o filho perfeito") + ", foi " + (c.player.gender === "f" ? "a filha possível" : "o filho possível") + ". Ela soube."),
      ch("Pagar o melhor cuidado que podia", "seguranca", { recursos: -7, vinculos: 4, equilibrio: 2, traits: { C: 2 } },
        "Você resolveu com dinheiro o que não cabia na agenda. Funcionou; o abraço ficou faltando."),
      ch("Afastar-se para não ver a decadência", "fuga", { vinculos: -9, equilibrio: -4, traits: { N: 3 } },
        "Você se afastou. A imagem que ficou foi a de antes — e a culpa veio morar no lugar da presença."),
    ]),

    ev("m_casamento", "meio", 3, (c) =>
      "O casamento virou rotina: contas, filhos, silêncios educados. Você amava, mas havia dias em que o amor parecia uma tarefa administrativa.",
    [
      ch("Investir em conversa e terapia de casal", "conexao", { vinculos: 8, equilibrio: 5, recursos: -4, bond: 15, traits: { A: 2, C: 1 } },
        "Vocês conversaram com coragem. Não voltou a ser lua de mel; voltou a ser escolha."),
      ch("Aceitar que era assim e seguir", "seguranca", { vinculos: 2, equilibrio: -2, bond: -3, traits: { C: 1, N: 1 } },
        "Você aceitou. A casa continuou de pé, e uma parte de vocês continuou esperando."),
      ch("Separar-se para recomeçar", "autonomia", { flags: { separou: true }, vinculos: -6, equilibrio: 3, recursos: -5, bond: -30, traits: { O: 2, N: 2 } },
        "Vocês se separaram. Doeu como uma amputação; depois veio um silêncio que era seu."),
    ], { condition: (s) => !!s.partner }),

    ev("m_filhos", "meio", 3, (c) =>
      (c.childRole === "filha" ? "Sua filha" : "Seu filho") + " já não era uma criança. " + (c.childPronoun === "ela" ? "Ela" : "Ele") + " começou a olhar para você como alguém que podia errar — e a apontar os erros com a precisão de quem aprendeu observando.",
    [
      ch("Ouvir sem se defender", "conexao", { vinculos: 7, equilibrio: 3, traits: { A: 2, O: 1 } },
        (c) => "Você ouviu. Não concordou com tudo, mas ficou. Às vezes é isso que " + c.childName + " precisa saber."),
      ch("Impor autoridade e esperar obediência", "dever", { vinculos: -5, proposito: 2, traits: { C: 2, A: -1 } },
        (c) => "Você impôs. A casa ficou em ordem; a conversa com " + c.childName + " ficou para outra década."),
      ch("Dar espaço e deixar o tempo agir", "autonomia", { vinculos: 2, equilibrio: 2, traits: { O: 1, C: 1 } },
        (c) => "Você se afastou o suficiente para " + c.childName + " crescer. Doeu não ser chamado, mas era o trabalho."),
    ], { condition: (s) => s.children && s.children.length > 0 }),

    ev("m_sentido", "meio", 5, (c) =>
      "Você acordou e percebeu que a vida que tinha era a vida que havia construído. Não era ruim. Só não era, talvez, a que você imaginou aos vinte anos.",
    [
      ch("Fazer as pazes com o que foi possível", "verdade", { equilibrio: 8, proposito: 4, traits: { N: -2, A: 2 } },
        "Você parou de comparar. A vida real não era menor: era outra. E era sua."),
      ch("Mudar o que ainda dava para mudar", "crescimento", { proposito: 7, recursos: -3, equilibrio: 2, traits: { O: 2, C: 2 } },
        "Você fez uma lista do que ainda cabia. Não era tudo, mas era o suficiente para recomeçar."),
      ch("Culpar o mundo pelo que não aconteceu", "fuga", { equilibrio: -6, vinculos: -3, traits: { N: 3, A: -1 } },
        "Você apontou para fora. O mundo não respondeu, e a pergunta continuou dentro."),
    ]),

    ev("m_amizade", "meio", 3, (c) =>
      (c.friendPronoun === "ela" ? "Uma amiga" : "Um amigo") + " de juventude reapareceu. " + (c.friendPronoun === "ela" ? "Ela" : "Ele") + " estava diferente, e você também. Havia uma dívida antiga entre vocês que ninguém sabia como cobrar.",
    [
      ch("Retomar de onde parou", "conexao", { vinculos: 7, equilibrio: 3, traits: { A: 2, O: 1 } },
        "Vocês riram do que doía e falaram do que calava. A amizade não voltou igual: voltou maior."),
      ch("Conversar sobre a dívida", "verdade", { vinculos: 4, equilibrio: 4, traits: { C: 2, A: 1 } },
        "Você colocou o assunto na mesa. Foi desconfortável e necessário."),
      ch("Manter a distância educada", "seguranca", { vinculos: -3, equilibrio: 1, traits: { N: 1 } },
        "Você cumprimentou e seguiu. Algumas portas ficam fechadas para não doer."),
    ]),

    ev("m_dinheiro", "meio", 3, (c) =>
      "Uma crise econômica ou um imprevisto levou parte do que você tinha. Não era ruína, mas era o suficiente para o chão tremer.",
    [
      ch("Cortar o que era supérfluo e reorganizar", "seguranca", { recursos: 5, equilibrio: 3, vinculos: -2, traits: { C: 3 } },
        "Você cortou, renegociou, respirou. A vida ficou menor e mais controlável."),
      ch("Pedir ajuda à família", "conexao", { vinculos: 5, recursos: 3, equilibrio: -2, traits: { A: 2, N: 1 } },
        "Você pediu. Foi humilhante e humano, e alguém estendeu a mão."),
      ch("Esconder a situação e manter as aparências", "fuga", { recursos: -3, equilibrio: -5, vinculos: -2, traits: { N: 2, C: -1 } },
        "Você continuou sorrindo. A conta cresceu atrás do sorriso."),
    ]),
  );

  /* ============================================================
     MATURIDADE — 50 a 64
     ============================================================ */
  POOL.push(
    ev("mt_saude", "maturidade", 4, (c) =>
      "Uma condição crônica se instalou. Não era o fim, mas era um novo jeito de negociar com o corpo todos os dias.",
    [
      ch("Aprender a viver com ela", "verdade", { saude: 6, equilibrio: 5, recursos: -3, traits: { C: 2, N: -1 } },
        "Você fez as pazes com o limite. Não foi derrota; foi um acordo que permitiu continuar."),
      ch("Lutar contra o corpo", "risco", { saude: -6, equilibrio: -4, traits: { E: 1, N: 2 }, healthRisk: 6 },
        "Você tentou vencer o corpo. Ele cobrou juros."),
      ch("Reorganizar a vida em torno do cuidado", "seguranca", { saude: 4, equilibrio: 3, proposito: -2, recursos: -2, traits: { C: 2 } },
        "Você colocou a saúde no centro. A vida ficou mais lenta e mais longa."),
    ]),

    ev("mt_netos", "maturidade", 3, (c) =>
      "Um neto ou uma neta chegou. Você viu no rosto da criança traços de pessoas que já tinham partido, e o tempo fez uma dobra estranha e bonita.",
    [
      ch("Participar da criação com presença", "cuidado", { vinculos: 9, proposito: 5, saude: -1, traits: { A: 2, C: 1 } },
        "Você contou histórias, buscou na escola, guardou segredos. A criança aprendeu seu nome antes de aprender o mundo."),
      ch("Ajudar com dinheiro e distância", "seguranca", { recursos: -5, vinculos: 4, traits: { C: 1 } },
        "Você ajudou sem invadir. Foi uma forma de amor que não pedia palco."),
      ch("Manter a vida como era", "autonomia", { vinculos: -4, equilibrio: 2, traits: { E: -1, O: 1 } },
        "Você não mudou a rotina. A criança cresceu com a sua ausência e com as histórias que outros contaram."),
    ], { condition: (s) => s.children && s.children.length > 0 }),

    ev("mt_mentoria", "maturidade", 3, (c) =>
      "Alguém mais jovem começou a pedir conselhos. Você percebeu que sabia coisas que não estavam escritas em lugar nenhum — e que ensinar era uma forma de não desaparecer.",
    [
      ch("Aceitar o papel de mestre", "cuidado", { proposito: 7, vinculos: 5, traits: { A: 2, C: 1 } },
        "Você passou adiante o que sabia. Alguém saiu melhor, e você também."),
      ch("Ensinar apenas o essencial e seguir", "seguranca", { proposito: 3, equilibrio: 3, traits: { C: 1 } },
        "Você deu o mapa sem caminhar junto. Foi suficiente para alguns."),
      ch("Recusar, achando que não tinha nada a ensinar", "fuga", { proposito: -4, vinculos: -3, traits: { N: 2 } },
        "Você disse que não sabia. A pessoa encontrou outro mestre; você ficou com a sensação de ter perdido algo."),
    ]),

    ev("mt_perda", "maturidade", 4, (c) =>
      "Alguém que caminhou com você por décadas partiu. A casa ficou com um silêncio novo, e você precisou aprender a viver com uma ausência que tinha nome.",
    [
      ch("Deixar a dor acontecer e pedir companhia", "conexao", { equilibrio: 5, vinculos: 7, saude: -1, traits: { A: 2, N: 1 } },
        "Você chorou com gente por perto. A dor não passou; passou a caber."),
      ch("Ocupar o tempo para não sentir", "fuga", { equilibrio: -6, saude: -3, traits: { C: 1, N: 2 } },
        "Você se ocupou até não sobrar espaço. A ausência esperou."),
      ch("Transformar a perda em cuidado pelos outros", "cuidado", { proposito: 6, vinculos: 5, equilibrio: 2, traits: { A: 2 } },
        "Você cuidou de outros como quem cuida de si. A memória virou gesto."),
    ]),

    ev("mt_reconciliacao", "maturidade", 3, (c) =>
      "Uma pessoa com quem você tinha rompido há anos mandou notícias. Não pedia desculpas; pedia uma conversa. Você tinha motivos para não responder.",
    [
      ch("Aceitar conversar sem prometer perdão", "verdade", { vinculos: 5, equilibrio: 5, traits: { A: 2, O: 1 } },
        "Vocês conversaram. Não houve abraço cinematográfico, mas houve um fim menos torto."),
      ch("Perdoar e retomar", "conexao", { vinculos: 7, equilibrio: 3, traits: { A: 3 } },
        "Você perdoou. Não por nobreza, mas porque carregar aquilo já pesava mais que a mágoa."),
      ch("Não responder", "seguranca", { equilibrio: 1, vinculos: -3, traits: { N: 1 } },
        "Você deixou no silêncio. A história terminou como tinha começado: sem explicação."),
    ]),
  );

  /* ============================================================
     VELHICE — 65+
     ============================================================ */
  POOL.push(
    ev("v_corpo", "velhice", 4, (c) =>
      "O corpo ficou mais lento. Levantar da cadeira virou um projeto, e o mundo pareceu feito para gente com pressa.",
    [
      ch("Aceitar o ritmo e adaptar a casa", "verdade", { saude: 5, equilibrio: 5, recursos: -3, traits: { C: 1, N: -1 } },
        "Você mudou os móveis, os horários, a forma de pedir ajuda. Não foi desistir; foi continuar com inteligência."),
      ch("Forçar o corpo a provar que ainda podia", "risco", { saude: -6, equilibrio: -2, traits: { E: 1, C: -1 }, healthRisk: 7 },
        "Você forçou. O corpo respondeu com uma queda, uma fratura, uma lição."),
      ch("Reduzir o mundo ao que era seguro", "seguranca", { saude: 2, equilibrio: 2, vinculos: -3, traits: { N: 1 } },
        "Você encolheu o mapa. Menos risco, menos encontros, menos surpresa."),
    ]),

    ev("v_solidao", "velhice", 4, (c) =>
      "A casa ficou grande demais para uma pessoa só. Você tinha histórias, mas nem sempre tinha com quem dividi-las.",
    [
      ch("Procurar companhia e criar novos vínculos", "conexao", { vinculos: 8, equilibrio: 5, saude: 2, traits: { E: 1, A: 2 } },
        "Você encontrou gente em lugares improváveis. A velhice não foi uma sala de espera: foi um bairro novo."),
      ch("Aprender a ficar bem sozinho", "autonomia", { equilibrio: 5, vinculos: -2, traits: { O: 1, E: -1 } },
        "Você fez da solidão uma companhia. Havia dias bons e dias em que o silêncio pesava."),
      ch("Esperar que alguém aparecesse", "fuga", { equilibrio: -5, vinculos: -3, traits: { N: 2 } },
        "Você esperou. A porta continuou fechada, e o tempo continuou passando."),
    ]),

    ev("v_memoria", "velhice", 3, (c) =>
      "Você começou a esquecer nomes, compromissos, o lugar onde deixou os óculos. A memória, que sempre foi sua casa, começou a mudar os móveis de lugar.",
    [
      ch("Escrever e contar o que lembrava", "crescimento", { proposito: 7, vinculos: 4, equilibrio: 3, traits: { O: 2, C: 2 } },
        "Você escreveu, gravou, contou. A memória ficou mais leve quando passou a ser compartilhada."),
      ch("Esconder os esquecimentos por vergonha", "fuga", { equilibrio: -5, vinculos: -4, traits: { N: 3 } },
        "Você fingiu lembrar. O medo de parecer frágil te isolou mais que a própria fragilidade."),
      ch("Aceitar a ajuda de quem estava perto", "conexao", { vinculos: 6, equilibrio: 4, traits: { A: 2, N: -1 } },
        "Você deixou que ajudassem. A memória não voltou inteira, mas a dignidade ficou."),
    ]),

    ev("v_gratidao", "velhice", 3, (c) =>
      "Numa tarde sem pressa, você se pegou fazendo uma lista mental de tudo o que tinha sido bom. A lista era maior do que você esperava.",
    [
      ch("Agradecer às pessoas que ainda estavam", "conexao", { vinculos: 8, equilibrio: 6, traits: { A: 3 } },
        "Você ligou, abraçou, disse obrigado sem motivo. Algumas pessoas choraram. Você também."),
      ch("Guardar a gratidão em silêncio", "autonomia", { equilibrio: 4, proposito: 3, traits: { O: 1, E: -1 } },
        "Você guardou. A paz foi sua, sem plateia."),
      ch("Lamentar o que não deu tempo", "fuga", { equilibrio: -5, proposito: -2, traits: { N: 2 } },
        "Você olhou para o que faltou. A lista do bom ficou esperando na outra mão."),
    ]),
  );

  /* ============================================================
     MARCOS — eventos que sempre acontecem
     ============================================================ */
  MILESTONES.push(
    {
      id: "ms_rumo", age: 18, stage: "juventude", title: "A primeira grande escolha",
      text: (c) =>
        "Aos dezoito anos, o mundo pediu uma resposta. Estudar, trabalhar, ficar ou partir? Ninguém tinha o mapa, e todos pareciam saber o caminho.",
      choices: [
        ch("Estudar, mesmo que fosse longe", "crescimento", { proposito: 8, recursos: -3, vinculos: -4, traits: { O: 2, C: 2 } },
          "Você escolheu o caminho mais longo. A formatura veio anos depois, com um orgulho que ninguém podia tirar de você."),
        ch("Trabalhar e construir com as próprias mãos", "seguranca", { recursos: 7, proposito: 3, saude: -2, traits: { C: 2, A: 1 } },
          "Você começou a ganhar antes de saber o que queria. O dinheiro abriu portas que o diploma talvez não abrisse."),
        ch("Ficar perto da família e do que já existia", "dever", { vinculos: 8, recursos: 1, proposito: -3, traits: { A: 2, C: 1 } },
          "Você ficou. A casa continuou cheia. A pergunta sobre o resto do mundo ficou guardada, mas não desapareceu."),
      ],
    },
    {
      id: "ms_amor", age: 27, stage: "juventude", title: "O amor pediu uma resposta",
      condition: (s) => !!s.partner,
      text: (c) =>
        "Você e " + c.partnerName + " já tinham atravessado mais estações do que qualquer namoro de verão. Um dia, a pergunta apareceu entre uma conta e um café: e agora?",
      choices: [
        ch("Casar e construir uma vida a dois", "conexao", { vinculos: 10, bond: 15, equilibrio: 3, recursos: -3, traits: { A: 2, C: 1 } }, null, "marry"),
        ch("Continuar juntos, sem cerimônia", "autonomia", { vinculos: 6, bond: 8, equilibrio: 2, traits: { O: 1, C: 1 } }, null, "live"),
        ch("Terminar e seguir sozinho", "fuga", { vinculos: -8, bond: -40, equilibrio: 2, traits: { N: 2, O: 1 } },
          (c) => "Você terminou e seguiu " + (c.player.gender === "f" ? "sozinha" : "sozinho") + ". Doeu do mesmo jeito, só que sem a chance de descobrir o que poderia ter sido.", "leave"),
      ],
    },
    {
      id: "ms_filhos", age: 32, stage: "adulto", title: "A pergunta que mudava tudo",
      condition: (s) => !!s.partner && (!s.children || s.children.length === 0),
      text: (c) =>
        "A pergunta veio num domingo, entre o almoço e a novela: vocês iam ter filhos? Não havia resposta certa — havia a vida que vocês queriam e a que conseguiam sustentar.",
      choices: [
        ch("Ter um filho agora", "cuidado", { vinculos: 8, proposito: 5, recursos: -6, saude: -2, traits: { A: 2, C: 2 } }, null, "child"),
        ch("Esperar mais um pouco", "seguranca", { equilibrio: 2, vinculos: 1, bond: 3, traits: { C: 1, N: 1 } }, null, "later"),
        ch("Escolher não ter filhos", "autonomia", { equilibrio: 4, recursos: 3, proposito: -2, traits: { O: 1, C: 1 } }, null, "nochild"),
      ],
    },
    {
      id: "ms_filhos_tarde", age: 38, stage: "meio", title: "A vida que ficou para depois",
      condition: (s) => !!s.wantChildLater && !!s.partner && (!s.children || s.children.length === 0),
      text: (c) =>
        "Você e " + c.partnerName + " tinham adiado a conversa sobre filhos. O tempo passou, a casa ficou mais silenciosa e a pergunta voltou — agora com menos pressa e mais peso.",
      choices: [
        ch("Ter um filho agora", "cuidado", { vinculos: 9, proposito: 5, recursos: -5, saude: -2, traits: { A: 2, C: 2 } }, null, "child"),
        ch("Escolher não ter filhos", "autonomia", { equilibrio: 4, recursos: 3, proposito: -1, traits: { O: 1, C: 1 } }, null, "nochild"),
        ch("Acolher a vida como ela é", "verdade", { equilibrio: 6, vinculos: 3, traits: { N: -1, A: 1 } },
          "Você parou de tratar a vida como um projeto atrasado. O que havia era suficiente para ser vivido."),
      ],
    },
    {
      id: "ms_aposentadoria", age: 65, stage: "velhice", title: "A agenda ficou em branco",
      text: (c) =>
        "Aos sessenta e cinco, a aposentadoria deixou de ser uma palavra distante. A agenda esvaziou, e com ela veio uma pergunta que o trabalho mantinha do lado de fora: quem é você sem a função?",
      choices: [
        ch("Aposentar e viver o que sobrou", "prazer", { saude: 4, equilibrio: 5, proposito: -2, recursos: -4, traits: { O: 1, N: -1 } },
          "Você pendurou o crachá. Os primeiros meses foram um domingo comprido; depois, viraram uma vida.", "retire"),
        ch("Continuar trabalhando enquanto desse", "dever", { recursos: 5, proposito: 3, saude: -3, traits: { C: 2 } },
          "Você continuou. A rotina te manteve de pé e te impediu de descobrir o que havia fora dela.", "keep"),
        ch("Reinventar-se em outra coisa", "crescimento", { proposito: 7, recursos: -3, equilibrio: 2, traits: { O: 2, E: 1 } },
          "Você começou de novo, com menos tempo e mais coragem. A idade virou assunto, não limite.", "reinvent"),
      ],
    },
    {
      id: "ms_final", age: 80, stage: "velhice", title: "O último capítulo",
      text: (c) =>
        "O corpo começou a pedir silêncio. Você já tinha vivido mais do que muitos, e menos do que gostaria. Restava decidir como atravessar o que vinha.",
      choices: [
        ch("Aceitar e despedir-se com calma", "verdade", { equilibrio: 8, saude: -3, vinculos: 4, traits: { N: -2, A: 2 } },
          "Você fez as pazes com o tempo. Não houve rendição: houve uma despedida com a porta aberta.", "accept"),
        ch("Lutar por mais tempo", "risco", { saude: 3, equilibrio: -2, recursos: -3, traits: { E: 1, C: 1 }, healthRisk: 3 },
          "Você escolheu lutar. O corpo resistiu mais um pouco, e você descobriu que viver também é teimosia.", "fight"),
        ch("Reunir quem ficou", "conexao", { vinculos: 10, equilibrio: 4, traits: { A: 3 } },
          "Você chamou todo mundo. A casa voltou a ter barulho, e o barulho era a melhor resposta.", "gather"),
      ],
    },
  );


  /* ============================================================
     RESERVA — mais variedade por fase
     ============================================================ */
  POOL.push(
    ev("i_merenda", "infancia", 3, (c) =>
      "Na hora do intervalo, você percebeu que o lanche era pouco e que havia gente sem nada. O cheiro de " + c.world.smell + " não enganava ninguém.",
    [
      ch("Dividir sem que ninguém pedisse", "generosidade", { vinculos: 6, proposito: 3, traits: { A: 3 } },
        "Você partiu ao meio. Não sobrou muito, mas a mesa ficou mais leve."),
      ch("Guardar para depois", "prudencia", { saude: 2, equilibrio: 2, traits: { C: 1 } },
        "Você guardou. A fome da tarde ensinou que precaução também é uma forma de cuidado."),
      ch("Comer rápido e sair", "autonomia", { proposito: 2, vinculos: -2, traits: { N: 1 } },
        "Você comeu de pé e voltou para o pátio. Havia coisas mais interessantes do que a mesa."),
    ]),

    ev("a_prova", "adolescencia", 3, (c) =>
      "O grupo passou a testar limites. Na " + c.world.street + ", tudo virava prova: quem corria mais, quem calava melhor, quem chegava mais tarde em casa.",
    [
      ch("Entrar na prova", "risco", { vinculos: 4, saude: -2, equilibrio: -2, traits: { E: 2, N: 1 }, risk: 4 },
        "Você entrou. Foi aceito por um tempo, e aprendeu que aceitação tem prazo e preço."),
      ch("Ficar, mas sem provar nada", "autonomia", { proposito: 3, equilibrio: 2, traits: { O: 1, N: 2 } },
        "Você ficou no grupo sem se entregar. Havia um lugar seu ali, e ninguém sabia exatamente onde."),
      ch("Sair do grupo", "verdade", { vinculos: -4, proposito: 4, equilibrio: 3, traits: { C: 2 } },
        "Você se afastou. As tardes ficaram mais silenciosas e mais suas."),
    ]),

    ev("j_curriculo", "juventude", 3, (c) =>
      "Você entregou currículos na " + c.world.city + ", todos iguais, e ninguém chamou. Um conhecido ofereceu uma vaga que exigia dizer sim a tudo.",
    [
      ch("Aceitar e aprender por dentro", "ambicao", { recursos: 6, saude: -3, proposito: -2, traits: { C: 2 } },
        "Você aceitou. O trabalho ensinou mais do que o curso, e cobrou o preço em horas."),
      ch("Recusar e continuar a procurar", "integridade", { recursos: -3, proposito: 5, equilibrio: 2, traits: { O: 1, A: 1 } },
        "Você recusou. O dinheiro demorou mais, mas você não precisou engolir o que pensava."),
      ch("Pedir ajuda a quem sabia mais", "conexao", { vinculos: 5, proposito: 3, traits: { E: 2, A: 1 } },
        "Você pediu. Alguém abriu uma porta que você não teria aberto sozinho."),
    ]),

    ev("ad_promocao", "adulto", 3, (c) =>
      "A promoção veio com uma condição: ficar calado sobre um erro que não era seu. O salário subiria; a conta, também.",
    [
      ch("Aceitar o cargo e o silêncio", "ambicao", { recursos: 8, proposito: -5, equilibrio: -3, traits: { C: 2, A: -1 }, flags: { silencio: true } },
        "Você aceitou. Passou a ganhar melhor e a dormir pior."),
      ch("Recusar e explicar por quê", "integridade", { recursos: -4, proposito: 7, vinculos: 2, traits: { A: 2, O: 1 } },
        "Você disse não. Perdeu o cargo e ganhou uma frase que repetiria por anos: eu estava lá."),
      ch("Aceitar e procurar outra saída", "estrategia", { recursos: 4, proposito: 1, equilibrio: -1, traits: { O: 2 } },
        "Você aceitou por enquanto. Guardou o que sabia como quem guarda uma chave."),
    ]),

    ev("m_pais_idade", "meio", 3, (c) =>
      "Seus pais começaram a precisar de você. As consultas, as contas, o telefone que tocava fora de hora. O tempo trocou de lado sem avisar.",
    [
      ch("Assumir tudo", "dever", { vinculos: 8, saude: -4, recursos: -5, proposito: 3, traits: { A: 3, C: 1 } },
        "Você assumiu. Tornou-se o adulto da casa, e ninguém te perguntou se você queria."),
      ch("Dividir com os irmãos", "estrategia", { vinculos: 4, equilibrio: 3, traits: { E: 2 } },
        "Você chamou todos para a conversa. A carga ficou mais leve e as relações, mais honestas."),
      ch("Pagar alguém para cuidar", "pragmatismo", { recursos: -6, vinculos: 1, equilibrio: 2, traits: { C: 1 } },
        "Você contratou ajuda. Resolveu a logística e ficou com a culpa, que não se terceiriza."),
    ]),

    ev("m_emprego", "meio", 3, (c) =>
      "O trabalho já não te ensinava nada. Ainda pagava bem. Um antigo colega chamou para começar algo do zero, com metade do salário.",
    [
      ch("Ficar pelo seguro", "prudencia", { recursos: 3, proposito: -3, equilibrio: 1, traits: { C: 2 } },
        "Você ficou. A estabilidade comprou tranquilidade e um certo tédio."),
      ch("Arriscar no novo", "risco", { recursos: -5, proposito: 7, equilibrio: -1, traits: { O: 3, E: 1 }, risk: 3 },
        "Você arriscou. Os primeiros meses foram de aperto; os seguintes, de descoberta."),
      ch("Negociar ficar de outra forma", "estrategia", { recursos: 2, proposito: 4, equilibrio: 2, traits: { E: 2 } },
        "Você propôs outra função. Descobriu que quase tudo é negociável, desde que se peça."),
    ]),

    ev("mt_luto", "maturidade", 3, (c) =>
      "Um amigo de décadas morreu. Foi rápido, como costuma ser. No velório, você percebeu que aquela era a primeira vez que o grupo se reunia sem ele.",
    [
      ch("Falar no velório", "verdade", { vinculos: 6, proposito: 4, equilibrio: 2, traits: { A: 2, E: 1 } },
        "Você falou. Disse o que nunca tinha dito em voz alta, e o grupo ouviu."),
      ch("Ficar em silêncio ao lado da família", "conexao", { vinculos: 4, equilibrio: 3, traits: { A: 2 } },
        "Você ficou. Não havia o que dizer, e a sua presença disse."),
      ch("Sair cedo e caminhar", "autonomia", { equilibrio: -2, proposito: 3, saude: 1, traits: { N: 2 } },
        "Você saiu antes do fim. Caminhou até cansar, tentando arrumar o que não se arruma."),
    ]),

    ev("mt_recomeco", "maturidade", 3, (c) =>
      "A " + c.world.city + " mudou mais do que você. As ruas têm outros nomes, os vizinhos são novos, e você virou o mais antigo da rua sem perceber.",
    [
      ch("Aprender a cidade de novo", "curiosidade", { proposito: 4, vinculos: 4, equilibrio: 2, traits: { O: 3 } },
        "Você voltou a andar sem destino. Descobriu que curiosidade não tem idade."),
      ch("Ficar com o que conhece", "prudencia", { equilibrio: 3, vinculos: -2, traits: { C: 1, N: 1 } },
        "Você manteve os mesmos caminhos. Havia conforto em reconhecer as esquinas."),
      ch("Ensinar o que sabe a quem chegou", "generosidade", { vinculos: 7, proposito: 5, traits: { A: 3 } },
        "Você passou a contar a história da rua. Alguém precisava saber de onde vinha aquilo."),
    ]),

    ev("v_sozinho", "velhice", 3, (c) =>
      "A casa ficou grande. Os filhos ligam, os amigos rareiam, e o dia tem mais horas do que você consegue preencher.",
    [
      ch("Abrir a casa para visitas", "conexao", { vinculos: 7, equilibrio: 3, traits: { E: 2, A: 2 } },
        "Você começou a receber gente. A mesa voltou a ser o centro da casa."),
      ch("Aprender a estar só", "serenidade", { equilibrio: 5, proposito: 3, traits: { N: -2, O: 2 } },
        "Você aprendeu. O silêncio deixou de ser ausência e passou a ser companhia."),
      ch("Ocupar o dia com tarefas", "dever", { saude: 2, vinculos: -2, equilibrio: 2, traits: { C: 2 } },
        "Você encheu o dia de coisas pequenas. Nenhuma resolvia a falta, mas todas seguravam o tempo."),
    ]),

    ev("v_legado", "velhice", 3, (c) =>
      "Alguém pediu que você contasse a própria história em voz alta, para ser gravada. Você nunca tinha ouvido a sua vida na sua própria voz.",
    [
      ch("Contar tudo, sem limpar", "verdade", { proposito: 6, equilibrio: 4, vinculos: 3, traits: { O: 2, A: 1 } },
        "Você contou. As partes difíceis ficaram mais leves quando deixaram de ser segredo."),
      ch("Contar só o que ficou bom", "serenidade", { vinculos: 3, equilibrio: 3, traits: { A: 2, N: -1 } },
        "Você escolheu a versão que consola. Não era mentira: era uma edição."),
      ch("Recusar e deixar o silêncio", "autonomia", { proposito: 2, equilibrio: -1, traits: { N: 2 } },
        "Você recusou. Algumas vidas não precisam virar arquivo."),
    ]),
  );

  /* ============================================================
     MEMÓRIA — eventos que só existem por causa de uma escolha anterior
     ============================================================ */
  const when = (flag) => (s) => !!(s && s.flags && s.flags[flag]);

  POOL.push(
    ev("i_rua", "infancia", 5, (c) =>
      "Você já sabia voltar sozinho da esquina. Na escola, pediram que a turma desenhasse o bairro, e você desenhou ruas que ninguém ali conhecia.",
    [
      ch("Levar a turma para conhecer", "conexao", { vinculos: 5, proposito: 3, traits: { E: 2 } },
        "Você virou guia por um dia. Descobriu que o que sabia não valia nada guardado."),
      ch("Guardar o mapa só para você", "autonomia", { proposito: 4, equilibrio: 2, traits: { O: 1, N: 1 } },
        "O mapa ficou na gaveta. Algumas coisas você preferiu manter suas."),
      ch("Contar que aprendeu sozinho", "verdade", { proposito: 3, vinculos: 2, traits: { C: 1 } },
        "Você disse a verdade: ninguém te ensinou. A professora olhou como quem vê um problema e uma prova ao mesmo tempo."),
    ], { title: "A rua ainda ensina", condition: when("rua") }),

    ev("i_conta", "infancia", 5, () =>
      "Você fazia contas antes de saber o nome delas. No mercado, conferia o troco. Ninguém tinha pedido, mas você já sabia que faltar dinheiro faz barulho dentro de casa.",
    [
      ch("Continuar contando, calado", "autonomia", { proposito: 3, recursos: 2, equilibrio: -1, traits: { C: 2, N: 1 } },
        "Você aprendeu a somar o que havia e a não perguntar pelo que faltava."),
      ch("Contar ao irmão mais velho", "conexao", { vinculos: 4, recursos: 1, traits: { A: 1 } },
        "Vocês dividiram o medo e a conta. Ficou mais leve, mesmo sem sobrar dinheiro."),
      ch("Pedir para ajudar em casa", "conexao", { vinculos: 5, proposito: 2, traits: { C: 1, A: 1 } },
        "Ninguém te deu tarefa de adulto, mas você inventou uma. Ser útil virou o seu jeito de pertencer."),
    ], { title: "A conta que você aprendeu a fazer", condition: when("dinheiro_cedo") }),

    ev("a_historia", "adolescencia", 5, () =>
      "As histórias que você ouviu na infância voltaram, agora na sua voz. Num trabalho da escola, você contou uma delas e a sala ficou em silêncio até o fim.",
    [
      ch("Contar mais, sempre que puder", "conexao", { vinculos: 6, proposito: 4, traits: { E: 2, O: 1 } },
        "Você descobriu que contar é uma forma de segurar as pessoas pela atenção sem prendê-las."),
      ch("Escrever em vez de falar", "autonomia", { proposito: 5, equilibrio: 2, traits: { O: 2 } },
        "No papel a história ficou melhor. Você começou a preferir a versão que podia corrigir."),
      ch("Achar que era bobagem", "fuga", { proposito: -3, equilibrio: -1, traits: { N: 1 } },
        "Você deixou a história de lado. Ela esperou, paciente, até o dia em que você precisou dela."),
    ], { title: "A história que você contava", condition: when("historias") }),

    ev("a_piada", "adolescencia", 5, () =>
      "Você riu junto para não ser o alvo, e a risada ficou morando em você. Agora alguém repete a mesma piada sobre outra pessoa, e o corpo lembra antes da cabeça.",
    [
      ch("Dizer que não tem graça", "verdade", { proposito: 5, vinculos: 2, equilibrio: 3, traits: { A: 2, E: 1 } },
        "Você falou. Não virou herói de nada, mas a piada morreu ali, e isso bastou."),
      ch("Ficar calado como antes", "fuga", { equilibrio: -3, vinculos: -1, traits: { N: 2 } },
        "O silêncio voltou ao mesmo lugar. Você reconheceu o gosto."),
      ch("Falar com a pessoa depois", "conexao", { vinculos: 6, equilibrio: 4, proposito: 3, traits: { A: 2 } },
        "Você esperou o barulho passar e falou a sós. Foi mais lento e funcionou melhor."),
    ], { title: "A piada que ficou", condition: when("vergonha") }),

    ev("j_sonho", "juventude", 5, () =>
      "O sonho que você disse em voz alta naquela aula continuava de pé, e agora cobrava: ou virava plano, ou virava arrependimento.",
    [
      ch("Dar um passo concreto esta semana", "risco", { proposito: 7, recursos: -2, traits: { C: 2, E: 1 }, risk: 3 },
        "Você fez a primeira ligação. O sonho perdeu o brilho e ganhou peso, que é como as coisas reais começam."),
      ch("Guardar para quando der", "fuga", { proposito: -4, equilibrio: -1, traits: { N: 1 } },
        "Você arquivou o sonho com cuidado, como quem guarda uma roupa para uma estação que não vem."),
      ch("Contar a alguém para não desistir sozinho", "conexao", { vinculos: 4, proposito: 4, traits: { A: 1 } },
        "Dizer em voz alta para outra pessoa mudou a natureza da promessa."),
    ], { title: "O sonho cobrando a conta", condition: when("sonho") }),

    ev("j_fora", "juventude", 5, () =>
      "Você nunca foi do grupo, e isso te deu um lugar estranho: o de quem observa. Numa festa, percebeu que todos falavam igual e ninguém dizia nada.",
    [
      ch("Dizer o que ninguém dizia", "verdade", { proposito: 5, vinculos: -2, equilibrio: 3, traits: { E: 1, O: 1 } },
        "A conversa esfriou por um minuto e voltou melhor. Alguém te procurou depois para agradecer."),
      ch("Ficar em silêncio e ir embora cedo", "autonomia", { equilibrio: 3, proposito: 2, traits: { N: 1 } },
        "Você voltou para casa caminhando. A rua vazia era mais honesta que a sala cheia."),
      ch("Tentar entrar de vez no grupo", "conexao", { vinculos: 5, proposito: -2, traits: { E: 2 } },
        "Você aprendeu as regras e entrou. Ficou mais fácil e um pouco menos seu."),
    ], { title: "Quem ficou fora aprende a ver", condition: when("fora_do_grupo") }),

    ev("j_lealdade", "juventude", 4, () =>
      "O amigo que você protegeu na infância apareceu de novo, agora precisando de outra coisa: dinheiro, ou só de alguém que não perguntasse.",
    [
      ch("Ajudar sem perguntar", "conexao", { vinculos: 7, recursos: -3, traits: { A: 2 } },
        "Você deu o que podia e não pediu explicação. A amizade ficou mais velha e mais firme."),
      ch("Perguntar tudo antes", "verdade", { vinculos: 3, proposito: 2, traits: { C: 1 } },
        "Você quis saber a história inteira. Ele contou metade e aceitou a outra metade do que você tinha."),
      ch("Dizer que não podia", "autonomia", { vinculos: -4, equilibrio: 1, traits: { N: 1 } },
        "Você disse não e sustentou. Doeu menos do que você imaginava e durou mais."),
    ], { title: "O amigo que você protegeu", condition: when("lealdade") }),

    ev("ad_corpo_lembra", "adulto", 5, () =>
      "Aquele carro na adolescência ficou no corpo. Uma dor nas costas em dia de chuva, um susto que volta quando alguém acelera na avenida.",
    [
      ch("Contar a verdade a alguém", "verdade", { vinculos: 5, equilibrio: 4, saude: -1, traits: { N: -1, A: 1 } },
        "Você contou. O corpo não sarou, mas parou de carregar sozinho."),
      ch("Ignorar e seguir", "fuga", { saude: -3, equilibrio: -2, traits: { N: 1 } },
        "Você seguiu. O corpo anotou tudo, como sempre faz."),
      ch("Procurar um médico", "autonomia", { saude: 4, recursos: -2, equilibrio: 2, traits: { C: 1 } },
        "Havia um nome para a dor, e um nome é metade do caminho."),
    ], { title: "O corpo que lembra", condition: when("risco_jovem") }),

    ev("ad_segredo", "adulto", 5, () =>
      "O que aconteceu ficou escondido, mas não ficou parado. Você começou a medir as palavras em casa, e a casa ficou menor.",
    [
      ch("Contar e aceitar o que vier", "verdade", { vinculos: -4, equilibrio: 6, proposito: 3, traits: { A: 1, N: -2 } },
        "Você contou. Perdeu coisas e ganhou o direito de dormir sem ensaiar frases."),
      ch("Continuar escondendo", "fuga", { equilibrio: -5, vinculos: -2, traits: { N: 2 } },
        "O segredo virou rotina. Você ficou muito bom em parecer tranquilo."),
      ch("Terminar sem explicar", "autonomia", { vinculos: -6, equilibrio: 2, traits: { N: 1 } },
        "Você saiu pela porta sem dar o motivo. A outra pessoa ficou com a dúvida, e você com o silêncio."),
    ], { title: "O segredo que mora em casa", condition: when("traiu") }),

    ev("ad_cidade_natal", "adulto", 4, (c) =>
      "Você voltou a " + c.world.city + " por uns dias. A esquina estava menor, o mercado tinha outro dono, e alguém te reconheceu pelo jeito de andar.",
    [
      ch("Ficar mais tempo", "conexao", { vinculos: 5, equilibrio: 3, recursos: -1 },
        "Você ficou. Descobriu que voltar não é o mesmo que nunca ter saído."),
      ch("Ir embora no dia seguinte", "autonomia", { equilibrio: 2, vinculos: -2, proposito: 1 },
        "Você partiu cedo. A cidade não te devia nada, e você já sabia."),
      ch("Procurar quem ficou", "conexao", { vinculos: 6, proposito: 2, traits: { A: 2 } },
        "Você bateu na porta de quem ficou. Havia café, havia silêncio, havia tudo."),
    ], { title: "A cidade onde você nasceu", condition: when("saiu_de_casa") }),

    ev("ad_metodo", "adulto", 4, () =>
      "O método que você aprendeu aos dezesseis anos ainda funcionava: dividir o impossível em dias. Numa crise no trabalho, foi isso que te segurou.",
    [
      ch("Ensinar o método a alguém", "conexao", { proposito: 5, vinculos: 3, traits: { A: 1, C: 1 } },
        "Você mostrou a alguém como se faz. O que era seu virou de duas pessoas."),
      ch("Usar em silêncio", "autonomia", { proposito: 4, recursos: 2, traits: { C: 1 } },
        "Você resolveu sozinho, como sempre. Deu certo e não fez barulho."),
      ch("Perceber que virou rígido demais", "verdade", { equilibrio: 3, proposito: 2, traits: { O: 1, N: -1 } },
        "Você viu que o método tinha virado carapaça. Afrouxou um parafuso e respirou."),
    ], { title: "O método que ficou", condition: when("disciplina") }),

    ev("m_casa_dividida", "meio", 4, () =>
      "A separação passou, mas a casa ficou partida em horários: o que é seu, o que é dele, o que é dos dois. Você aprendeu a viver em turnos.",
    [
      ch("Fazer as pazes com o que sobrou", "verdade", { equilibrio: 5, vinculos: 2, traits: { A: 2 } },
        "Você parou de contar o que perdeu e começou a arrumar o que ficou."),
      ch("Manter distância para não doer", "fuga", { equilibrio: -2, vinculos: -2, traits: { N: 1 } },
        "A distância funcionou como anestesia: tirou a dor e um pouco do resto."),
      ch("Reconstruir um lugar só seu", "autonomia", { proposito: 4, equilibrio: 3, recursos: -2, traits: { O: 1 } },
        "Você escolheu uma casa nova, com pouca coisa. Coube tudo, inclusive você."),
    ], { title: "A casa dividida", condition: when("separou") }),

    ev("m_licao_cuidar", "meio", 5, () =>
      "Cuidar de quem te criou ensinou coisas que ninguém ensina: dar banho, ouvir a mesma história, aceitar que o corpo de quem você ama fica pequeno.",
    [
      ch("Falar sobre isso com alguém", "conexao", { vinculos: 5, equilibrio: 4, traits: { A: 2 } },
        "Você contou a alguém. Não houve solução, houve companhia, e bastou por um tempo."),
      ch("Guardar para si", "fuga", { equilibrio: -3, saude: -2, traits: { N: 2 } },
        "Você guardou. O cansaço ficou sem nome e ficou mais tempo."),
      ch("Escrever o que aprendeu", "autonomia", { proposito: 5, equilibrio: 3, traits: { O: 1 } },
        "Você escreveu. O que doía virou uma coisa que você sabia dizer."),
    ], { title: "O que você aprendeu cuidando", condition: when("cuidou_pais") }),

    ev("mt_causa", "maturidade", 5, () =>
      "A causa que você abraçou na juventude continuou sem você nos anos de trabalho. Alguém te procurou: precisavam de quem lembrasse por que aquilo começou.",
    [
      ch("Voltar a participar", "conexao", { proposito: 7, vinculos: 3, recursos: -1, traits: { E: 1, A: 1 } },
        "Você voltou. O corpo reclamou e a cabeça agradeceu."),
      ch("Ajudar só com dinheiro", "autonomia", { proposito: 3, recursos: -3, traits: { C: 1 } },
        "Você ajudou de longe. Foi útil e não exigiu que você voltasse a ser quem era."),
      ch("Dizer que já não é o mesmo", "verdade", { proposito: 2, equilibrio: 2, traits: { N: -1 } },
        "Você foi honesto: a pessoa daquela época não existia mais. A causa sobreviveu sem você."),
    ], { title: "A causa que sobreviveu", condition: when("causa") }),

    ev("mt_reparar", "maturidade", 5, () =>
      "Passaram-se décadas, e o que você escondeu continuou ocupando um quarto da casa. Havia uma conversa que nunca aconteceu, e já não havia pressa — só peso.",
    [
      ch("Ter a conversa, tarde", "verdade", { equilibrio: 8, vinculos: 3, traits: { A: 2, N: -2 } },
        "Você falou depois de trinta anos. Não houve perdão inteiro, houve alívio suficiente."),
      ch("Escrever uma carta e não enviar", "autonomia", { equilibrio: 4, proposito: 2, traits: { O: 1 } },
        "Você escreveu tudo. Guardar a carta já era uma forma de dizer."),
      ch("Levar o segredo até o fim", "fuga", { equilibrio: -4, traits: { N: 1 } },
        "Você levou. O quarto ficou fechado a vida inteira, e ninguém perguntou o que havia lá."),
    ], { title: "A conversa que faltou", condition: when("traiu") }),

    ev("v_carta", "velhice", 5, () =>
      "Você começou a escrever as histórias que ouviu na infância, para que não morressem com você. A letra saiu tremida e a primeira frase ficou boa.",
    [
      ch("Terminar e entregar a alguém", "conexao", { vinculos: 6, proposito: 6, traits: { A: 2 } },
        "Você entregou o caderno. Alguém leu em voz alta, e a história voltou a existir fora de você."),
      ch("Guardar na gaveta", "autonomia", { proposito: 3, equilibrio: 1, traits: { N: 1 } },
        "Você guardou. Algumas coisas você escreveu só para provar que eram suas."),
      ch("Queimar o que escreveu", "fuga", { proposito: -4, equilibrio: -2 },
        "Você queimou. O fogo foi rápido e o silêncio que veio depois foi longo."),
    ], { title: "A carta que você escreveu", condition: when("historias") }),

    ev("v_esquina", "velhice", 5, () =>
      "Você voltou à esquina onde tudo começou, na primeira infância. Não havia mais o muro, nem a árvore, mas o caminho era o mesmo, e as pernas lembraram.",
    [
      ch("Sentar e ficar um tempo", "autonomia", { equilibrio: 6, proposito: 3, traits: { O: 1 } },
        "Você sentou no meio-fio. O tempo passou devagar, do jeito que só a infância e a velhice sabem."),
      ch("Chamar alguém para ver junto", "conexao", { vinculos: 5, equilibrio: 3 },
        "Você levou alguém. Contar a história em voz alta fez a esquina voltar a existir."),
      ch("Ir embora antes de estragar a memória", "fuga", { equilibrio: -1, proposito: 1 },
        "Você foi embora antes que a memória perdesse. Levou a esquina como ela era."),
    ], { title: "A esquina de novo", condition: when("rua") }),
  );

  function stageLabel(key) { return (STAGES[key] && STAGES[key].label) || key; }

  function pickEvents(stage, state, rng, count, used, opts) {
    const cls = state.player ? state.player.classKey : "media";
    const ignoreCond = !!(opts && opts.ignoreConditions);
    const allowed = (e) => ignoreCond || !e.condition || e.condition(state);
    let candidates = POOL.filter((e) =>
      e.stage === stage && !used.has(e.id) &&
      (!e.classes || e.classes.indexOf(cls) !== -1) && allowed(e)
    );
    if (candidates.length < count) {
      const extra = POOL.filter((e) => e.stage === stage && !used.has(e.id) && allowed(e));
      for (const e of extra) if (candidates.indexOf(e) === -1) candidates.push(e);
    }
    const out = [];
    while (candidates.length && out.length < count) {
      const e = rng.weighted(candidates, (x) => x.weight || 1);
      out.push(e);
      candidates = candidates.filter((x) => x !== e);
      used.add(e.id);
    }
    return out;
  }

  // Escolhe a frase menos usada desta vida, para o mesmo tom não repetir
  // a mesma imagem três vezes antes de esgotar as variantes.
  function pickLeastUsed(pool, counts, prefix, rng) {
    if (!pool || !pool.length) return null;
    const key = (t) => prefix + t;
    const min = pool.reduce((m, t) => Math.min(m, counts[key(t)] || 0), Infinity);
    const fresh = pool.filter((t) => (counts[key(t)] || 0) === min);
    const chosen = rng.pick(fresh);
    counts[key(chosen)] = (counts[key(chosen)] || 0) + 1;
    return chosen;
  }

  function resolveOutcome(choice, ctx, rng) {
    const info = ALV.PSYCH.toneInfo(choice.tone);
    const state = ctx && ctx.state;
    const counts = state ? (state.lineCounts || (state.lineCounts = {})) : null;
    let outcome = choice.outcome;
    if (typeof outcome === "function") outcome = outcome(ctx);
    let insight;
    if (counts) {
      if (!outcome) outcome = pickLeastUsed(info.outcomes, counts, "o|", rng);
      insight = pickLeastUsed(info.insights, counts, "i|", rng);
      // Cada tom tem 4 leituras: depois de esgotadas, o painel desaparece
      // em vez de repetir a mesma frase na mesma vida.
      if (insight && counts["i|" + insight] > 1) insight = null;
    } else {
      if (!outcome) outcome = rng.pick(info.outcomes);
      insight = rng.pick(info.insights);
    }
    return { outcome, insight, tone: info };
  }

  function getMilestone(id) {
    for (const m of MILESTONES) if (m.id === id) return m;
    return null;
  }

  /* Título curto de cada evento: sem ele, todos os beats apareciam como
     "Um ano qualquer" e a vida perdia o fio. */
  const TITLES = {
    p_quintal: "O quintal e a esquina",
    p_doenca: "A febre que durou dias",
    p_briga: "A briga atrás da parede",
    p_mudanca: "Caixas e um endereço novo",
    p_dinheiro: "O dinheiro que faltou",
    p_ausencia: "O silêncio da casa grande",
    p_historia: "A história antes de você",
    i_escola: "O que queria ser",
    i_amigo: "A mentira do amigo",
    i_bullying: "A piada que virou todo dia",
    i_talento: "A coisa que era só sua",
    i_dinheiro: "O bilhete do passeio",
    i_professora: "A professora que acreditou",
    i_fe: "A fé da família",
    i_mudanca_escola: "O meio do ano",
    a_corpo: "O espelho estranho",
    a_grupo: "As regras do grupo",
    a_amor: "O primeiro olhar",
    a_estudo: "Nota, futuro, sexta-feira",
    a_risco: "A carona que ninguém devia aceitar",
    a_familia: "Negociação em casa",
    a_trabalho: "O primeiro trabalho",
    a_sonho: "O que te fazia perder a hora",
    a_online: "A vida na tela",
    j_cidade: "A cidade ficou pequena",
    j_amor: "Contas e planos",
    j_dinheiro: "O primeiro salário",
    j_familia: "Alguém precisava de você",
    j_saude_mental: "A tristeza sem nome",
    j_oportunidade: "O prazo para responder",
    j_causa: "A causa que chamou",
    ad_carreira: "A outra carreira",
    ad_casa: "Onde morar",
    ad_amizade: "Os amigos se espalharam",
    ad_burnout: "Cansado antes de acordar",
    ad_tentacao: "A facilidade no caminho",
    ad_familia: "O empréstimo da família",
    ad_dinheiro: "A promessa do investimento",
    m_carreira: "Subir ou mudar",
    m_corpo: "O aviso do corpo",
    m_casamento: "O amor em rotina",
    m_sentido: "A vida que você construiu",
    m_dinheiro: "O imprevisto",
    mt_saude: "O corpo negocia",
    mt_netos: "O rosto da criança",
    mt_mentoria: "Alguém pediu conselho",
    mt_perda: "A casa com silêncio novo",
    mt_reconciliacao: "A conversa pedida",
    v_corpo: "O corpo mais lento",
    v_solidao: "A casa grande demais",
    v_memoria: "Os nomes que escapam",
    v_gratidao: "A lista do que foi bom",
  };
  POOL.forEach((e) => { if (!e.title && TITLES[e.id]) e.title = TITLES[e.id]; });

  ALV.EVENTS = { STAGES, POOL, MILESTONES, pickEvents, resolveOutcome, getMilestone, stageLabel };
})();




