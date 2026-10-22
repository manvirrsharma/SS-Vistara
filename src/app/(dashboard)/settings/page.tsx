import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/StatusBadge";

export default async function SettingsPage() {
  const user = await getCurrentUser();
  if (!user) return null;

  const isOwner = user.role === "OWNER";

  const [totalUsers, totalProperties, totalDocuments, totalLogs] = await Promise.all([
    prisma.user.count(),
    prisma.property.count(),
    prisma.document.count(),
    prisma.activityLog.count(),
  ]);

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader
        title="Settings & System Governance"
        subtitle="Internal operational configuration, security policies and database metrics"
      />

      {/* Account Info */}
      <div className="bg-white border border-[#E7E5DE] rounded p-5 space-y-4">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[#4B4D46]">
          Active User Profile
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="p-3 bg-[#FAF9F5] border border-[#E7E5DE] rounded">
            <span className="text-[#63655D] block mb-0.5">User Name</span>
            <span className="text-[#111210] font-medium">{user.name}</span>
          </div>

          <div className="p-3 bg-[#FAF9F5] border border-[#E7E5DE] rounded">
            <span className="text-[#63655D] block mb-0.5">Login Email</span>
            <span className="text-[#111210] font-medium">{user.email}</span>
          </div>

          <div className="p-3 bg-[#FAF9F5] border border-[#E7E5DE] rounded">
            <span className="text-[#63655D] block mb-0.5">Assigned Role</span>
            <span className="text-[#405B48] font-medium">{user.role}</span>
          </div>

          <div className="p-3 bg-[#FAF9F5] border border-[#E7E5DE] rounded">
            <span className="text-[#63655D] block mb-0.5">Designation</span>
            <span className="text-[#111210]">{user.jobTitle || "Agency Staff"}</span>
          </div>
        </div>
      </div>

      {/* System & Database Stats */}
      {isOwner && (
        <div className="bg-white border border-[#E7E5DE] rounded p-5 space-y-4">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#4B4D46]">
            Database Storage Metrics
          </h2>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 bg-[#FAF9F5] border border-[#E7E5DE] rounded">
              <span className="text-[#63655D] block mb-0.5">Staff Accounts</span>
              <span className="text-lg font-medium text-[#111210] tabular-nums">{totalUsers}</span>
            </div>

            <div className="p-3 bg-[#FAF9F5] border border-[#E7E5DE] rounded">
              <span className="text-[#63655D] block mb-0.5">Total Properties</span>
              <span className="text-lg font-medium text-[#111210] tabular-nums">{totalProperties}</span>
            </div>

            <div className="p-3 bg-[#FAF9F5] border border-[#E7E5DE] rounded">
              <span className="text-[#63655D] block mb-0.5">Stored Files</span>
              <span className="text-lg font-medium text-[#111210] tabular-nums">{totalDocuments}</span>
            </div>

            <div className="p-3 bg-[#FAF9F5] border border-[#E7E5DE] rounded">
              <span className="text-[#63655D] block mb-0.5">Audit Log Events</span>
              <span className="text-lg font-medium text-[#111210] tabular-nums">{totalLogs}</span>
            </div>
          </div>
        </div>
      )}

      {/* Security Policies */}
      <div className="bg-white border border-[#E7E5DE] rounded p-5 space-y-3 text-xs text-[#4B4D46]">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#111210]">
          System Security & Governance Rules
        </h3>
        <ul className="list-disc list-inside space-y-1.5 leading-relaxed text-[#111210]">
          <li>Sessions are authenticated via HS256 JWT in secure HTTP-only cookies.</li>
          <li>Server-side authorization is verified on every endpoint; UI visibility is never treated as security.</li>
          <li>All uploaded documents are kept in private storage outside public directories and served via stream verification.</li>
          <li>Staff deactivation preserves historical transactions, deals, and audit logs.</li>
        </ul>
      </div>
    </div>
  );
}
