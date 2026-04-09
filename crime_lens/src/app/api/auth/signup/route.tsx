import sql from "@/lib/db"
import { NextResponse } from "next/server"
import bcrypt from "bcryptjs"


export async function POST(request: Request) {
    try {
        const { email, password, name, role } = await request.json();

        if (!email || !password || !name) {
            return NextResponse.json(
                { message: "Missing required fields" },
                { status: 400 }
            );
        }

        const existingUser = sql.getUserByEmail(email);

        if (existingUser) {
            return NextResponse.json(
                { message: "User already exists" },
                { status: 409 }
            );
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = sql.createUser({
            email,
            name,
            password: hashedPassword,
            ...(role ? { role: role as "ADMIN" | "MODERATOR" | "USER" } : {}),
        });

        const { password: _omitted, ...userWithoutPassword } = user;
        return NextResponse.json(userWithoutPassword, { status: 201 });
    } catch (error: any) {
        console.error("Signup error:", error);
        return NextResponse.json({ message: "Error creating user" }, { status: 500 });
    }
}