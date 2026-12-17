import type { PdfSection } from "./pdf";

export const SORTEIO_TERMOS = {
  title: "Termos e condições do sorteio SOLVRA",
  subtitle: "Roleta SOLVRA — participação gratuita, uma volta por dia",
  sections: [
    {
      heading: "1. Organização",
      body:
        "O sorteio é organizado pela SOLVRA — Comércio e Prestação de Serviços, Lda, NIF 5002645998, com sede em Luanda, Angola. A participação é gratuita e não exige compra, depósito, cartão bancário ou registo prévio.",
    },
    {
      heading: "2. Quem pode participar",
      body:
        "Pode participar qualquer pessoa singular com idade igual ou superior a 18 anos e capacidade legal para contratar. Colaboradores da SOLVRA e das marcas parceiras, bem como os seus familiares diretos, não são elegíveis para prémios em saldo.",
    },
    {
      heading: "3. Como participar",
      body:
        "A participação consiste em girar a roleta disponível na página do sorteio. Cada dispositivo pode efetuar uma volta por período de 24 horas. O resultado é determinado por sorteio eletrónico no servidor da SOLVRA, com registo do prémio atribuído e emissão de um código de comprovativo único.",
    },
    {
      heading: "4. Prémios",
      body:
        "Os prémios em jogo estão descritos na página do sorteio, incluindo parceria, acessos, saldos, equipamento, serviços e experiências. A lista pode ser atualizada ao longo da campanha, mantendo-se sempre publicada a versão em vigor. A atribuição de cada prémio está sujeita a confirmação e disponibilidade.",
    },
    {
      heading: "5. Comprovativo e validade",
      body:
        "Cada volta concluída gera um código no formato SLV-XXXXXX. O código é pessoal e intransmissível, válido por 30 dias a contar da emissão, e deve ser apresentado no pedido de entrega do prémio. Sem o código não é possível validar a participação.",
    },
    {
      heading: "6. Entrega dos prémios",
      body:
        "Prémios em saldo são creditados após validação do comprovativo, no prazo de até 30 dias. Prémios físicos, serviços e experiências são combinados com a equipa SOLVRA, que define local, data e forma de entrega. Prémios não reclamados no prazo de validade revertem para a organização.",
    },
    {
      heading: "7. Dados pessoais",
      body:
        "Os dados recolhidos no pedido de entrega são utilizados apenas para validar a participação e entregar o prémio, nos termos da legislação angolana aplicável sobre proteção de dados pessoais. O titular pode solicitar acesso, correção ou eliminação através dos contactos do site.",
    },
    {
      heading: "8. Fraude e cancelamento",
      body:
        "A SOLVRA pode anular participações obtidas por automatização, manipulação do pedido, uso de identidades falsas ou qualquer meio que contrarie estes termos, bem como suspender ou encerrar a campanha por motivo justificado, com comunicação prévia na página do sorteio.",
    },
    {
      heading: "9. Alterações e contactos",
      body:
        "A SOLVRA pode alterar estes termos durante a campanha, passando a valer a versão publicada nesta página. Dúvidas e pedidos devem ser enviados pelo formulário de contactos do site, indicando o código do comprovativo.",
    },
    {
      heading: "10. Lei aplicável",
      body:
        "Estes termos regem-se pela lei angolana. Para qualquer litígio é competente o tribunal da comarca de Luanda, sem prejuízo de norma imperativa em sentido diverso.",
    },
  ] satisfies PdfSection[],
};
