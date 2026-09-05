import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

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

// PATCH /api/users/:id — ativa/desativa ou muda o perfil (somente ADMIN)
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireAdmin();
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const body = await req.json();
  const data: Record<string, unknown> = {};
  if (typeof body.active === "boolean") {
    // o gestor não pode desativar a própria conta
    if (params.id === auth.me.id && body.active === false) {
      return NextResponse.json(
        { error: "Você não pode desativar a própria conta." },
        { status: 400 }
      );
    }
    data.active = body.active;
  }
  if (body.role === "ADMIN" || body.role === "AGENT") data.role = body.role;

  const user = await prisma.user.update({
    where: { id: params.id },
    data,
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

  return NextResponse.json(user);
}
