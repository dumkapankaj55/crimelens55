import { NextResponse } from "next/server";
import sql from "@/lib/db";

export async function GET() {
    try {
        const departments = sql.listDepartments();
        return NextResponse.json(departments);
    } catch (error) {
        console.error("Failed to fetch departments:", error);
        return NextResponse.json(
            { error: "Unable to load departments" },
            { status: 500 }
        );
    }
}
