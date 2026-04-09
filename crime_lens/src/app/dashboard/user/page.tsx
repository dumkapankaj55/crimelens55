"use client";

import { useSession, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ReportStatus, ReportType } from "@/lib/db";

// Define status and type options
const REPORT_STATUSES: ReportStatus[] = ["PENDING", "IN_PROGRESS", "RESOLVED", "DISMISSED"];
const REPORT_TYPES: ReportType[] = ["EMERGENCY", "NON_EMERGENCY"];

type Report = {
  id: string;
  reportId: string;
  type: ReportType;
  title: string;
  description: string;
  location?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  image?: string | null;
  status: ReportStatus;
  isAnonymous: boolean;
  reporterName?: string | null;
  reporterEmail?: string | null;
  reporterPhone?: string | null;
  createdAt: string;
  updatedAt: string;
  assignedTo?: string;
  department?: string;
};

export default function UserDashboard() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [reports, setReports] = useState<Report[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<'ALL' | Report['status']>('ALL');
  const [typeFilter, setTypeFilter] = useState<'ALL' | Report['type']>('ALL');
  const [showDeleteDialog, setShowDeleteDialog] = useState({
    show: false,
    reportId: null as string | null
  });
  const [deletingReport, setDeletingReport] = useState<string | null>(null);
  const [sentiments, setSentiments] = useState<Record<string, string | null>>({});

  useEffect(() => {
    if (status === "authenticated") {
      fetchUserReports();
    } else if (status === "unauthenticated") {
      router.push("/auth/signin");
    }
  }, [status, session]);

  const fetchUserReports = async () => {
    try {
      setIsLoading(true);
      const res = await fetch("/api/reports?mine=true");
      const data = await res.json();
      if (res.ok && Array.isArray(data)) {
        setReports(data);
        try {
          const entries = await Promise.all(
            data.map(async (r: any) => {
              const f = await fetch(`/api/feedback?reportId=${encodeURIComponent(r.reportId)}`);
              if (!f.ok) return [r.id, null] as [string, string | null];
              const list = await f.json();
              const latest = Array.isArray(list) && list.length ? list[0] : null;
              return [r.id, latest?.sentimentLabel ?? null] as [string, string | null];
            })
          );
          const map: Record<string, string | null> = {};
          entries.forEach(([id, label]) => { map[id] = label; });
          setSentiments(map);
        } catch (e) {
          console.error('Failed to load sentiments', e);
        }
      } else {
        setReports([]);
      }
    } catch (error) {
      console.error("Error fetching reports:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const deleteReport = async (reportId: string) => {
    setShowDeleteDialog({ show: true, reportId });
  };

  const confirmDelete = async () => {
    if (!showDeleteDialog.reportId) return;

    try {
      setDeletingReport(showDeleteDialog.reportId);
      const response = await fetch(`/api/reports/${showDeleteDialog.reportId}`, {
        method: "DELETE",
      });

      if (response.ok) {
        fetchUserReports();
      } else {
        const errorData = await response.json().catch(() => ({}));
        console.error('Delete failed:', response.status, errorData);
        alert(`Failed to delete report: ${errorData.error || 'Unknown error'}`);
      }
    } catch (error) {
      console.error("Error deleting report:", error);
      alert('Failed to delete report. Please try again.');
    } finally {
      setDeletingReport(null);
      setShowDeleteDialog({ show: false, reportId: null });
    }
  };

  const filteredReports = reports.filter((report) => {
    const statusMatch = filter === "ALL" || report.status === filter;
    const typeMatch = typeFilter === "ALL" || report.type === typeFilter;
    return statusMatch && typeMatch;
  });

  const getStatusColor = (status: ReportStatus) => {
    const colors = {
      PENDING: "bg-amber-500/10 text-amber-500 border border-amber-500/20",
      IN_PROGRESS: "bg-blue-500/10 text-blue-500 border border-blue-500/20",
      RESOLVED: "bg-green-500/10 text-green-500 border border-green-500/20",
      DISMISSED: "bg-neutral-500/10 text-neutral-400 border border-neutral-500/20",
    };
    return colors[status] || "";
  };

  // Delete confirmation dialog
  const DeleteConfirmationDialog = () => {
    if (!showDeleteDialog.show || !showDeleteDialog.reportId) {
      return null;
    }

    const isDeleting = deletingReport === showDeleteDialog.reportId;

    return (
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-sm isolate flex items-center justify-center z-50 p-4"
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            setShowDeleteDialog({ show: false, reportId: null });
          }
        }}
      >
        <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6 max-w-md w-full shadow-xl shadow-neutral-900/20">
          <h3 className="text-xl font-semibold text-white mb-3">Confirm Deletion</h3>
          <p className="text-neutral-300 mb-6">
            Are you sure you want to{' '}
            <span className="font-medium text-red-400">
              delete
            </span> this report?
            <span className="block mt-2 text-sm text-neutral-400">
              This action cannot be undone and will permanently remove the report from the system.
            </span>
          </p>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowDeleteDialog({ show: false, reportId: null })}
              disabled={isDeleting}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-neutral-700 hover:bg-neutral-600 text-white transition-colors disabled:opacity-50"
              style={{ backgroundColor: '#404040', color: '#ffffff' }}
            >
              Cancel
            </button>

            {/* FIXED DELETE BUTTON INSIDE DIALOG */}
            <button
              type="button"
              onClick={confirmDelete}
              disabled={isDeleting}
              className={`relative z-[60] px-4 py-2 text-sm font-medium rounded-lg !bg-red-600 hover:!bg-red-700 !text-white transition-colors shadow-lg shadow-red-600/40 ${isDeleting ? 'opacity-50 cursor-not-allowed' : ''}`}
              style={{ backgroundColor: '#dc2626', color: '#ffffff' }}
            >
              {isDeleting ? 'Deleting...' : 'Delete Report'}
            </button>
          </div>
        </div>
      </div >
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-black">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white p-8">
      <DeleteConfirmationDialog />
      <div className="max-w-7xl mx-auto">
        <div className="mb-8 flex flex-wrap gap-4 items-center justify-between">
          <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-blue-600 bg-clip-text text-transparent">
            My Reports
          </h1>
          <div className="flex items-center gap-4">
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value as ReportStatus | "ALL")}
              className="bg-neutral-900 border border-neutral-800 text-neutral-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500/20"
            >
              <option value="ALL">All Statuses</option>
              {REPORT_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status.replace("_", " ")}
                </option>
              ))}
            </select>
            <Link
              href="/submit-report"
              className="inline-flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
            >
              New Report
            </Link>
          </div>
        </div>

        <div className="grid gap-4">
          {filteredReports.map((report) => (
            <div
              key={report.id}
              className="bg-neutral-900/50 backdrop-blur-sm rounded-xl p-6 border border-neutral-800 hover:border-neutral-700 transition-all"
            >
              <div className="flex justify-between items-start gap-6">
                <div className="space-y-4 flex-1">
                  <div className="flex items-center gap-3">
                    <h2 className="text-lg font-medium text-neutral-200">
                      {report.title}
                    </h2>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(
                        report.status
                      )}`}
                    >
                      {report.status.replace("_", " ")}
                    </span>
                  </div>
                  <p className="text-neutral-400 text-sm">
                    {report.description}
                  </p>
                  <div className="flex flex-wrap gap-6 text-sm text-neutral-500">
                    <span className="flex items-center gap-2">
                      <div className="w-4 h-4 rounded-full bg-neutral-800 flex items-center justify-center">
                        <div className="w-2 h-2 rounded-full bg-neutral-600"></div>
                      </div>
                      {report.type}
                    </span>
                    <span className="flex items-center gap-2">
                      <div className="w-4 h-4 rounded-full bg-neutral-800 flex items-center justify-center">
                        <div className="w-2 h-2 rounded-full bg-neutral-600"></div>
                      </div>
                      {report.location || "N/A"}
                    </span>
                    <span className="flex items-center gap-2">
                      <div className="w-4 h-4 rounded-full bg-neutral-800 flex items-center justify-center">
                        <div className="w-2 h-2 rounded-full bg-neutral-600"></div>
                      </div>
                      {new Date(report.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  {report.image && (
                    <img
                      src={report.image}
                      alt="Report"
                      className="mt-4 rounded-lg border border-neutral-800 max-w-md"
                    />
                  )}
                </div>
                <div className="flex flex-col gap-3">
                  {sentiments[report.id] && (
                    <span className={`self-end px-3 py-1 rounded-full text-xs font-medium ${sentiments[report.id] === 'POSITIVE' ? 'bg-green-500/10 text-green-500 border border-green-500/20' :
                        sentiments[report.id] === 'NEGATIVE' ? 'bg-red-500/10 text-red-500 border border-red-500/20' :
                          'bg-blue-500/10 text-blue-500 border border-blue-500/20'
                      }`}>
                      {String(sentiments[report.id]).toLowerCase()}
                    </span>
                  )}

                  <div className="flex gap-2">
                    <Link
                      href={`/dashboard/user/reports/${report.reportId}`}
                      className="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-lg transition-colors text-center text-sm"
                    >
                      View Details
                    </Link>

                    {/* FIXED DELETE BUTTON */}
                    <button
                      type="button"
                      onClick={() => deleteReport(report.reportId)}
                      disabled={deletingReport === report.reportId}
                      className={`relative z-[5] !bg-red-600 !text-white !border-red-600 hover:!bg-red-500 px-3 py-2 rounded-lg transition-colors text-sm shadow-lg shadow-red-600/40 ${deletingReport === report.reportId ? 'opacity-50 cursor-not-allowed' : ''}`}
                      style={{ backgroundColor: '#dc2626', color: '#ffffff', borderColor: '#dc2626' }}
                    >
                      {deletingReport === report.reportId ? 'Deleting...' : 'Delete'}
                    </button>


                  </div>
                </div>
              </div>
              <div className="text-xs text-neutral-500 mt-auto pt-2 text-right">
                ID: {report.reportId}
              </div>
            </div>
          ))}

          {filteredReports.length === 0 && (
            <div className="text-center py-12 text-neutral-500 bg-neutral-900/50 rounded-xl border border-neutral-800">
              No reports found. Create your first report to get started.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
