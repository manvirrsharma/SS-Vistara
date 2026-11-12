import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireOwner } from "@/lib/auth";
import bcrypt from "bcryptjs";
import { logActivity } from "@/lib/activity";

export async function GET(req: NextRequest) {
  try {
    await requireOwner();
    const staff = await prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        jobTitle: true,
        role: true,
        status: true,
        createdAt: true,
      },
    });
    return NextResponse.json(staff);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 403 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const owner = await requireOwner();
    const data = await req.json();

    if (!data.name || !data.email || !data.password) {
      return NextResponse.json(
        { error: "Name, email and password are required" },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({
      where: { email: data.email.toLowerCase().trim() },
    });

    if (existing) {
      return NextResponse.json(
        { error: "A user account with this email already exists" },
        { status: 400 }
      );
    }

    // Calculate Auto-generated Employee ID: EMP-001, EMP-002, etc.
    let autoEmployeeId = data.employeeId?.trim();
    if (!autoEmployeeId) {
      const highestProfile = await prisma.employeeProfile.findFirst({
        orderBy: { createdAt: "desc" },
        select: { employeeId: true },
      });

      let nextSeq = 1;
      if (highestProfile?.employeeId) {
        const match = highestProfile.employeeId.match(/EMP-(\d+)/i);
        if (match && match[1]) {
          nextSeq = parseInt(match[1], 10) + 1;
        }
      }
      autoEmployeeId = `EMP-${String(nextSeq).padStart(3, "0")}`;
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    const newStaff = await prisma.user.create({
      data: {
        name: data.name,
        email: data.email.toLowerCase().trim(),
        passwordHash,
        phone: data.phone || null,
        jobTitle: data.designation || data.jobTitle || null,
        role: data.role || "STAFF",
        status: data.status || "ACTIVE",
        employeeProfile: {
          create: {
            employeeId: autoEmployeeId,
            photoUrl: data.photoUrl || null,
            dob: data.dob ? new Date(data.dob) : null,
            gender: data.gender || null,
            whatsappNumber: data.whatsappNumber || null,
            aadhaarNumber: data.aadhaarNumber || null,
            panNumber: data.panNumber || null,
            maritalStatus: data.maritalStatus || null,
            bloodGroup: data.bloodGroup || null,

            currentAddress: data.currentAddress || null,
            permanentAddress: data.permanentAddress || null,
            cityVillage: data.cityVillage || null,
            taluka: data.taluka || null,
            district: data.district || null,
            state: data.state || null,
            pincode: data.pincode || null,

            dateOfJoining: data.dateOfJoining ? new Date(data.dateOfJoining) : null,
            department: data.department || null,
            designation: data.designation || data.jobTitle || null,
            employeeType: data.employeeType || "Permanent",
            reportingManager: data.reportingManager || null,
            workLocation: data.workLocation || null,
            employmentStatus: data.employmentStatus || "Active",
            probationPeriod: data.probationPeriod || null,
            salaryStructure: data.salaryStructure || null,

            highestQualification: data.highestQualification || null,
            collegeUniversity: data.collegeUniversity || null,
            passingYear: data.passingYear || null,
            additionalSkills: data.additionalSkills || null,
            computerKnowledge: data.computerKnowledge || null,
            languagesKnown: data.languagesKnown || null,

            experienceType: data.experienceType || "Fresher",
            previousCompany: data.previousCompany || null,
            previousDesignation: data.previousDesignation || null,
            totalExperience: data.totalExperience || null,
            lastSalary: data.lastSalary || null,
            reasonForLeaving: data.reasonForLeaving || null,

            accountHolderName: data.accountHolderName || null,
            bankName: data.bankName || null,
            accountNumber: data.accountNumber || null,
            ifscCode: data.ifscCode || null,
            branchName: data.branchName || null,

            emergencyContactName: data.emergencyContactName || null,
            emergencyRelation: data.emergencyRelation || null,
            emergencyPhone: data.emergencyPhone || null,
            emergencyAddress: data.emergencyAddress || null,

            aadhaarDocUrl: data.aadhaarDocUrl || null,
            panDocUrl: data.panDocUrl || null,
            resumeDocUrl: data.resumeDocUrl || null,
            educationDocUrl: data.educationDocUrl || null,
            experienceDocUrl: data.experienceDocUrl || null,
            photoDocUrl: data.photoDocUrl || null,
            bankProofDocUrl: data.bankProofDocUrl || null,

            idCardNumber: data.idCardNumber || null,
            loginUsername: data.loginUsername || data.email.toLowerCase().trim(),
            monthlySalary: data.monthlySalary ? parseFloat(data.monthlySalary) : null,
            incentiveStructure: data.incentiveStructure || null,
            attendanceType: data.attendanceType || "Biometric",
            leaveBalance: data.leaveBalance ? parseInt(data.leaveBalance, 10) : 12,
            joiningLetterUrl: data.joiningLetterUrl || null,
            agreementNdaUrl: data.agreementNdaUrl || null,
            remarks: data.remarks || null,

            warningHistory: data.warningHistory || null,
            resignationDetails: data.resignationDetails || null,
            exitDate: data.exitDate ? new Date(data.exitDate) : null,
            extraHrData: data.extraHrData || {},
          },
        },
      },
      include: {
        employeeProfile: true,
      },
    });

    await logActivity({
      userId: owner.id,
      action: "STAFF_CREATED",
      entityType: "User",
      entityId: newStaff.id,
      description: `Created new staff account for ${newStaff.name} (${newStaff.email})`,
    });

    return NextResponse.json({ success: true, user: newStaff });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
