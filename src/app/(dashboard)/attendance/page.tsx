import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/StatusBadge";
import { isAdministrativeRole } from "@/lib/permissions";
import { AttendanceWorkspaceClient } from "./AttendanceWorkspaceClient";

export default async function AttendancePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Fetch logged in user's today's attendance record
  const todayRecord = await prisma.attendance.findUnique({
    where: {
      userId_date: {
        userId: user.id,
        date: today,
      },
    },
  });

  const serializedTodayRecord = todayRecord
    ? {
        ...todayRecord,
        date: todayRecord.date.toISOString(),
        checkIn: todayRecord.checkIn ? todayRecord.checkIn.toISOString() : null,
        checkOut: todayRecord.checkOut ? todayRecord.checkOut.toISOString() : null,
      }
    : null;

  const isAdmin = isAdministrativeRole(user.role) || user.role === "SALES_MANAGER";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Staff Attendance & Leave Management"
        subtitle="Daily punch-in, work mode tracking, monthly timesheets, and leave approvals"
      />

      <AttendanceWorkspaceClient
        currentUser={{
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        }}
        initialTodayRecord={serializedTodayRecord}
        isAdmin={isAdmin}
      />
    </div>
  );
}
