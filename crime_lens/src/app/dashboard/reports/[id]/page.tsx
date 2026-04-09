"use client";

import { useSession } from "next-auth/react";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ReportStatus, ReportType } from "@/lib/db";

type AssignmentUser = {
  id: number;
  name: string;
  email: string;
  role: string;
};

type ReportDetail = {
  id: string;
  reportId: string;
  title: string;
  description?: string;
  type: ReportType;
  specificType?: string;
  status: ReportStatus;
  location?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  reporterName?: string | null;
  reporterEmail?: string | null;
  reporterPhone?: string | null;
  reporterUserId?: number | null;
  departmentId?: number | null;
  departmentName?: string | null;
  image?: string | null;
  createdAt: string;
  updatedAt: string;
  assignments?: AssignmentUser[];
};

const STATUS_OPTIONS: ReportStatus[] = ["PENDING", "IN_PROGRESS", "RESOLVED", "DISMISSED"];

export default function ReportDetailPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const { data: session, status } = useSession();
  const reportId = Array.isArray(params?.id) ? params?.id[0] : params?.id;

  const [report, setReport] = useState<ReportDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [showStatusDialog, setShowStatusDialog] = useState({
    show: false,
    newStatus: null as ReportStatus | null
  });
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [staffOptions, setStaffOptions] = useState<AssignmentUser[]>([]);
  const [selectedStaff, setSelectedStaff] = useState<number[]>([]);
  const [isStaffLoading, setIsStaffLoading] = useState(false);
  const [isAssigningStaff, setIsAssigningStaff] = useState(false);
  const [assignmentError, setAssignmentError] = useState<string | null>(null);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/signin");
    }
  }, [status, router]);

  useEffect(() => {
    if (status === "authenticated" && reportId) {
      fetchReport();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, reportId]);

  const fetchReport = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const res = await fetch(`/api/reports/${reportId}`);
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.error || "Failed to load report");
      }
      const data = (await res.json()) as ReportDetail;
      setReport(data);
    } catch (err: any) {
      console.error("Failed to fetch report", err);
      setError(err.message || "Unable to fetch report");
      setReport(null);
    } finally {
      setIsLoading(false);
    }
  };

  const removeAssignee = async (userId: number) => {
    if (!report || !report.assignments) return;
    const remaining = report.assignments
      .map((assignee) => assignee.id)
      .filter((id) => id !== userId);

    try {
      const res = await fetch(`/api/reports/${report.reportId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userIds: remaining })
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.error || "Failed to remove assignment");
      }

      await fetchReport();
    } catch (err: any) {
      console.error("Failed to remove assignee", err);
    }
  };

  const role = (session?.user as any)?.role;
  const canUpdateStatus = useMemo(() => {
    if (!role) return false;
    if (role === "ADMIN") return true;
    return ["DEPARTMENT", "DEPARTMENT_HEAD", "DEPARTMENT_STAFF"].includes(role);
  }, [role]);

  const canAssignStaff = useMemo(() => {
    if (!role) return false;
    return ["ADMIN", "DEPARTMENT", "DEPARTMENT_HEAD"].includes(role);
  }, [role]);

  const handleStatusUpdate = async (newStatus: ReportStatus) => {
    if (!report || updatingStatus || report.status === newStatus) return;

    // Show confirmation dialog
    setShowStatusDialog({ show: true, newStatus });
  };

  const confirmStatusUpdate = async () => {
    if (!report || !showStatusDialog.newStatus) return;

    try {
      setUpdatingStatus(true);
      const res = await fetch(`/api/reports/${report.reportId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: showStatusDialog.newStatus, userId: session?.user?.id }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.error || "Failed to update status");
      }

      await fetchReport();
    } catch (err) {
      console.error("Failed to update status:", err);
    } finally {
      setUpdatingStatus(false);
      setShowStatusDialog({ show: false, newStatus: null });
    }
  };

  const openAssignModal = async () => {
    if (!report) return;
    setIsAssignModalOpen(true);
    setAssignmentError(null);
    setSelectedStaff(report.assignments?.map((a) => a.id) ?? []);

    setIsStaffLoading(true);
    try {
      const query = role === "ADMIN" && report.departmentId ? `?departmentId=${report.departmentId}` : "";
      const res = await fetch(`/api/users/department-staff${query}`);
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.error || "Failed to fetch staff");
      }
      const staff = (await res.json()) as AssignmentUser[];
      setStaffOptions(staff);
    } catch (err: any) {
      console.error("Failed to load staff", err);
      setAssignmentError(err.message || "Unable to load staff list");
      setStaffOptions([]);
    } finally {
      setIsStaffLoading(false);
    }
  };

  const closeAssignModal = () => {
    if (isAssigningStaff) return;
    setIsAssignModalOpen(false);
    setAssignmentError(null);
  };

  const toggleStaffSelection = (userId: number) => {
    setSelectedStaff((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  const handleAssignStaff = async () => {
    if (!report) return;

    try {
      setIsAssigningStaff(true);
      setAssignmentError(null);
      const res = await fetch(`/api/reports/${report.reportId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userIds: selectedStaff })
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.error || "Failed to save assignments");
      }

      await fetchReport();
      setIsAssignModalOpen(false);
    } catch (err: any) {
      console.error("Failed to assign staff", err);
      setAssignmentError(err.message || "Unable to assign staff");
    } finally {
      setIsAssigningStaff(false);
    }
  };

  const getStatusBadge = (status: ReportStatus) => {
    const map: Record<ReportStatus, string> = {
      PENDING: "bg-amber-500/10 text-amber-400 border border-amber-400/30",
      IN_PROGRESS: "bg-blue-500/10 text-blue-400 border border-blue-400/30",
      RESOLVED: "bg-green-500/10 text-green-400 border border-green-400/30",
      DISMISSED: "bg-neutral-500/10 text-neutral-400 border border-neutral-500/30",
    };
    return map[status];
  };

  // Status update confirmation dialog
  const StatusUpdateDialog = () => {
    if (!showStatusDialog.show || !showStatusDialog.newStatus) {
      return null;
    }

    const getStatusText = (status: ReportStatus) => {
      switch (status) {
        case 'RESOLVED': return 'Resolved';
        case 'DISMISSED': return 'Dismissed';
        case 'IN_PROGRESS': return 'In Progress';
        case 'PENDING': return 'Pending';
        default: return status;
      }
    };

    const getStatusColor = (status: ReportStatus) => {
      switch (status) {
        case 'RESOLVED': return 'text-green-400';
        case 'DISMISSED': return 'text-amber-400';
        case 'IN_PROGRESS': return 'text-blue-400';
        case 'PENDING': return 'text-amber-400';
        default: return 'text-neutral-400';
      }
    };

    const getButtonColor = (status: ReportStatus) => {
      switch (status) {
        case 'RESOLVED': return 'bg-green-600 hover:bg-green-700 text-white';
        case 'DISMISSED': return 'bg-amber-600 hover:bg-amber-700 text-white';
        case 'IN_PROGRESS': return 'bg-blue-600 hover:bg-blue-700 text-white';
        case 'PENDING': return 'bg-amber-600 hover:bg-amber-700 text-white';
        default: return 'bg-neutral-600 hover:bg-neutral-700 text-white';
      }
    };

    const statusText = getStatusText(showStatusDialog.newStatus);
    const isUpdating = updatingStatus;

    return (
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4"
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            setShowStatusDialog({ show: false, newStatus: null });
          }
        }}
      >
        <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6 max-w-md w-full animate-fade-in">
          <h3 className="text-xl font-semibold text-white mb-3">Confirm Status Update</h3>
          <p className="text-neutral-300 mb-6">
            Are you sure you want to mark this report as{' '}
            <span className={`font-medium ${getStatusColor(showStatusDialog.newStatus)}`}>
              {statusText}
            </span>?
            <span className="block mt-2 text-sm text-neutral-400">
              This action will be recorded and cannot be undone.
            </span>
          </p>
          <div className="flex justify-end gap-3 pt-2">
            <button
              onClick={() => setShowStatusDialog({ show: false, newStatus: null })}
              disabled={isUpdating}
              className="px-4 py-2 text-sm font-medium text-neutral-300 hover:text-white transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={confirmStatusUpdate}
              disabled={isUpdating}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${getButtonColor(showStatusDialog.newStatus)} ${isUpdating ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              {isUpdating ? 'Updating...' : `Mark as ${statusText}`}
            </button>
          </div>
        </div>
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] bg-black">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4 text-center p-8">
        <h1 className="text-2xl font-semibold text-foreground">Unable to load report</h1>
        <p className="text-muted-foreground max-w-md">{error ?? "This report either does not exist or you do not have permission to view it."}</p>
        <button
          type="button"
          onClick={() => router.back()}
          className="px-4 py-2 rounded-lg border border-border bg-card hover:bg-card/70 transition"
        >
          Go Back
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-6">
      <StatusUpdateDialog />
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground mb-1">Report #{report.reportId}</p>
          <h1 className="text-3xl font-bold text-foreground">{report.title}</h1>
        </div>
        <button
          type="button"
          onClick={() => router.back()}
          className="px-4 py-2 rounded-lg border border-border bg-background hover:bg-background/60 transition"
        >
          Back
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-card border border-border rounded-xl p-4">
          <p className="text-xs text-muted-foreground">Status</p>
          <div className={`inline-flex mt-2 px-3 py-1 rounded-full text-xs font-medium ${getStatusBadge(report.status)}`}>
            {report.status.replace("_", " ")}
          </div>
        </div>
        <div className="bg-card border border-border rounded-xl p-4">
          <p className="text-xs text-muted-foreground">Type</p>
          <p className="mt-2 text-foreground font-medium">{report.type.replace("_", " ")}</p>
          {report.specificType && <p className="text-sm text-muted-foreground">Specific: {report.specificType}</p>}
        </div>
        <div className="bg-card border border-border rounded-xl p-4">
          <p className="text-xs text-muted-foreground">Department</p>
          <p className="mt-2 text-foreground font-medium">{report.departmentName ?? "Unassigned"}</p>
        </div>
      </div>

      <div className="bg-card border border-border rounded-xl p-6 space-y-4">
        <h2 className="text-xl font-semibold text-foreground">Details</h2>
        {report.description && (
          <p className="text-muted-foreground leading-relaxed">{report.description}</p>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-muted-foreground">
          <div>
            <p className="font-medium text-foreground">Reported by</p>
            <p>{report.reporterName || "Anonymous"}</p>
            {report.reporterEmail && <p>{report.reporterEmail}</p>}
            {report.reporterPhone && <p>{report.reporterPhone}</p>}
          </div>
          <div>
            <p className="font-medium text-foreground">Location</p>
            <p>{report.location || "Not provided"}</p>
            <p className="text-xs text-muted-foreground mt-1">Created {new Date(report.createdAt).toLocaleString()}</p>
            <p className="text-xs text-muted-foreground">Updated {new Date(report.updatedAt).toLocaleString()}</p>
          </div>
        </div>
        {report.image && (
          <div className="pt-4">
            <img
              src={report.image}
              alt="Report attachment"
              className="rounded-xl border border-border max-h-[360px] w-full object-cover"
            />
          </div>
        )}
      </div>

      <div className="bg-card border border-border rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xl font-semibold text-foreground">Assignments</h3>
            <p className="text-sm text-muted-foreground">Manage staff responsible for this report.</p>
          </div>
          {canAssignStaff && (
            <button
              type="button"
              onClick={openAssignModal}
              className="px-4 py-2 rounded-lg bg-green-600 text-white text-sm font-medium hover:bg-green-700 transition"
            >
              Manage Assignments
            </button>
          )}
        </div>

        {report.assignments && report.assignments.length > 0 ? (
          <ul className="divide-y divide-border rounded-lg border border-border">
            {report.assignments.map((assignee) => (
              <li key={assignee.id} className="flex items-center justify-between px-4 py-3 gap-4">
                <div>
                  <p className="text-foreground font-medium">{assignee.name}</p>
                  <p className="text-sm text-muted-foreground">{assignee.email}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs uppercase tracking-wide text-muted-foreground">{assignee.role.replace('_', ' ')}</span>
                  {canAssignStaff && (
                    <button
                      type="button"
                      onClick={() => removeAssignee(assignee.id)}
                      className="text-xs text-red-400 hover:text-red-300 border border-red-500/50 px-2 py-1 rounded-md"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">No staff assigned yet.</p>
        )}
      </div>

      {canUpdateStatus && (
        <div className="bg-card border border-border rounded-xl p-6">
          <h3 className="text-lg font-semibold text-foreground mb-4">Update Status</h3>
          <div className="flex flex-wrap gap-3">
            {STATUS_OPTIONS.map((statusOption) => (
              <button
                key={statusOption}
                type="button"
                disabled={updatingStatus}
                onClick={() => handleStatusUpdate(statusOption)}
                className={`px-4 py-2 rounded-lg border text-sm transition-all ${report.status === statusOption
                  ? "bg-blue-600 text-white border-blue-600"
                  : "bg-background text-foreground border-border hover:border-blue-500"
                  } ${updatingStatus ? "opacity-50 cursor-not-allowed" : ""}`}
              >
                {statusOption.replace("_", " ")}
              </button>
            ))}
          </div>
          {updatingStatus && <p className="text-xs text-muted-foreground mt-3">Updating status...</p>}
        </div>
      )}

      <div className="flex justify-between items-center text-sm text-muted-foreground">
        <Link href="/dashboard" className="hover:text-foreground transition-colors">
          ← Back to Dashboard
        </Link>
        <span>ID: {report.id}</span>
      </div>

      {canAssignStaff && isAssignModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/60" onClick={closeAssignModal} />
          <div className="relative w-full max-w-lg mx-auto rounded-2xl bg-neutral-900 border border-neutral-800 p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-semibold text-white">Assign Staff</h3>
                <p className="text-sm text-neutral-400">Select department staff to assign to this report.</p>
              </div>
              <button
                type="button"
                onClick={closeAssignModal}
                className="text-neutral-400 hover:text-white"
                disabled={isAssigningStaff}
              >
                ✕
              </button>
            </div>

            {assignmentError && (
              <div className="text-sm text-red-400">{assignmentError}</div>
            )}

            <div className="max-h-72 overflow-y-auto space-y-3 pr-2">
              {isStaffLoading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="h-8 w-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : staffOptions.length > 0 ? (
                staffOptions.map((staff) => (
                  <label key={staff.id} className="flex items-center gap-3 p-3 rounded-lg border border-neutral-800 hover:border-neutral-600">
                    <input
                      type="checkbox"
                      checked={selectedStaff.includes(staff.id)}
                      onChange={() => toggleStaffSelection(staff.id)}
                      className="h-4 w-4 rounded border-neutral-700 bg-neutral-800 text-blue-600 focus:ring-blue-600"
                    />
                    <div>
                      <p className="text-white text-sm font-medium">{staff.name}</p>
                      <p className="text-xs text-neutral-400">{staff.email}</p>
                    </div>
                  </label>
                ))
              ) : (
                <p className="text-sm text-neutral-400">No staff members found for this department.</p>
              )}
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={closeAssignModal}
                className="px-4 py-2 text-sm font-medium text-neutral-300 hover:text-white bg-neutral-800 hover:bg-neutral-700 rounded-lg"
                disabled={isAssigningStaff}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleAssignStaff}
                disabled={isAssigningStaff}
                className={`px-4 py-2 text-sm font-medium text-white rounded-lg ${isAssigningStaff ? "bg-blue-600/50 cursor-not-allowed" : "bg-blue-600 hover:bg-blue-700"
                  }`}
              >
                {isAssigningStaff ? "Assigning..." : "Assign Selected"}
              </button>
            </div>
            <p className="text-xs text-neutral-500 text-right">Selecting no staff will remove all assignments.</p>
          </div>
        </div>
      )}
    </div>
  );
}