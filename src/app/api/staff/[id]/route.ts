import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireOwner } from "@/lib/auth";
import { logActivity } from "@/lib/activity";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const owner = await requireOwner();
    const { id } = await params;
    const data = await req.json();

    const targetUser = await prisma.user.findUnique({ where: { id } });
    if (!targetUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Protect owner from accidentally deactivating themselves
    if (targetUser.id === owner.id && data.status === "INACTIVE") {
      return NextResponse.json(
        { error: "Cannot deactivate primary owner account" },
        { status: 400 }
      );
    }

    const updated = await prisma.user.update({
      where: { id },
      data: {
        name: data.name !== undefined ? data.name : undefined,
        phone: data.phone !== undefined ? data.phone : undefined,
        jobTitle: data.designation || data.jobTitle !== undefined ? (data.designation || data.jobTitle) : undefined,
        status: data.status !== undefined ? data.status : undefined,
        role: data.role !== undefined ? data.role : undefined,
        employeeProfile: {
          upsert: {
            create: {
              employeeId: data.employeeId || `EMP-${Date.now().toString().slice(-4)}`,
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
              loginUsername: data.loginUsername || null,
              monthlySalary: data.monthlySalary ? parseFloat(data.monthlySalary) : null,
              incentiveStructure: data.incentiveStructure || null,
              attendanceType: data.attendanceType || "Biometric",
              leaveBalance: data.leaveBalance ? parseInt(data.leaveBalance, 10) : undefined,
              joiningLetterUrl: data.joiningLetterUrl || null,
              agreementNdaUrl: data.agreementNdaUrl || null,
              remarks: data.remarks || null,

              warningHistory: data.warningHistory || null,
              resignationDetails: data.resignationDetails || null,
              exitDate: data.exitDate ? new Date(data.exitDate) : null,
              extraHrData: data.extraHrData !== undefined ? data.extraHrData : undefined,
            },
            update: {
              ...(data.photoUrl !== undefined && { photoUrl: data.photoUrl }),
              ...(data.dob !== undefined && { dob: data.dob ? new Date(data.dob) : null }),
              ...(data.gender !== undefined && { gender: data.gender }),
              ...(data.whatsappNumber !== undefined && { whatsappNumber: data.whatsappNumber }),
              ...(data.aadhaarNumber !== undefined && { aadhaarNumber: data.aadhaarNumber }),
              ...(data.panNumber !== undefined && { panNumber: data.panNumber }),
              ...(data.maritalStatus !== undefined && { maritalStatus: data.maritalStatus }),
              ...(data.bloodGroup !== undefined && { bloodGroup: data.bloodGroup }),

              ...(data.currentAddress !== undefined && { currentAddress: data.currentAddress }),
              ...(data.permanentAddress !== undefined && { permanentAddress: data.permanentAddress }),
              ...(data.cityVillage !== undefined && { cityVillage: data.cityVillage }),
              ...(data.taluka !== undefined && { taluka: data.taluka }),
              ...(data.district !== undefined && { district: data.district }),
              ...(data.state !== undefined && { state: data.state }),
              ...(data.pincode !== undefined && { pincode: data.pincode }),

              ...(data.dateOfJoining !== undefined && { dateOfJoining: data.dateOfJoining ? new Date(data.dateOfJoining) : null }),
              ...(data.department !== undefined && { department: data.department }),
              ...(data.designation !== undefined && { designation: data.designation }),
              ...(data.employeeType !== undefined && { employeeType: data.employeeType }),
              ...(data.reportingManager !== undefined && { reportingManager: data.reportingManager }),
              ...(data.workLocation !== undefined && { workLocation: data.workLocation }),
              ...(data.employmentStatus !== undefined && { employmentStatus: data.employmentStatus }),
              ...(data.probationPeriod !== undefined && { probationPeriod: data.probationPeriod }),
              ...(data.salaryStructure !== undefined && { salaryStructure: data.salaryStructure }),

              ...(data.highestQualification !== undefined && { highestQualification: data.highestQualification }),
              ...(data.collegeUniversity !== undefined && { collegeUniversity: data.collegeUniversity }),
              ...(data.passingYear !== undefined && { passingYear: data.passingYear }),
              ...(data.additionalSkills !== undefined && { additionalSkills: data.additionalSkills }),
              ...(data.computerKnowledge !== undefined && { computerKnowledge: data.computerKnowledge }),
              ...(data.languagesKnown !== undefined && { languagesKnown: data.languagesKnown }),

              ...(data.experienceType !== undefined && { experienceType: data.experienceType }),
              ...(data.previousCompany !== undefined && { previousCompany: data.previousCompany }),
              ...(data.previousDesignation !== undefined && { previousDesignation: data.previousDesignation }),
              ...(data.totalExperience !== undefined && { totalExperience: data.totalExperience }),
              ...(data.lastSalary !== undefined && { lastSalary: data.lastSalary }),
              ...(data.reasonForLeaving !== undefined && { reasonForLeaving: data.reasonForLeaving }),

              ...(data.accountHolderName !== undefined && { accountHolderName: data.accountHolderName }),
              ...(data.bankName !== undefined && { bankName: data.bankName }),
              ...(data.accountNumber !== undefined && { accountNumber: data.accountNumber }),
              ...(data.ifscCode !== undefined && { ifscCode: data.ifscCode }),
              ...(data.branchName !== undefined && { branchName: data.branchName }),

              ...(data.emergencyContactName !== undefined && { emergencyContactName: data.emergencyContactName }),
              ...(data.emergencyRelation !== undefined && { emergencyRelation: data.emergencyRelation }),
              ...(data.emergencyPhone !== undefined && { emergencyPhone: data.emergencyPhone }),
              ...(data.emergencyAddress !== undefined && { emergencyAddress: data.emergencyAddress }),

              ...(data.aadhaarDocUrl !== undefined && { aadhaarDocUrl: data.aadhaarDocUrl }),
              ...(data.panDocUrl !== undefined && { panDocUrl: data.panDocUrl }),
              ...(data.resumeDocUrl !== undefined && { resumeDocUrl: data.resumeDocUrl }),
              ...(data.educationDocUrl !== undefined && { educationDocUrl: data.educationDocUrl }),
              ...(data.experienceDocUrl !== undefined && { experienceDocUrl: data.experienceDocUrl }),
              ...(data.photoDocUrl !== undefined && { photoDocUrl: data.photoDocUrl }),
              ...(data.bankProofDocUrl !== undefined && { bankProofDocUrl: data.bankProofDocUrl }),

              ...(data.idCardNumber !== undefined && { idCardNumber: data.idCardNumber }),
              ...(data.loginUsername !== undefined && { loginUsername: data.loginUsername }),
              ...(data.monthlySalary !== undefined && { monthlySalary: data.monthlySalary ? parseFloat(data.monthlySalary) : null }),
              ...(data.incentiveStructure !== undefined && { incentiveStructure: data.incentiveStructure }),
              ...(data.attendanceType !== undefined && { attendanceType: data.attendanceType }),
              ...(data.leaveBalance !== undefined && { leaveBalance: data.leaveBalance ? parseInt(data.leaveBalance, 10) : undefined }),
              ...(data.joiningLetterUrl !== undefined && { joiningLetterUrl: data.joiningLetterUrl }),
              ...(data.agreementNdaUrl !== undefined && { agreementNdaUrl: data.agreementNdaUrl }),
              ...(data.remarks !== undefined && { remarks: data.remarks }),

              ...(data.warningHistory !== undefined && { warningHistory: data.warningHistory }),
              ...(data.resignationDetails !== undefined && { resignationDetails: data.resignationDetails }),
              ...(data.exitDate !== undefined && { exitDate: data.exitDate ? new Date(data.exitDate) : null }),
              ...(data.extraHrData !== undefined && { extraHrData: data.extraHrData }),
            },
          },
        },
      },
      include: {
        employeeProfile: true,
      },
    });

    await logActivity({
      userId: owner.id,
      action: "STAFF_STATUS_UPDATED",
      entityType: "User",
      entityId: updated.id,
      description: `Updated status for ${updated.name} to ${updated.status}`,
    });

    return NextResponse.json({ success: true, user: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 403 });
  }
}
