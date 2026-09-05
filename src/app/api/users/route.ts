import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import bcrypt from "bcryptjs";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const AVATAR_COLORS = ["#0C63CE", "#0A2540", "#7C3AED", "#0891B2", "#EA580C", "#BE185D", "#0F766E"];

// Garante que o usuário logado é ADMIN (checado pelo e-mail da sessão, não pelo JWT)
async function requireAdmin() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) return { error: "Não autorizado", status: 401 as const };
  const me = await prisma.user.findUnique({
    where: { email: session.user.email },
    select: { id: true, role: true },
  });
  if (!me) return { error: "Não autorizado", status: 401 as const };
  if (me.role !== "ADMIN") return { error: "Acesso restrito ao gestor", status: 403 as const };
  return { me };
}

// GET /api/users — lista os colaboradores (somente ADMIN)
export async function GET() {
  const auth = await requireAdmin();
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const users = await prisma.user.findMany({
    orderBy: [{ role: "asc" }, { createdAt: "asc" }],
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      avatarColor: true,
      active: true,
      createdAt: true,
      _count: { select: { conversations: true } },
    },
  });

  return NextResponse.json(users);
}

// POST /api/users — cadastra um novo colaborador (somente ADMIN)
export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const body = await req.json();
  const name = (body.name || "").trim();
  const email = (body.email || "").trim().toLowerCase();
  const password = body.password || "";
  const role = body.role === "ADMIN" ? "ADMIN" : "AGENT";

  if (!name) return NextResponse.json({ error: "Informe o nome." }, { status: 400 });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return NextResponse.json({ error: "E-mail inválido." }, { status: 400 });
  if (password.length < 6)
    return NextResponse.json({ error: "A senha deve ter ao menos 6 caracteres." }, { status: 400 });

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing)
    return NextResponse.json({ error: "Já existe um usuário com este e-mail." }, { status: 409 });

  const passwordHash = await bcrypt.hash(password, 10);
  const avatarColor =
    typeof body.avatarColor === "string" && body.avatarColor
      ? body.avatarColor
      : AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];

  const user = await prisma.user.create({
    data: { name, email, passwordHash, role, avatarColor },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      avatarColor: true,
      active: true,
      createdAt: true,
    },
  });

  return NextResponse.json(user, { status: 201 });
}
