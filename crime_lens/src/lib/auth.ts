import { AuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import sql from "./db";

export const authOptions: AuthOptions = {
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Please enter a email and password")
        }

        const user = sql.getUserByEmail(credentials.email);
        if (!user) {
          throw new Error("No user found with this email");
        }
        const passwordMatch = await bcrypt.compare(
          credentials.password,
          user.password
        );
        if (!passwordMatch) {
          throw new Error("Incorrect password");
        }

        const department = user.departmentId ? sql.getDepartmentById(user.departmentId) : null;

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          departmentId: user.departmentId ?? null,
          department: department?.name ?? null,
        }
      },
    }),
  ], callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = user.role;
        // persist numeric id for server use
        // @ts-ignore
        token.id = user.id;
        // @ts-ignore
        token.departmentId = user.departmentId ?? null;
        // @ts-ignore
        token.department = user.department ?? null;
      }
      return token;
    },
    async session({ session, token }) {
      if (session?.user) {
        // Cast token to any to access custom fields
        const t: any = token as any;
        (session.user as any).role = t.role as any;
        (session.user as any).id = t.id as any;
        (session.user as any).departmentId = t.departmentId ?? null;
        (session.user as any).department = t.department ?? null;
      }
      return session;
    },
  },
  pages: {
    signIn: "/auth/signin",
  },
  session: {
    strategy: "jwt",
  },
}