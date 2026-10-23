"use client";

import { useState, useEffect } from "react";
import { formatCurrency } from "@/lib/utils";
import { Filter, RotateCw, AlertTriangle, CheckCircle, Clock, Calendar, Users, TrendingUp, Layers } from "lucide-react";

export function OperationalReportsClient({
  currentUser,
  userScope,
  projects,
  staffUsers,
}: any) {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [projectId, setProjectId] = useState("");
  const [staffId, setStaffId] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<any>(null);

  const fetchReport = async () => {
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams();
      if (startDate) params.set("startDate", startDate);
      if (endDate) params.set("endDate", endDate);
      if (projectId) params.set("projectId", projectId);
      if (staffId) params.set("staffId", staffId);

      const res = await fetch(`/api/reports/operational?${params.toString()}`);
      if (!res.ok) {
        const errJson = await res.json();
        throw new Error(errJson.error || "Failed to load operational report");
      }
      const json = await res.json();
      setData(json);
    } catch (err: any) {
      setError(err.message || "Failed to fetch metrics");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [startDate, endDate, projectId, staffId]);

  return (
    <div className="space-y-6">
      {/* Filter Toolbar */}
      <div className="bg-white border border-[#E7E5DE] rounded p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="block text-[#4B4D46] mb-1 font-medium">Start Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-2.5 py-1.5 text-[#111210] focus:outline-none focus:border-[#405B48]"
            />
          </div>

          <div>
            <label className="block text-[#4B4D46] mb-1 font-medium">End Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-2.5 py-1.5 text-[#111210] focus:outline-none focus:border-[#405B48]"
            />
          </div>

          <div>
            <label className="block text-[#4B4D46] mb-1 font-medium">Project</label>
            <select
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-2.5 py-1.5 text-[#111210] focus:outline-none focus:border-[#405B48]"
            >
              <option value="">All Projects</option>
              {projects.map((p: any) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.code})
                </option>
              ))}
            </select>
          </div>

          {userScope === "ALL" && staffUsers.length > 0 ? (
            <div>
              <label className="block text-[#4B4D46] mb-1 font-medium">Staff Scope</label>
              <select
                value={staffId}
                onChange={(e) => setStaffId(e.target.value)}
                className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded px-2.5 py-1.5 text-[#111210] focus:outline-none focus:border-[#405B48]"
              >
                <option value="">All Team Members</option>
                {staffUsers.map((s: any) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.role.replace(/_/g, " ")})
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="flex items-end">
              <button
                onClick={fetchReport}
                className="inline-flex items-center px-3 py-1.5 text-xs text-[#4B4D46] hover:bg-[#FAF9F5] border border-[#E7E5DE] rounded"
              >
                <RotateCw className={`w-3.5 h-3.5 mr-1.5 ${loading ? "animate-spin" : ""}`} />
                Refresh Metrics
              </button>
            </div>
          )}
        </div>
      </div>

      {error && (
        <div className="p-4 bg-[#FBEBEA] border border-[#E4A6A2] text-[#A5423B] text-xs rounded">
          {error}
        </div>
      )}

      {loading && !data && (
        <div className="p-12 text-center text-xs text-[#4B4D46]">
          Loading operational metrics from database...
        </div>
      )}

      {data && (
        <>
          {/* Key KPI Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white border border-[#E7E5DE] rounded p-4">
              <div className="flex items-center justify-between text-[#4B4D46] text-xs">
                <span>Total Leads</span>
                <Users className="w-4 h-4 text-[#405B48]" />
              </div>
              <div className="text-2xl font-normal text-[#111210] mt-2 tabular-nums">
                {data.summary.totalLeads}
              </div>
              <div className="text-[11px] text-[#63655D] mt-1">
                Won: {data.summary.wonLeads} ({data.summary.conversionRate}% rate)
              </div>
            </div>

            <div className="bg-white border border-[#E7E5DE] rounded p-4">
              <div className="flex items-center justify-between text-[#4B4D46] text-xs">
                <span>Follow-ups Due</span>
                <Clock className="w-4 h-4 text-[#986C2D]" />
              </div>
              <div className="text-2xl font-normal text-[#111210] mt-2 tabular-nums">
                {data.summary.pendingFollowUps}
              </div>
              <div className="text-[11px] text-[#A5423B] mt-1 font-medium">
                {data.summary.overdueFollowUps} overdue attention required
              </div>
            </div>

            <div className="bg-white border border-[#E7E5DE] rounded p-4">
              <div className="flex items-center justify-between text-[#4B4D46] text-xs">
                <span>Site Visits Completed</span>
                <CheckCircle className="w-4 h-4 text-[#405B48]" />
              </div>
              <div className="text-2xl font-normal text-[#111210] mt-2 tabular-nums">
                {data.summary.siteVisitsCompleted} / {data.summary.siteVisitsTotal}
              </div>
              <div className="text-[11px] text-[#63655D] mt-1">
                Scheduled / recorded visits
              </div>
            </div>

            <div className="bg-white border border-[#E7E5DE] rounded p-4">
              <div className="flex items-center justify-between text-[#4B4D46] text-xs">
                <span>Operational Expenses</span>
                <TrendingUp className="w-4 h-4 text-[#A5423B]" />
              </div>
              <div className="text-2xl font-normal text-[#A5423B] mt-2 tabular-nums">
                {formatCurrency(data.summary.totalExpenses)}
              </div>
              <div className="text-[11px] text-[#63655D] mt-1">
                Period operational spend
              </div>
            </div>
          </div>

          {/* Section 1: Lead Pipeline & Lead Sources */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Leads by Funnel Stage */}
            <div className="bg-white border border-[#E7E5DE] rounded overflow-hidden">
              <div className="px-5 py-3 border-b border-[#E7E5DE]">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#111210]">
                  Leads by Funnel Stage
                </h3>
              </div>
              <div className="p-4">
                {data.funnel.leadsByStage.length === 0 ? (
                  <div className="py-6 text-center text-xs text-[#63655D]">No leads recorded in this range.</div>
                ) : (
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-[#E7E5DE] text-[#4B4D46] text-left">
                        <th className="pb-2 font-medium">Stage</th>
                        <th className="pb-2 font-medium text-right">Count</th>
                        <th className="pb-2 font-medium text-right">Share</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E7E5DE]">
                      {data.funnel.leadsByStage.map((s: any) => {
                        const pct = data.summary.totalLeads > 0
                          ? Math.round((s.count / data.summary.totalLeads) * 100)
                          : 0;
                        return (
                          <tr key={s.stage} className="hover:bg-[#FAF9F5]">
                            <td className="py-2.5 font-medium text-[#111210]">
                              {s.stage.replace(/_/g, " ")}
                            </td>
                            <td className="py-2.5 text-right tabular-nums text-[#4B4D46]">
                              {s.count}
                            </td>
                            <td className="py-2.5 text-right tabular-nums text-[#63655D]">
                              {pct}%
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </div>

            {/* Leads by Source & Qualification */}
            <div className="space-y-6">
              <div className="bg-white border border-[#E7E5DE] rounded overflow-hidden">
                <div className="px-5 py-3 border-b border-[#E7E5DE]">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#111210]">
                    Leads by Lead Source
                  </h3>
                </div>
                <div className="p-4">
                  {data.funnel.leadsBySource.length === 0 ? (
                    <div className="py-4 text-center text-xs text-[#63655D]">No source data.</div>
                  ) : (
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="border-b border-[#E7E5DE] text-[#4B4D46] text-left">
                          <th className="pb-2 font-medium">Lead Source</th>
                          <th className="pb-2 font-medium text-right">Inquiries</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E7E5DE]">
                        {data.funnel.leadsBySource.map((src: any) => (
                          <tr key={src.source} className="hover:bg-[#FAF9F5]">
                            <td className="py-2 text-[#111210]">{src.source.replace(/_/g, " ")}</td>
                            <td className="py-2 text-right tabular-nums font-medium text-[#4B4D46]">
                              {src.count}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>

              <div className="bg-white border border-[#E7E5DE] rounded overflow-hidden">
                <div className="px-5 py-3 border-b border-[#E7E5DE]">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#111210]">
                    Qualification Breakdown
                  </h3>
                </div>
                <div className="p-4">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {data.funnel.leadsByQualification.map((q: any) => (
                      <div key={q.status} className="bg-[#FAF9F5] border border-[#E7E5DE] rounded p-2.5 text-center">
                        <div className="text-[11px] text-[#63655D] truncate">{q.status}</div>
                        <div className="text-lg font-medium text-[#111210] mt-0.5 tabular-nums">{q.count}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Bookings & Deals by Project */}
          <div className="bg-white border border-[#E7E5DE] rounded overflow-hidden">
            <div className="px-5 py-3 border-b border-[#E7E5DE]">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#111210]">
                Bookings & Deal Velocity by Project
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF9F5] text-[#4B4D46] font-medium border-b border-[#E7E5DE]">
                  <tr>
                    <th className="py-2.5 px-4 font-medium">Project Name</th>
                    <th className="py-2.5 px-4 font-medium">Code</th>
                    <th className="py-2.5 px-4 font-medium text-right">Active Deals</th>
                    <th className="py-2.5 px-4 font-medium text-right">Booked / Closed</th>
                    <th className="py-2.5 px-4 font-medium text-right">Booked Volume</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E7E5DE]">
                  {data.bookings.byProject.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-xs text-[#63655D]">
                        No deals recorded for selected project or timeframe.
                      </td>
                    </tr>
                  ) : (
                    data.bookings.byProject.map((bp: any) => (
                      <tr key={bp.projectName} className="hover:bg-[#FAF9F5]">
                        <td className="py-3 px-4 font-medium text-[#111210]">{bp.projectName}</td>
                        <td className="py-3 px-4 text-[#63655D]">{bp.projectCode}</td>
                        <td className="py-3 px-4 text-right tabular-nums text-[#4B4D46]">{bp.totalDeals}</td>
                        <td className="py-3 px-4 text-right tabular-nums font-medium text-[#405B48]">
                          {bp.bookedCount}
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums text-[#111210]">
                          {formatCurrency(bp.totalVolume)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Section 3: Expenses by Category and Project */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white border border-[#E7E5DE] rounded overflow-hidden">
              <div className="px-5 py-3 border-b border-[#E7E5DE]">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#111210]">
                  Expenses by Category
                </h3>
              </div>
              <div className="p-4">
                {data.expenses.byCategory.length === 0 ? (
                  <div className="py-6 text-center text-xs text-[#63655D]">No expenses recorded.</div>
                ) : (
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-[#E7E5DE] text-[#4B4D46] text-left">
                        <th className="pb-2 font-medium">Category</th>
                        <th className="pb-2 font-medium text-right">Transactions</th>
                        <th className="pb-2 font-medium text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E7E5DE]">
                      {data.expenses.byCategory.map((ec: any) => (
                        <tr key={ec.category} className="hover:bg-[#FAF9F5]">
                          <td className="py-2.5 font-medium text-[#111210]">{ec.category}</td>
                          <td className="py-2.5 text-right tabular-nums text-[#4B4D46]">{ec.count}</td>
                          <td className="py-2.5 text-right tabular-nums text-[#A5423B] font-medium">
                            {formatCurrency(ec.totalAmount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>

            <div className="bg-white border border-[#E7E5DE] rounded overflow-hidden">
              <div className="px-5 py-3 border-b border-[#E7E5DE]">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#111210]">
                  Expenses Allocated by Project
                </h3>
              </div>
              <div className="p-4">
                {data.expenses.byProject.length === 0 ? (
                  <div className="py-6 text-center text-xs text-[#63655D]">No project-allocated expenses.</div>
                ) : (
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-[#E7E5DE] text-[#4B4D46] text-left">
                        <th className="pb-2 font-medium">Project</th>
                        <th className="pb-2 font-medium text-right">Entries</th>
                        <th className="pb-2 font-medium text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E7E5DE]">
                      {data.expenses.byProject.map((ep: any) => (
                        <tr key={ep.projectName} className="hover:bg-[#FAF9F5]">
                          <td className="py-2.5 font-medium text-[#111210]">{ep.projectName}</td>
                          <td className="py-2.5 text-right tabular-nums text-[#4B4D46]">{ep.count}</td>
                          <td className="py-2.5 text-right tabular-nums text-[#A5423B] font-medium">
                            {formatCurrency(ep.totalAmount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </div>

          {/* Section 4: Staff Workload & Activity */}
          <div className="bg-white border border-[#E7E5DE] rounded overflow-hidden">
            <div className="px-5 py-3 border-b border-[#E7E5DE]">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#111210]">
                Staff Activity & Assigned Workload
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF9F5] text-[#4B4D46] font-medium border-b border-[#E7E5DE]">
                  <tr>
                    <th className="py-2.5 px-4 font-medium">Staff Member</th>
                    <th className="py-2.5 px-4 font-medium">Role</th>
                    <th className="py-2.5 px-4 font-medium text-right">Assigned Leads</th>
                    <th className="py-2.5 px-4 font-medium text-right">Follow-ups</th>
                    <th className="py-2.5 px-4 font-medium text-right">Calls Logged</th>
                    <th className="py-2.5 px-4 font-medium text-right">Site Visits</th>
                    <th className="py-2.5 px-4 font-medium text-right">Active Deals</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E7E5DE]">
                  {data.staffWorkload.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-6 text-center text-xs text-[#63655D]">
                        No staff activity metrics available.
                      </td>
                    </tr>
                  ) : (
                    data.staffWorkload.map((sw: any) => (
                      <tr key={sw.id} className="hover:bg-[#FAF9F5]">
                        <td className="py-3 px-4 font-medium text-[#111210]">{sw.name}</td>
                        <td className="py-3 px-4 text-[#63655D]">{sw.role.replace(/_/g, " ")}</td>
                        <td className="py-3 px-4 text-right tabular-nums text-[#4B4D46]">{sw.assignedLeadsCount}</td>
                        <td className="py-3 px-4 text-right tabular-nums text-[#4B4D46]">{sw.assignedFollowUpsCount}</td>
                        <td className="py-3 px-4 text-right tabular-nums text-[#4B4D46]">{sw.loggedCallsCount}</td>
                        <td className="py-3 px-4 text-right tabular-nums text-[#4B4D46]">{sw.scheduledVisitsCount}</td>
                        <td className="py-3 px-4 text-right tabular-nums text-[#405B48] font-medium">{sw.activeDealsCount}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
