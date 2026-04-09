import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import sql from "@/lib/db";

const assignableRoles = new Set(["ADMIN", "DEPARTMENT", "DEPARTMENT_HEAD"]);

export async function GET(request: Request) {
    try {
        const session = await getServerSession(authOptions);
        if (!session) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const role = (session.user as any)?.role;
        if (!assignableRoles.has(role)) {
            return NextResponse.json({ error: "Permission denied" }, { status: 403 });
        }

        const url = new URL(request.url);
        const overrideDepartmentId = url.searchParams.get("departmentId");

        let departmentId: number | null = null;
        if (role === "ADMIN" && overrideDepartmentId) {
            departmentId = Number(overrideDepartmentId);
        } else {
            departmentId = Number((session.user as any)?.departmentId ?? null);
        }

        if (!departmentId || Number.isNaN(departmentId)) {
            return NextResponse.json({ error: "No department assigned" }, { status: 400 });
        }

        const rawStaff = sql.listDepartmentStaff(departmentId);
        const currentUserId = Number((session.user as any)?.id);

        const staff = rawStaff
            .filter((member) => member.id !== currentUserId)
            .map((member) => ({
                id: member.id,
                name: member.name,
                email: member.email,
                role: member.role,
            }));

        return NextResponse.json(staff);
    } catch (error) {
        console.error("Failed to load department staff", error);
        return NextResponse.json({ error: "Failed to load department staff" }, { status: 500 });
    }
}
