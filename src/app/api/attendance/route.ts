import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { isAdministrativeRole } from "@/lib/permissions";
import { WorkMode, AttendanceStatus } from "@prisma/client";

// GET: Fetch today's check-in status for the logged-in user OR monthly records
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const mode = searchParams.get("mode") || "today"; // "today" | "history" | "admin-overview"
    const targetUserId = searchParams.get("userId") || user.id;
    const month = searchParams.get("month"); // YYYY-MM
    const dateStr = searchParams.get("date"); // YYYY-MM-DD

    const isAdmin = isAdministrativeRole(user.role) || user.role === "SALES_MANAGER";

    if (mode === "today") {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const attendance = await prisma.attendance.findUnique({
        where: {
          userId_date: {
            userId: user.id,
            date: today,
          },
        },
      });

      return NextResponse.json({ attendance });
    }

    if (mode === "admin-overview") {
      if (!isAdmin) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }

      const queryDate = dateStr ? new Date(dateStr) : new Date();
      queryDate.setHours(0, 0, 0, 0);

      // Fetch all active staff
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
              date: queryDate,
            },
            take: 1,
          },
        },
        orderBy: { name: "asc" },
      });

      return NextResponse.json({
        date: queryDate.toISOString(),
        staffMembers,
      });
    }

    if (mode === "history") {
      // If requesting someone else's history, must be admin
      if (targetUserId !== user.id && !isAdmin) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }

      let startDate: Date;
      let endDate: Date;

      if (month) {
        const [year, m] = month.split("-").map(Number);
        startDate = new Date(year, m - 1, 1);
        endDate = new Date(year, m, 0, 23, 59, 59);
      } else {
        // Default to current month
        const now = new Date();
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
      }

      const records = await prisma.attendance.findMany({
        where: {
          userId: targetUserId,
          date: {
            gte: startDate,
            lte: endDate,
          },
        },
        orderBy: { date: "desc" },
      });

      return NextResponse.json({ records });
    }

    return NextResponse.json({ error: "Invalid mode" }, { status: 400 });
  } catch (error: any) {
    console.error("Attendance GET Error:", error);
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
  }
}

// POST: Self Punch-in (Check-in) or Punch-out (Check-out) or Admin manual mark
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { action, workMode, notes, targetUserId, date, status } = body;
    const isAdmin = isAdministrativeRole(user.role) || user.role === "SALES_MANAGER";

    const now = new Date();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // 1. SELF CHECK-IN
    if (action === "check-in") {
      const mode = (workMode as WorkMode) || WorkMode.OFFICE;

      // Upsert today's attendance record
      const attendance = await prisma.attendance.upsert({
        where: {
          userId_date: {
            userId: user.id,
            date: today,
          },
        },
        create: {
          userId: user.id,
          date: today,
          checkIn: now,
          workMode: mode,
          status: AttendanceStatus.PRESENT,
          checkInNotes: notes || null,
        },
        update: {
          checkIn: now,
          workMode: mode,
          status: AttendanceStatus.PRESENT,
          checkInNotes: notes || null,
        },
      });

      return NextResponse.json({ success: true, attendance, message: "Checked in successfully!" });
    }

    // 2. SELF CHECK-OUT
    if (action === "check-out") {
      const existing = await prisma.attendance.findUnique({
        where: {
          userId_date: {
            userId: user.id,
            date: today,
          },
        },
      });

      if (!existing || !existing.checkIn) {
        return NextResponse.json(
          { error: "You have not checked in today yet." },
          { status: 400 }
        );
      }

      // Calculate minutes worked
      const checkInTime = new Date(existing.checkIn).getTime();
      const checkOutTime = now.getTime();
      const totalMinutes = Math.max(0, Math.round((checkOutTime - checkInTime) / (1000 * 60)));

      // If worked less than 4 hours (240 mins), mark as HALF_DAY, else PRESENT
      let computedStatus = existing.status;
      if (computedStatus === AttendanceStatus.PRESENT && totalMinutes < 240) {
        computedStatus = AttendanceStatus.HALF_DAY;
      }

      const updated = await prisma.attendance.update({
        where: { id: existing.id },
        data: {
          checkOut: now,
          totalMinutes,
          status: computedStatus,
          checkOutNotes: notes || null,
        },
      });

      return NextResponse.json({ success: true, attendance: updated, message: "Checked out successfully!" });
    }

    // 3. ADMIN / MANAGER MANUAL MARK OR OVERRIDE
    if (action === "admin-mark") {
      if (!isAdmin) {
        return NextResponse.json({ error: "Forbidden: Only Admin/Manager can mark attendance manually." }, { status: 403 });
      }

      if (!targetUserId || !date || !status) {
        return NextResponse.json({ error: "Missing targetUserId, date, or status" }, { status: 400 });
      }

      const entryDate = new Date(date);
      entryDate.setHours(0, 0, 0, 0);

      const targetStatus = status as AttendanceStatus;
      const targetWorkMode = (workMode as WorkMode) || WorkMode.OFFICE;

      const updated = await prisma.attendance.upsert({
        where: {
          userId_date: {
            userId: targetUserId,
            date: entryDate,
          },
        },
        create: {
          userId: targetUserId,
          date: entryDate,
          status: targetStatus,
          workMode: targetWorkMode,
          isManualEntry: true,
          verifiedById: user.id,
          checkInNotes: notes ? `[Admin: ${notes}]` : "[Marked by Admin]",
        },
        update: {
          status: targetStatus,
          workMode: targetWorkMode,
          isManualEntry: true,
          verifiedById: user.id,
          checkInNotes: notes ? `[Admin: ${notes}]` : undefined,
        },
      });

      return NextResponse.json({ success: true, attendance: updated, message: "Attendance marked successfully." });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error: any) {
    console.error("Attendance POST Error:", error);
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
  }
}
