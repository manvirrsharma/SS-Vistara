import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { isAdministrativeRole } from "@/lib/permissions";
import { LeaveType, LeaveStatus } from "@prisma/client";

// GET: Fetch leave requests (all for Admin/Manager, personal for staff)
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const viewAll = searchParams.get("view") === "all";
    const isAdmin = isAdministrativeRole(user.role) || user.role === "SALES_MANAGER";

    const whereClause: any = {};
    if (!isAdmin || !viewAll) {
      whereClause.userId = user.id;
    }

    const leaveRequests = await prisma.leaveRequest.findMany({
      where: whereClause,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            employeeProfile: {
              select: {
                employeeId: true,
                designation: true,
                department: true,
                leaveBalance: true,
              },
            },
          },
        },
        reviewedBy: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ leaveRequests });
  } catch (error: any) {
    console.error("Leave GET Error:", error);
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
  }
}

// POST: Apply for a leave
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { leaveType, startDate, endDate, totalDays, reason } = body;

    if (!startDate || !endDate || !reason) {
      return NextResponse.json({ error: "Start date, end date, and reason are required" }, { status: 400 });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    if (end < start) {
      return NextResponse.json({ error: "End date cannot be earlier than start date" }, { status: 400 });
    }

    const days = totalDays ? Number(totalDays) : Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1);

    const leave = await prisma.leaveRequest.create({
      data: {
        userId: user.id,
        leaveType: (leaveType as LeaveType) || LeaveType.CASUAL,
        startDate: start,
        endDate: end,
        totalDays: days,
        reason,
        status: LeaveStatus.PENDING,
      },
    });

    return NextResponse.json({ success: true, leave, message: "Leave application submitted successfully." });
  } catch (error: any) {
    console.error("Leave POST Error:", error);
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
  }
}

// PATCH: Approve / Reject / Cancel leave request
export async function PATCH(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { leaveId, status, reviewRemarks } = body;

    if (!leaveId || !status) {
      return NextResponse.json({ error: "Missing leaveId or status" }, { status: 400 });
    }

    const isAdmin = isAdministrativeRole(user.role) || user.role === "SALES_MANAGER";

    const leave = await prisma.leaveRequest.findUnique({
      where: { id: leaveId },
      include: { user: { include: { employeeProfile: true } } },
    });

    if (!leave) {
      return NextResponse.json({ error: "Leave request not found" }, { status: 404 });
    }

    // A staff member can only cancel their own pending request
    if (status === LeaveStatus.CANCELLED) {
      if (leave.userId !== user.id && !isAdmin) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }

      const updated = await prisma.leaveRequest.update({
        where: { id: leaveId },
        data: {
          status: LeaveStatus.CANCELLED,
          reviewRemarks: reviewRemarks || "Cancelled by employee",
          reviewedAt: new Date(),
        },
      });

      return NextResponse.json({ success: true, leave: updated, message: "Leave request cancelled." });
    }

    // Admin / Manager approval or rejection
    if (!isAdmin) {
      return NextResponse.json({ error: "Forbidden: Only Admin/Manager can approve or reject leaves." }, { status: 403 });
    }

    const newStatus = status as LeaveStatus;

    // Deduct leave balance if APPROVED
    if (newStatus === LeaveStatus.APPROVED && leave.status !== LeaveStatus.APPROVED) {
      const daysCount = Math.round(Number(leave.totalDays));
      if (leave.user.employeeProfile) {
        const currentBal = leave.user.employeeProfile.leaveBalance ?? 12;
        await prisma.employeeProfile.update({
          where: { id: leave.user.employeeProfile.id },
          data: {
            leaveBalance: Math.max(0, currentBal - daysCount),
          },
        });
      }

      // Automatically create ON_LEAVE records for the dates in attendance table
      const currentDate = new Date(leave.startDate);
      const stopDate = new Date(leave.endDate);

      while (currentDate <= stopDate) {
        const d = new Date(currentDate);
        d.setHours(0, 0, 0, 0);

        await prisma.attendance.upsert({
          where: {
            userId_date: {
              userId: leave.userId,
              date: d,
            },
          },
          create: {
            userId: leave.userId,
            date: d,
            status: "ON_LEAVE",
            workMode: "OFFICE",
            checkInNotes: `Approved Leave: ${leave.leaveType} (${leave.reason.slice(0, 40)})`,
            verifiedById: user.id,
            isManualEntry: true,
          },
          update: {
            status: "ON_LEAVE",
            checkInNotes: `Approved Leave: ${leave.leaveType}`,
            verifiedById: user.id,
          },
        });

        currentDate.setDate(currentDate.getDate() + 1);
      }
    }

    const updated = await prisma.leaveRequest.update({
      where: { id: leaveId },
      data: {
        status: newStatus,
        reviewedById: user.id,
        reviewRemarks: reviewRemarks || null,
        reviewedAt: new Date(),
      },
    });

    return NextResponse.json({ success: true, leave: updated, message: `Leave request ${newStatus.toLowerCase()}.` });
  } catch (error: any) {
    console.error("Leave PATCH Error:", error);
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
  }
}
