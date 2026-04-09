import NextAuth, { DefaultSession } from "next-auth";

declare module "next-auth" {
  type AppRole = "ADMIN" | "MODERATOR" | "USER" | "DEPARTMENT" | "DEPARTMENT_HEAD" | "DEPARTMENT_STAFF";

  interface Session {
    user: {
      id?: string | number;
      role?: AppRole;
      departmentId?: number | null;
      department?: string | null;
    } & DefaultSession["user"];
  }

  interface User {
    id?: string | number;
    role?: AppRole;
    departmentId?: number | null;
    department?: string | null;
  }
}
