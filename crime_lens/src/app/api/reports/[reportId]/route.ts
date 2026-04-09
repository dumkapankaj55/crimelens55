import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import sql, { ReportStatus } from "@/lib/db";

type StatusRequestBody = {
  status: ReportStatus;
};

const departmentRoles = ['DEPARTMENT', 'DEPARTMENT_HEAD', 'DEPARTMENT_STAFF'];

type ParamsContext = { params: Promise<{ reportId: string }> };

const getSessionOrUnauthorized = async () => {
  const session = await getServerSession(authOptions);
  if (!session) {
    throw new NextResponse(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }
  return session;
};

const getReportIdFromParams = async ({ params }: ParamsContext) => {
  const resolved = await params;
  return resolved.reportId;
};

export async function GET(
  _request: Request,
  context: ParamsContext
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized - Please log in" }, { status: 401 });
    }

    const reportId = await getReportIdFromParams(context);
    if (!reportId) {
      return NextResponse.json({ error: "Report ID is required" }, { status: 400 });
    }

    const report = sql.getReportByReportId(reportId);
    if (!report) {
      return NextResponse.json({ error: "Report not found" }, { status: 404 });
    }

    const role = (session.user as any)?.role;
    const userId = Number((session.user as any)?.id);
    const userEmail = (session.user as any)?.email;
    const userDepartment = (session.user as any)?.department;

    const isAdmin = role === 'ADMIN';
    const isDepartmentUser = departmentRoles.includes(role);
    const belongsToDepartment = isDepartmentUser && report.departmentName && userDepartment && report.departmentName === userDepartment;
    const isReporter = (report.reporterUserId && userId && report.reporterUserId === userId) || (report.reporterEmail && userEmail && report.reporterEmail === userEmail);

    if (!isAdmin && !belongsToDepartment && !isReporter) {
      return NextResponse.json({ error: "You do not have permission to view this report" }, { status: 403 });
    }

    const assignments = sql.listReportAssignments(reportId);
    return NextResponse.json({ ...report, assignments });
  } catch (error) {
    if (error instanceof NextResponse) return error;
    console.error('Error fetching report:', error);
    return NextResponse.json({ error: "Failed to fetch report" }, { status: 500 });
  }
}

export async function POST(
  request: Request,
  context: ParamsContext
) {
  try {
    const session = await getSessionOrUnauthorized();
    const reportId = await getReportIdFromParams(context);
    if (!reportId) {
      return NextResponse.json({ error: "Report ID is required" }, { status: 400 });
    }

    const body = await request.json();
    const { userIds } = body ?? {};
    if (!Array.isArray(userIds)) {
      return NextResponse.json({ error: 'userIds array is required' }, { status: 400 });
    }

    const role = (session.user as any)?.role;
    const departmentName = (session.user as any)?.department;

    if (!['ADMIN', 'DEPARTMENT', 'DEPARTMENT_HEAD'].includes(role)) {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 });
    }

    const report = sql.getReportByReportId(reportId);
    if (!report) {
      return NextResponse.json({ error: 'Report not found' }, { status: 404 });
    }

    if (!report.departmentId) {
      return NextResponse.json({ error: 'Report is not assigned to a department yet' }, { status: 400 });
    }

    if (role !== 'ADMIN' && report.departmentName !== departmentName) {
      return NextResponse.json({ error: 'Cannot assign outside your department' }, { status: 403 });
    }

    const allowedStaff = sql.listDepartmentStaff(report.departmentId);
    const allowedIds = new Set(allowedStaff.map((staff) => staff.id));
    const sanitizedIds = userIds
      .map((id: any) => Number(id))
      .filter((id) => Number.isFinite(id) && allowedIds.has(id));

    sql.setReportAssignments(reportId, sanitizedIds);
    const assigned = sql.listReportAssignments(reportId);
    return NextResponse.json({ success: true, assigned });
  } catch (error) {
    if (error instanceof NextResponse) return error;
    console.error('Failed to set assignments', error);
    return NextResponse.json({ error: 'Failed to set assignments' }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  context: ParamsContext
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized - Please log in" }, { status: 401 });
    }

    const reportId = await getReportIdFromParams(context);
    if (!reportId) {
      return NextResponse.json({ error: "Report ID is required" }, { status: 400 });
    }

    let requestBody: StatusRequestBody;
    try {
      requestBody = await request.json();
    } catch (error) {
      return NextResponse.json({ error: "Invalid JSON in request body" }, { status: 400 });
    }

    const { status: newStatus } = requestBody;
    if (!newStatus || !['PENDING', 'IN_PROGRESS', 'RESOLVED', 'DISMISSED'].includes(newStatus)) {
      return NextResponse.json({ error: "Invalid status value" }, { status: 400 });
    }

    const role = (session.user as any)?.role;
    if (!['ADMIN', ...departmentRoles].includes(role)) {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 });
    }

    const existingReport = sql.getReportByReportId(reportId);
    if (!existingReport) {
      return NextResponse.json({ error: "Report not found" }, { status: 404 });
    }

    sql.updateReportStatusByReportId(reportId, newStatus as ReportStatus);
    const updatedReport = sql.getReportByReportId(reportId);
    const assignments = sql.listReportAssignments(reportId);
    return NextResponse.json({ ...updatedReport!, assignments });
  } catch (error) {
    if (error instanceof NextResponse) return error;
    console.error('Error updating report status:', error);
    return NextResponse.json({ error: "An unexpected error occurred while updating the report status" }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  context: ParamsContext
) {
  try {
    console.log('DELETE request received');
    const session = await getServerSession(authOptions);
    if (!session) {
      console.log('No session found');
      return NextResponse.json({ error: "Unauthorized - Please log in" }, { status: 401 });
    }

    const reportId = await getReportIdFromParams(context);
    console.log('Report ID:', reportId);
    if (!reportId) {
      return NextResponse.json({ error: "Report ID is required" }, { status: 400 });
    }

    const existingReport = sql.getReportByReportId(reportId);
    console.log('Existing report:', existingReport);
    if (!existingReport) {
      return NextResponse.json({ error: "Report not found" }, { status: 404 });
    }

    // Check if user owns the report or is admin
    const userId = (session.user as any)?.id;
    const userEmail = (session.user as any)?.email;
    const userRole = (session.user as any)?.role;
    console.log('User ID:', userId, 'User Email:', userEmail, 'User Role:', userRole, 'Report owner:', existingReport.reporterUserId, 'Report email:', existingReport.reporterEmail);

    // Allow deletion if:
    // 1. User is admin
    // 2. User ID matches reporterUserId
    // 3. User email matches reporterEmail (for reports created without reporterUserId)
    if (userRole !== 'ADMIN' &&
      existingReport.reporterUserId !== userId &&
      existingReport.reporterEmail !== userEmail) {
      console.log('Permission denied');
      return NextResponse.json({ error: "Permission denied - You can only delete your own reports" }, { status: 403 });
    }

    // Delete the report (this should cascade delete assignments)
    const deleteResult = sql.deleteReport(reportId);
    console.log('Delete result:', deleteResult);

    return NextResponse.json({ message: "Report deleted successfully" });
  } catch (error) {
    if (error instanceof NextResponse) return error;
    console.error('Error deleting report:', error);
    return NextResponse.json({ error: "Failed to delete report" }, { status: 500 });
  }
}