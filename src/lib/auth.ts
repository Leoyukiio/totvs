import type { NextAuthOptions, Session } from "next-auth";
import { getServerSession } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

export const authOptions: NextAuthOptions = {
  session: {
    strategy: "jwt",
    maxAge: 8 * 60 * 60, // 8h — jornada de trabalho
  },
  pages: {
    signIn: "/login",
  },
  providers: [
    CredentialsProvider({
      name: "Credenciais",
      credentials: {
        email: { label: "E-mail", type: "email" },
        password: { label: "Senha", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;

        const user = await prisma.user.findUnique({
          where: { email: credentials.email.toLowerCase().trim() },
        });
        if (!user || !user.active) return null;

        const valid = await bcrypt.compare(credentials.password, user.passwordHash);
        if (!valid) return null;

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          avatarColor: user.avatarColor,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id;
        token.role = (user as { role?: string }).role;
        token.avatarColor = (user as { avatarColor?: string }).avatarColor;
      }
      // Atualização de perfil sem novo login (chamado via useSession().update())
      if (trigger === "update" && session) {
        if (session.name) token.name = session.name;
        if (session.avatarColor) token.avatarColor = session.avatarColor;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as string;
        session.user.avatarColor = token.avatarColor as string;
      }
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
};

/**
 * Resolve o ID do usuário atual consultando pelo e-mail da sessão.
 * Mais robusto que confiar no ID do JWT (que pode ficar defasado após um reseed).
 */
export async function currentUserId(session?: Session | null): Promise<string | null> {
  const s = session ?? (await getServerSession(authOptions));
  if (!s?.user?.email) return null;
  const user = await prisma.user.findUnique({
    where: { email: s.user.email },
    select: { id: true },
  });
  return user?.id ?? null;
}
