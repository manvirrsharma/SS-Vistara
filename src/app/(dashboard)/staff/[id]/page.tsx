import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { formatDate } from "@/lib/utils";
import { StatusBadge } from "@/components/StatusBadge";
import {
  ArrowLeft,
  User,
  MapPin,
  Briefcase,
  GraduationCap,
  History,
  CreditCard,
  PhoneCall,
  FileText,
  Building2,
  Calendar,
  CheckCircle,
  FileCheck,
} from "lucide-react";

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

  if (!staff) notFound();

  const profile = staff.employeeProfile;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 pb-5 border-b border-slate-200">
        <div className="flex items-start space-x-3">
          <Link
            href="/staff"
            className="p-2 mt-0.5 rounded-xl border border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition shadow-xs"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                {staff.name}
              </h1>
              {profile?.employeeId && (
                <span className="text-xs font-bold font-mono text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200">
                  {profile.employeeId}
                </span>
              )}
              <StatusBadge status={staff.status} />
            </div>
            <p className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-2">
              <span className="font-semibold text-slate-700">{profile?.designation || staff.jobTitle || "Agency Staff"}</span>
              <span>&bull;</span>
              <span>{profile?.department || "Department Not Set"}</span>
              <span>&bull;</span>
              <span>{staff.email}</span>
              <span>&bull;</span>
              <span>{staff.phone || "No phone"}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold px-3 py-1 rounded-lg bg-slate-100 text-slate-700 border border-slate-200">
            Role: <strong>{staff.role}</strong>
          </span>
        </div>
      </div>

      {/* 10-Section Employee Dossier Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* 1. Personal Details */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-2.5 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-900 pb-1.5 border-b border-slate-100">
            <User className="w-4 h-4 text-blue-600" />
            <span>1. Personal Details (वैयक्तिक माहिती)</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Gender</span>
              <span className="font-medium text-slate-800">{profile?.gender || "-"}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Date of Birth</span>
              <span className="font-medium text-slate-800">{profile?.dob ? formatDate(profile.dob) : "-"}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Blood Group</span>
              <span className="font-medium text-slate-800">{profile?.bloodGroup || "-"}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Marital Status</span>
              <span className="font-medium text-slate-800">{profile?.maritalStatus || "-"}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Aadhaar Card</span>
              <span className="font-medium text-slate-800">{profile?.aadhaarNumber || "-"}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">PAN Card</span>
              <span className="font-medium text-slate-800">{profile?.panNumber || "-"}</span>
            </div>
            <div className="col-span-2">
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">WhatsApp Number</span>
              <span className="font-medium text-slate-800">{profile?.whatsappNumber || staff.phone || "-"}</span>
            </div>
          </div>
        </div>

        {/* 2. Address Details */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-2.5 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-900 pb-1.5 border-b border-slate-100">
            <MapPin className="w-4 h-4 text-emerald-600" />
            <span>2. Address Details (पत्त्याचा तपशील)</span>
          </div>
          <div className="space-y-2 text-xs">
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Current Address</span>
              <span className="font-medium text-slate-800">{profile?.currentAddress || "-"}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">City / Taluka / District</span>
              <span className="font-medium text-slate-800">
                {[profile?.cityVillage, profile?.taluka, profile?.district].filter(Boolean).join(", ") || "-"}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">State</span>
                <span className="font-medium text-slate-800">{profile?.state || "-"}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">Pincode</span>
                <span className="font-medium text-slate-800">{profile?.pincode || "-"}</span>
              </div>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Permanent Address</span>
              <span className="font-medium text-slate-800">{profile?.permanentAddress || "-"}</span>
            </div>
          </div>
        </div>

        {/* 3. Employment Details */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-2.5 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-900 pb-1.5 border-b border-slate-100">
            <Briefcase className="w-4 h-4 text-indigo-600" />
            <span>3. Employment Details (नोकरी तपशील)</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Joining Date</span>
              <span className="font-medium text-slate-800">
                {profile?.dateOfJoining ? formatDate(profile.dateOfJoining) : formatDate(staff.createdAt)}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Type</span>
              <span className="font-medium text-slate-800">{profile?.employeeType || "Permanent"}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Department</span>
              <span className="font-medium text-slate-800">{profile?.department || "Sales"}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Designation</span>
              <span className="font-medium text-slate-800">{profile?.designation || staff.jobTitle || "Staff"}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Manager</span>
              <span className="font-medium text-slate-800">{profile?.reportingManager || "Owner"}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Location</span>
              <span className="font-medium text-slate-800">{profile?.workLocation || "Main Office"}</span>
            </div>
            <div className="col-span-2">
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Salary Structure</span>
              <span className="font-medium text-slate-800">{profile?.salaryStructure || "-"}</span>
            </div>
          </div>
        </div>

        {/* 4. Education Details */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-2.5 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-900 pb-1.5 border-b border-slate-100">
            <GraduationCap className="w-4 h-4 text-purple-600" />
            <span>4. Education Details (शैक्षणिक तपशील)</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Qualification</span>
              <span className="font-medium text-slate-800">{profile?.highestQualification || "-"}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Passing Year</span>
              <span className="font-medium text-slate-800">{profile?.passingYear || "-"}</span>
            </div>
            <div className="col-span-2">
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">College / University</span>
              <span className="font-medium text-slate-800">{profile?.collegeUniversity || "-"}</span>
            </div>
            <div className="col-span-2">
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Computer Knowledge</span>
              <span className="font-medium text-slate-800">{profile?.computerKnowledge || "-"}</span>
            </div>
            <div className="col-span-2">
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Languages Known</span>
              <span className="font-medium text-slate-800">{profile?.languagesKnown || "-"}</span>
            </div>
          </div>
        </div>

        {/* 5. Experience Details */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-2.5 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-900 pb-1.5 border-b border-slate-100">
            <History className="w-4 h-4 text-amber-600" />
            <span>5. Experience Details (अनुभव तपशील)</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Experience Type</span>
              <span className="font-medium text-slate-800">{profile?.experienceType || "Fresher"}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Total Experience</span>
              <span className="font-medium text-slate-800">{profile?.totalExperience || "-"}</span>
            </div>
            <div className="col-span-2">
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Previous Company</span>
              <span className="font-medium text-slate-800">{profile?.previousCompany || "-"}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Prev Designation</span>
              <span className="font-medium text-slate-800">{profile?.previousDesignation || "-"}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Last Salary</span>
              <span className="font-medium text-slate-800">{profile?.lastSalary || "-"}</span>
            </div>
            <div className="col-span-2">
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Reason For Leaving</span>
              <span className="font-medium text-slate-800">{profile?.reasonForLeaving || "-"}</span>
            </div>
          </div>
        </div>

        {/* 6. Bank Details */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-2.5 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-900 pb-1.5 border-b border-slate-100">
            <CreditCard className="w-4 h-4 text-cyan-600" />
            <span>6. Bank Details (बँक तपशील)</span>
          </div>
          <div className="space-y-2 text-xs">
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Account Holder</span>
              <span className="font-medium text-slate-800">{profile?.accountHolderName || staff.name}</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">Bank Name</span>
                <span className="font-medium text-slate-800">{profile?.bankName || "-"}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">Branch</span>
                <span className="font-medium text-slate-800">{profile?.branchName || "-"}</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">Account Number</span>
                <span className="font-mono font-medium text-slate-800">{profile?.accountNumber || "-"}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">IFSC Code</span>
                <span className="font-mono font-medium text-slate-800">{profile?.ifscCode || "-"}</span>
              </div>
            </div>
          </div>
        </div>

        {/* 7. Emergency Contact */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-2.5 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-900 pb-1.5 border-b border-slate-100">
            <PhoneCall className="w-4 h-4 text-rose-600" />
            <span>7. Emergency Contact (आपत्कालीन संपर्क)</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Contact Person</span>
              <span className="font-medium text-slate-800">{profile?.emergencyContactName || "-"}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Relationship</span>
              <span className="font-medium text-slate-800">{profile?.emergencyRelation || "-"}</span>
            </div>
            <div className="col-span-2">
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Emergency Phone</span>
              <span className="font-medium text-slate-800">{profile?.emergencyPhone || "-"}</span>
            </div>
            <div className="col-span-2">
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Emergency Address</span>
              <span className="font-medium text-slate-800">{profile?.emergencyAddress || "-"}</span>
            </div>
          </div>
        </div>

        {/* 8. Documents Upload */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-2.5 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-900 pb-1.5 border-b border-slate-100">
            <FileText className="w-4 h-4 text-blue-600" />
            <span>8. Documents Status (कागदपत्रे)</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5 text-xs">
            {[
              { name: "Aadhaar Card", url: profile?.aadhaarDocUrl },
              { name: "PAN Card", url: profile?.panDocUrl },
              { name: "Resume", url: profile?.resumeDocUrl },
              { name: "Education Cert", url: profile?.educationDocUrl },
              { name: "Experience Letter", url: profile?.experienceDocUrl },
              { name: "Bank Cheque", url: profile?.bankProofDocUrl },
            ].map((d) => (
              <div
                key={d.name}
                className="p-2 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between text-[11px]"
              >
                <span className="truncate pr-1 text-slate-700">{d.name}</span>
                {d.url ? (
                  <a
                    href={d.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 hover:underline"
                  >
                    View
                  </a>
                ) : (
                  <span className="text-[10px] text-slate-400">Pending</span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* 9 & 10. Company Use & Extra HR */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-2.5 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-900 pb-1.5 border-b border-slate-100">
            <Building2 className="w-4 h-4 text-violet-600" />
            <span>9 & 10. Company Use & HR Lifecycle</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">ID Card No.</span>
              <span className="font-medium text-slate-800">{profile?.idCardNumber || "-"}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Monthly Salary</span>
              <span className="font-medium text-slate-800">
                {profile?.monthlySalary ? `₹${Number(profile.monthlySalary).toLocaleString()}` : "-"}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Attendance</span>
              <span className="font-medium text-slate-800">{profile?.attendanceType || "Biometric"}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Leave Balance</span>
              <span className="font-medium text-slate-800">{profile?.leaveBalance ?? 12} days</span>
            </div>
            <div className="col-span-2">
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Incentive Structure</span>
              <span className="font-medium text-slate-800">{profile?.incentiveStructure || "-"}</span>
            </div>
            <div className="col-span-2">
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Remarks</span>
              <span className="font-medium text-slate-800">{profile?.remarks || "No remarks"}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Assigned Leads, Deals & Tasks (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          {/* Assigned Leads */}
          <div className="bg-white border border-[#E7E5DE] rounded overflow-hidden">
            <div className="px-5 py-3 border-b border-[#E7E5DE]">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#111210]">
                Assigned Inquiries & Leads ({staff.assignedLeads.length})
              </h3>
            </div>
            {staff.assignedLeads.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#4B4D46]">No leads assigned.</div>
            ) : (
              <div className="divide-y divide-[#E7E5DE]">
                {staff.assignedLeads.map((lead) => (
                  <Link
                    key={lead.id}
                    href={`/leads/${lead.id}`}
                    className="p-3 text-xs flex items-center justify-between hover:bg-[#FAF9F5] transition-colors"
                  >
                    <div>
                      <div className="font-medium text-[#111210]">{lead.contact.name}</div>
                      <div className="text-[11px] text-[#4B4D46]">{lead.notes || "No notes"}</div>
                    </div>
                    <StatusBadge status={lead.stage} />
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Assigned Deals */}
          <div className="bg-white border border-[#E7E5DE] rounded overflow-hidden">
            <div className="px-5 py-3 border-b border-[#E7E5DE]">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#111210]">
                Assigned Deals ({staff.assignedDeals.length})
              </h3>
            </div>
            {staff.assignedDeals.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#4B4D46]">No deals assigned.</div>
            ) : (
              <div className="divide-y divide-[#E7E5DE]">
                {staff.assignedDeals.map((deal) => (
                  <div key={deal.id} className="p-3 text-xs flex items-center justify-between">
                    <div>
                      <div className="font-medium text-[#111210]">{deal.property.name}</div>
                      <div className="text-[11px] text-[#4B4D46]">Buyer: {deal.buyer.name}</div>
                    </div>
                    <StatusBadge status={deal.status} />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Assigned Tasks */}
          <div className="bg-white border border-[#E7E5DE] rounded overflow-hidden">
            <div className="px-5 py-3 border-b border-[#E7E5DE]">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#111210]">
                Pending & Scheduled Action Items ({staff.assignedTasks.length})
              </h3>
            </div>
            {staff.assignedTasks.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#4B4D46]">No tasks pending.</div>
            ) : (
              <div className="divide-y divide-[#E7E5DE]">
                {staff.assignedTasks.map((task) => (
                  <div key={task.id} className="p-3 text-xs flex items-center justify-between">
                    <div>
                      <div className="font-medium text-[#111210]">{task.title}</div>
                      <div className="text-[11px] text-[#4B4D46]">Due: {formatDate(task.dueDate)}</div>
                    </div>
                    <StatusBadge status={task.status} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Activity Stream (4 cols) */}
        <div className="lg:col-span-4 bg-white border border-[#E7E5DE] rounded overflow-hidden">
          <div className="px-4 py-3 border-b border-[#E7E5DE]">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#111210]">
              Recorded Activities
            </h3>
          </div>
          {staff.activityLogs.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#4B4D46]">No activity logged yet.</div>
          ) : (
            <div className="divide-y divide-[#E7E5DE]">
              {staff.activityLogs.map((log) => (
                <div key={log.id} className="p-3 text-xs space-y-1">
                  <div className="text-[#111210]">{log.description}</div>
                  <div className="text-[10px] text-[#63655D] flex items-center justify-between">
                    <span>{log.action}</span>
                    <span>{formatDate(log.createdAt)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
