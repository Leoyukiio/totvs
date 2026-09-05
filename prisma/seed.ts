import { PrismaClient, Direction } from "@prisma/client";
import bcrypt from "bcryptjs";
import { analyzeSentiment, aggregateSentiment } from "../src/lib/sentiment";

const prisma = new PrismaClient();

// paleta de cores para avatares
const AGENT_COLORS = ["#E6357A", "#1B2A4A", "#7C3AED", "#0891B2", "#EA580C"];
const CONTACT_COLORS = ["#1B2A4A", "#334155", "#0F766E", "#9333EA", "#B45309", "#BE185D"];

async function main() {
  console.log("🌱 Limpando base...");
  await prisma.message.deleteMany();
  await prisma.conversation.deleteMany();
  await prisma.contact.deleteMany();
  await prisma.user.deleteMany();

  console.log("👥 Criando colaboradores...");
  const password = await bcrypt.hash("totvs123", 10);

  const admin = await prisma.user.create({
    data: {
      name: "Ana Oliveira",
      email: "admin@totvs.com",
      passwordHash: password,
      role: "ADMIN",
      avatarColor: AGENT_COLORS[0],
    },
  });

  const carlos = await prisma.user.create({
    data: {
      name: "Carlos Mendes",
      email: "carlos@totvs.com",
      passwordHash: password,
      role: "AGENT",
      avatarColor: AGENT_COLORS[1],
    },
  });

  const juliana = await prisma.user.create({
    data: {
      name: "Juliana Souza",
      email: "juliana@totvs.com",
      passwordHash: password,
      role: "AGENT",
      avatarColor: AGENT_COLORS[2],
    },
  });

  const agents = [admin, carlos, juliana];

  console.log("📇 Criando contatos e conversas...");

  type Msg = { direction: Direction; body: string; hoursAgo: number };

  const scenarios: {
    contact: { name: string; phone: string; company: string; email?: string; tags: string[] };
    assignee: typeof admin | null;
    status: "OPEN" | "PENDING" | "RESOLVED" | "CLOSED";
    priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
    subject: string;
    resolutionNote?: string;
    messages: Msg[];
  }[] = [
    {
      contact: {
        name: "Roberto Almeida",
        phone: "+5511987654321",
        company: "Almeida Distribuidora",
        email: "roberto@almeidadist.com.br",
        tags: ["Lead quente", "ERP"],
      },
      assignee: carlos,
      status: "OPEN",
      priority: "HIGH",
      subject: "Interesse no TOTVS ERP",
      messages: [
        { direction: "INBOUND", body: "Bom dia! Vi a solução de ERP de vocês e fiquei muito interessado.", hoursAgo: 5 },
        { direction: "OUTBOUND", body: "Bom dia, Roberto! Que ótimo. Posso te apresentar uma demonstração?", hoursAgo: 4.8 },
        { direction: "INBOUND", body: "Perfeito, adorei a ideia! Quero muito conhecer melhor. Vamos fechar isso rápido.", hoursAgo: 4.5 },
        { direction: "OUTBOUND", body: "Excelente! Vou agendar para amanhã às 10h. Pode ser?", hoursAgo: 4.3 },
        { direction: "INBOUND", body: "Show, agendado! Obrigado pela agilidade.", hoursAgo: 4.1 },
      ],
    },
    {
      contact: {
        name: "Fernanda Lima",
        phone: "+5521991234567",
        company: "Lima & Cia Contabilidade",
        email: "fernanda@limacia.com.br",
        tags: ["Suporte", "Financeiro"],
      },
      assignee: juliana,
      status: "OPEN",
      priority: "URGENT",
      subject: "Reclamação sobre demora",
      messages: [
        { direction: "INBOUND", body: "Estou esperando retorno há 3 dias, isso é um absurdo!", hoursAgo: 2 },
        { direction: "INBOUND", body: "O sistema não funciona direito e ninguém me responde. Péssimo atendimento.", hoursAgo: 1.9 },
        { direction: "OUTBOUND", body: "Fernanda, sinto muito pelo transtorno. Vou priorizar seu caso agora mesmo.", hoursAgo: 1.5 },
        { direction: "INBOUND", body: "Espero que resolvam mesmo, estou muito frustrada e pensando em cancelar.", hoursAgo: 1.2 },
      ],
    },
    {
      contact: {
        name: "Marcelo Tavares",
        phone: "+5531988887777",
        company: "Tavares Logística",
        tags: ["Lead", "Fiscal"],
      },
      assignee: carlos,
      status: "PENDING",
      priority: "MEDIUM",
      subject: "Dúvida sobre módulo fiscal",
      messages: [
        { direction: "INBOUND", body: "Olá, gostaria de saber se o sistema atende a legislação fiscal do meu estado.", hoursAgo: 26 },
        { direction: "OUTBOUND", body: "Olá, Marcelo! Sim, atendemos todas as UFs. Qual seu segmento?", hoursAgo: 25 },
        { direction: "INBOUND", body: "Transporte. Vou verificar internamente e te retorno.", hoursAgo: 24 },
      ],
    },
    {
      contact: {
        name: "Patrícia Gomes",
        phone: "+5541997776655",
        company: "Gomes Varejo",
        email: "patricia@gomesvarejo.com",
        tags: ["Cliente", "PDV"],
      },
      assignee: juliana,
      status: "RESOLVED",
      priority: "LOW",
      subject: "Treinamento do PDV concluído",
      resolutionNote: "Cliente treinada no uso do PDV. Dúvidas sanadas e satisfação alta. Sem pendências.",
      messages: [
        { direction: "INBOUND", body: "Oi! Consegui usar o PDV, ficou ótimo. Muito obrigada pela ajuda!", hoursAgo: 50 },
        { direction: "OUTBOUND", body: "Que maravilha, Patrícia! Fico muito feliz. Precisando, é só chamar.", hoursAgo: 49 },
        { direction: "INBOUND", body: "Perfeito, recomendo demais o suporte de vocês. Excelente!", hoursAgo: 48 },
      ],
    },
    {
      contact: {
        name: "Eduardo Ramos",
        phone: "+5551995554433",
        company: "Ramos Indústria",
        tags: ["Lead quente", "Manufatura"],
      },
      assignee: admin,
      status: "OPEN",
      priority: "HIGH",
      subject: "Proposta comercial",
      messages: [
        { direction: "INBOUND", body: "Recebi a proposta. Achei um pouco caro, mas o produto é bom.", hoursAgo: 8 },
        { direction: "OUTBOUND", body: "Eduardo, obrigado pelo retorno! Consigo condições especiais para você.", hoursAgo: 7.5 },
        { direction: "INBOUND", body: "Legal, fiquei interessado. Me manda os detalhes do desconto.", hoursAgo: 7 },
      ],
    },
    {
      contact: {
        name: "Beatriz Nunes",
        phone: "+5511976543210",
        company: "Nunes Serviços",
        tags: ["Lead"],
      },
      assignee: carlos,
      status: "OPEN",
      priority: "MEDIUM",
      subject: "Primeiro contato",
      messages: [
        { direction: "INBOUND", body: "Boa tarde, gostaria de mais informações sobre os planos.", hoursAgo: 3 },
        { direction: "OUTBOUND", body: "Boa tarde, Beatriz! Claro, temos planos a partir de pequenas empresas. Quantos usuários?", hoursAgo: 2.8 },
      ],
    },
    {
      contact: {
        name: "Sérgio Barbosa",
        phone: "+5511965432109",
        company: "Barbosa Alimentos",
        email: "sergio@barbosaalimentos.com.br",
        tags: ["Cliente", "Upsell"],
      },
      assignee: juliana,
      status: "PENDING",
      priority: "MEDIUM",
      subject: "Upgrade de plano",
      messages: [
        { direction: "INBOUND", body: "Estou pensando em expandir o uso do sistema para outra filial.", hoursAgo: 30 },
        { direction: "OUTBOUND", body: "Ótima notícia, Sérgio! Posso preparar uma simulação para as duas filiais.", hoursAgo: 29 },
        { direction: "INBOUND", body: "Bom, me envie por favor. Quero avaliar com calma.", hoursAgo: 28 },
      ],
    },
    {
      contact: {
        name: "Camila Ferreira",
        phone: "+5511954321098",
        company: "Ferreira Moda",
        tags: ["Reclamação", "Suporte"],
      },
      assignee: admin,
      status: "OPEN",
      priority: "URGENT",
      subject: "Erro no faturamento",
      messages: [
        { direction: "INBOUND", body: "Deu erro na emissão de nota e estou com problema urgente aqui!", hoursAgo: 0.5 },
        { direction: "INBOUND", body: "Isso está me atrapalhando muito, preciso resolver agora.", hoursAgo: 0.4 },
      ],
    },
    // --- Chamados NOVOS (sem responsável, aguardando na fila) ---
    {
      contact: {
        name: "Gustavo Pereira",
        phone: "+5511933221100",
        company: "Pereira Atacado",
        tags: ["Lead"],
      },
      assignee: null,
      status: "OPEN",
      priority: "MEDIUM",
      subject: "Novo contato",
      messages: [
        { direction: "INBOUND", body: "Olá, gostaria de falar com um consultor sobre o sistema.", hoursAgo: 0.2 },
      ],
    },
    {
      contact: {
        name: "Renata Alves",
        phone: "+5511922110099",
        company: "Alves Farma",
        tags: ["Lead quente"],
      },
      assignee: null,
      status: "OPEN",
      priority: "HIGH",
      subject: "Novo contato",
      messages: [
        { direction: "INBOUND", body: "Bom dia! Recebi indicação de vocês, quero muito conhecer a solução!", hoursAgo: 0.1 },
      ],
    },
  ];

  for (let i = 0; i < scenarios.length; i++) {
    const s = scenarios[i];
    const contact = await prisma.contact.create({
      data: {
        name: s.contact.name,
        phone: s.contact.phone,
        company: s.contact.company,
        email: s.contact.email,
        tags: s.contact.tags,
        avatarColor: CONTACT_COLORS[i % CONTACT_COLORS.length],
      },
    });

    const now = Date.now();
    const analyzed = s.messages.map((m) => {
      const a = analyzeSentiment(m.body);
      return { ...m, sentiment: a.sentiment, score: a.score };
    });

    const agg = aggregateSentiment(
      analyzed.map((m) => ({ score: m.score, direction: m.direction }))
    );

    const lastMessageAt = new Date(now - analyzed[analyzed.length - 1].hoursAgo * 3600 * 1000);
    const isClosed = s.status === "RESOLVED" || s.status === "CLOSED";

    const conversation = await prisma.conversation.create({
      data: {
        contactId: contact.id,
        assigneeId: s.assignee?.id ?? null,
        status: s.status,
        priority: s.priority,
        subject: s.subject,
        resolutionNote: isClosed ? s.resolutionNote ?? null : null,
        closedAt: isClosed ? lastMessageAt : null,
        sentiment: agg.sentiment,
        sentimentScore: agg.score,
        lastMessageAt,
        createdAt: new Date(now - analyzed[0].hoursAgo * 3600 * 1000),
      },
    });

    for (const m of analyzed) {
      const createdAt = new Date(now - m.hoursAgo * 3600 * 1000);
      await prisma.message.create({
        data: {
          conversationId: conversation.id,
          authorId: m.direction === "OUTBOUND" ? s.assignee?.id ?? null : null,
          direction: m.direction,
          body: m.body,
          sentiment: m.sentiment,
          sentimentScore: m.score,
          createdAt,
          readAt: m.direction === "INBOUND" && s.status !== "OPEN" ? createdAt : null,
        },
      });
    }
  }

  const contactCount = await prisma.contact.count();
  const convCount = await prisma.conversation.count();
  const msgCount = await prisma.message.count();

  console.log("✅ Seed concluído!");
  console.log(`   Colaboradores: ${agents.length}`);
  console.log(`   Contatos: ${contactCount}`);
  console.log(`   Conversas: ${convCount}`);
  console.log(`   Mensagens: ${msgCount}`);
  console.log("");
  console.log("🔑 Logins (senha: totvs123):");
  console.log("   admin@totvs.com   (gestor)");
  console.log("   carlos@totvs.com  (atendente)");
  console.log("   juliana@totvs.com (atendente)");
}

main()
  .catch((e) => {
    console.error("❌ Erro no seed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
