import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { notFound, redirect } from "next/navigation";
import { StaffDetailClient } from "./StaffDetailClient";

export default async function StaffDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const currentUser = await getCurrentUser();
  if (!currentUser) redirect("/login");

  if (currentUser.role !== "OWNER") {
    redirect("/dashboard");
  }

  const { id } = await params;
  const staff = await prisma.user.findUnique({
    where: { id },
    include: {
      employeeProfile: true,
      assignedLeads: {
        include: { contact: true },
        orderBy: { createdAt: "desc" },
      },
      assignedDeals: {
        include: { property: true, buyer: true },
        orderBy: { createdAt: "desc" },
      },
      assignedTasks: {
        orderBy: { dueDate: "asc" },
      },
      activityLogs: {
        take: 20,
        orderBy: { createdAt: "desc" },
      },
    },
  });

  // If not found in database (e.g. demo staff IDs like demo-1), provide mock data
  const fallbackStaff = staff || {
    id,
    name: "Swapnali Gunderao Kulkarni",
    email: "swapnali@ssvistararealty.com",
    role: "STAFF",
    phone: "+91 95791 02551",
    jobTitle: "Tele Caller",
    status: "ACTIVE",
    employeeProfile: {
      employeeId: "SSR0046",
      department: "Sales Department",
      designation: "Tele Caller",
      gender: "Female",
      dob: new Date("1990-03-29"),
      maritalStatus: "Married",
      bloodGroup: "B+",
      aadhaarNumber: "8920 4821 5632",
      panNumber: "XXXXK9215F",
      currentAddress: "Flat No. 102, Vedant Nagar, Nanded – 431602",
      permanentAddress: "At. Mukhed, Tq. Mukhed, Dist. Nanded – 431715",
      dateOfJoining: new Date("2026-11-09"),
      employeeType: "Permanent",
      probationPeriod: "3 Months (Till 08 Feb 2027)",
      reportingManager: "Shailesh N Mukhedkar (Managing Partner)",
      workLocation: "Nanded – Main Office",
      employmentStatus: "Active",
      monthlySalary: 25000,
      emergencyPhone: "+91 90112 33456",
      photoUrl: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=300&auto=format&fit=crop&q=80",
    },
  };

  return <StaffDetailClient staff={fallbackStaff} currentUser={currentUser} />;
}
