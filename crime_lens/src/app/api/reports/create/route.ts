import { NextResponse } from "next/server";
import sql, { ReportType } from "@/lib/db";
import { randomUUID } from "crypto";
import { inferDepartmentName } from "@/lib/department-map";

export async function POST(request: Request) {
  try {
    const {
      reportId,
      type,
      specificType,
      title,
      description,
      location,
      latitude,
      longitude,
      image,
      status,
      isAnonymous,
      reporterName,
      reporterEmail,
      reporterPhone,
      reporterId,
      department,
      departmentName,
    } = await request.json();

    console.log("DEBUG - Create report - reporterId:", reporterId);
    console.log("DEBUG - Create report - isAnonymous:", isAnonymous);
    console.log("data - ", specificType)

    // Use provided department from image analysis, or infer if not provided
    const inferredDepartmentName = inferDepartmentName(specificType || title || description);
    let finalDepartmentName = department || departmentName || inferredDepartmentName;

    // Double-check for road damage keywords to ensure PWD assignment
    const roadDamageKeywords = ['pothole', 'road damage', 'broken road', 'cracked road', 'damaged road', 'asphalt', 'pavement', 'sunken', 'uneven', 'eroded'];
    const combinedText = `${specificType || ''} ${title || ''} ${description || ''}`.toLowerCase();

    if (roadDamageKeywords.some(keyword => combinedText.includes(keyword))) {
      finalDepartmentName = "Roads & Public Works (PWD)";
      console.log("ROAD DAMAGE DETECTED - Forcing PWD department assignment");
    }

    const departmentRecord = sql.getDepartmentByName(finalDepartmentName);

    const parsedReporterUserId = typeof reporterId === 'number' ? reporterId : (typeof reporterId === 'string' ? parseInt(reporterId) || null : null);

    console.log("DEBUG - Parsed reporterUserId:", parsedReporterUserId);

    const report = sql.createReport({
      id: randomUUID(),
      reportId,
      type: type as ReportType,
      title,
      description,
      specificType: specificType,
      location,
      latitude: latitude ?? null,
      longitude: longitude ?? null,
      image: image ?? null,
      status: (status as any) || "PENDING",
      isAnonymous: typeof isAnonymous === 'boolean' ? isAnonymous : true,
      reporterName: reporterName ?? null,
      reporterEmail: reporterEmail ?? null,
      reporterPhone: reporterPhone ?? null,
      reporterUserId: parsedReporterUserId,
      departmentId: departmentRecord?.id ?? null,
      departmentName: departmentRecord?.name ?? finalDepartmentName,
      createdAt: "", // will be set by DB default
      updatedAt: "", // will be set by DB default
    } as any);

    console.log(`Report ${report.reportId} routed to department: ${report.departmentName ?? 'Unassigned'}`);

    return NextResponse.json({
      success: true,
      reportId: report.reportId,
      department: report.departmentName,
      message: "Report submitted successfully",
    });
  } catch (error) {
    console.error("Error creating report:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to submit report",
      },
      { status: 500 }
    );
  }
}
