import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { ReportStatus, ReportType } from "@/lib/db";
import { authOptions } from "@/lib/auth";
import db from "@/lib/db";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status") as ReportStatus | null;
    const type = searchParams.get("type") as ReportType | null;
    const specificType = searchParams.get("specificType");
    const mine = searchParams.get('mine') === 'true';
    const assigned = searchParams.get('assigned') === 'true';
    const departmentFilter = searchParams.get('department');
    const isPublic = searchParams.get('public') === 'true';

    // Public, read‑only access for map and similar views
    if (isPublic) {
      const where: any = {
        ...(status && { status }),
        ...(type && { type }),
        ...(specificType && { specificType }),
        ...(departmentFilter && { departmentName: departmentFilter }),
      };

      const reports = db.listReports(where);
      return NextResponse.json(reports);
    }

    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get the user ID from the session
    const userId = (session.user as any)?.id;
    console.log("DEBUG - Session user:", session.user);
    console.log("DEBUG - User ID:", userId);
    console.log("DEBUG - Mine parameter:", mine);

    if (!userId) {
      return NextResponse.json(
        { error: "User not authenticated" },
        { status: 401 }
      );
    }

    const userRole = (session.user as any)?.role;
    const userDepartment = (session.user as any)?.department;

    // Check if user is admin and should see all reports
    const showAll = searchParams.get('all') === 'true' && userRole === 'ADMIN';

    // Build the where clause based on filters
    const where: {
      status?: ReportStatus;
      type?: ReportType;
      specificType?: string;
      reporterUserId?: number;
      departmentName?: string;
      limit?: number;
      offset?: number;
      orderBy?: any;
    } = {
      ...(status && { status }),
      ...(type && { type }),
      ...(specificType && { specificType }),
    };

    if (assigned) {
      const assignedReports = db.listReportsByAssignee(Number(userId), {
        status: status ?? undefined,
        type: type ?? undefined
      });
      return NextResponse.json(assignedReports);
    }

    if (!showAll) {
      if (mine) {
        // Try to filter by user ID first
        const parsedUserId = parseInt(userId, 10);
        where.reporterUserId = parsedUserId;
        console.log("DEBUG - Setting reporterUserId to:", where.reporterUserId);

        // Also get user email for potential fallback
        const userEmail = (session.user as any)?.email;
        console.log("DEBUG - User email:", userEmail);

        // If we have email, let's try to get reports by email as well
        if (userEmail) {
          // First try with user ID
          let reports = db.listReports({ reporterUserId: parsedUserId });

          // If no reports found with user ID, try with email
          if (reports.length === 0) {
            console.log("DEBUG - No reports found with user ID, trying email");
            reports = db.listReports({ reporterEmail: userEmail });
          }

          console.log("DEBUG - Final reports count:", reports.length);
          return NextResponse.json(reports);
        }
      } else if (departmentFilter) {
        where.departmentName = departmentFilter;
      } else if (["DEPARTMENT", "DEPARTMENT_HEAD", "DEPARTMENT_STAFF"].includes(userRole) && userDepartment) {
        where.departmentName = userDepartment;
      } else {
        where.reporterUserId = parseInt(userId, 10);
      }
    } else {
      // For admin users with showAll=true, apply department filter if specified
      if (departmentFilter) {
        where.departmentName = departmentFilter;
      }
    }

    // For the count, we'll use the existing listReports function but with a simpler approach
    // since we don't need the actual data, just the count
    const { limit, offset, orderBy, ...countWhere } = where;

    // Add timeout and retry logic
    const reports = await Promise.race([
      db.listReports(where),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Request timeout')), 5000)
      )
    ]) as any;

    console.log("DEBUG - Where clause:", where);
    console.log("DEBUG - Reports found:", reports.length);
    console.log("DEBUG - Sample report:", reports[0]);

    return NextResponse.json(reports);
  } catch (error: any) {
    console.error("Failed to fetch reports:", error);

    // More specific error messages
    if (error.code === "SQLITE_BUSY") {
      return NextResponse.json(
        { error: "Database is busy. Please try again later." },
        { status: 503 }
      );
    }

    if (error.message === "Database timeout") {
      return NextResponse.json(
        { error: "Database connection timeout. Please try again." },
        { status: 504 }
      );
    }

    return NextResponse.json(
      { error: "Failed to fetch reports" },
      { status: 500 }
    );
  }
}