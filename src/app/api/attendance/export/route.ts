import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { isAdministrativeRole } from "@/lib/permissions";
import { format } from "date-fns";

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const isAdmin = isAdministrativeRole(user.role) || user.role === "SALES_MANAGER";
    if (!isAdmin) {
      return NextResponse.json({ error: "Forbidden: Export permission required" }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const month = searchParams.get("month") || format(new Date(), "yyyy-MM");

    const [year, m] = month.split("-").map(Number);
    const startDate = new Date(year, m - 1, 1);
    const endDate = new Date(year, m, 0, 23, 59, 59);

    // Fetch staff and their attendance records in that period
    const staffMembers = await prisma.user.findMany({
      where: { status: "ACTIVE" },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        jobTitle: true,
        employeeProfile: {
          select: {
            employeeId: true,
            designation: true,
            department: true,
            leaveBalance: true,
          },
        },
        attendances: {
          where: {
            date: {
              gte: startDate,
              lte: endDate,
            },
          },
        },
      },
      orderBy: { name: "asc" },
    });

    const csvRows: string[] = [];
    csvRows.push([
      "Employee ID",
      "Name",
      "Role / Designation",
      "Department",
      "Month",
      "Present Days",
      "Half Days",
      "Leaves Taken",
      "Absent Days",
      "Total Logged Hours",
      "Remaining Leave Balance",
    ].map((v) => `"${v}"`).join(","));

    for (const staff of staffMembers) {
      const records = staff.attendances || [];
      const presentCount = records.filter((r) => r.status === "PRESENT").length;
      const halfDayCount = records.filter((r) => r.status === "HALF_DAY").length;
      const onLeaveCount = records.filter((r) => r.status === "ON_LEAVE").length;
      const absentCount = records.filter((r) => r.status === "ABSENT").length;
      const totalMinutes = records.reduce((acc, r) => acc + (r.totalMinutes || 0), 0);
      const totalHours = (totalMinutes / 60).toFixed(1);

      csvRows.push([
        staff.employeeProfile?.employeeId || staff.id.slice(0, 8),
        staff.name,
        staff.employeeProfile?.designation || staff.jobTitle || staff.role,
        staff.employeeProfile?.department || "General",
        month,
        presentCount,
        halfDayCount,
        onLeaveCount,
        absentCount,
        totalHours,
        staff.employeeProfile?.leaveBalance ?? 12,
      ].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","));
    }

    const csvContent = csvRows.join("\n");

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="staff-attendance-${month}.csv"`,
      },
    });
  } catch (error: any) {
    console.error("Attendance Export Error:", error);
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
  }
}
