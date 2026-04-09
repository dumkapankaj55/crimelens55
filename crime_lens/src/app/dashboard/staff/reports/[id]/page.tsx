"use client";

import { useSession } from "next-auth/react";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { FeedbackList } from "@/components/feedback/FeedbackList";
import { ReportStatus, ReportType } from "@/lib/db";

type AssignmentUser = { id: number; name: string; email: string; role: string };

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

export default function StaffReportDetailPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const { data: session, status } = useSession();
  const reportId = Array.isArray(params?.id) ? params?.id[0] : params?.id;

  const [report, setReport] = useState<ReportDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [showStatusDialog, setShowStatusDialog] = useState({ show: false, newStatus: null as ReportStatus | null });
  const [latestSentiment, setLatestSentiment] = useState<string | null>(null);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/signin");
    } else if (status === "authenticated" && session?.user?.role !== "DEPARTMENT_STAFF") {
      router.push("/dashboard");
    }
  }, [status, session, router]);

  useEffect(() => {
    if (status === "authenticated" && session?.user?.role === "DEPARTMENT_STAFF" && reportId) {
      fetchReport();
    }
  }, [status, reportId, session]);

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
      try {
        const f = await fetch(`/api/feedback?reportId=${encodeURIComponent(data.reportId)}`);
        if (f.ok) {
          const list = await f.json();
          const latest = Array.isArray(list) && list.length ? list[0] : null;
          setLatestSentiment(latest?.sentimentLabel ?? null);
        } else {
          setLatestSentiment(null);
        }
      } catch {
        setLatestSentiment(null);
      }
    } catch (err: any) {
      setError(err.message || "Unable to fetch report");
      setReport(null);
    } finally {
      setIsLoading(false);
    }
  };

  const role = (session?.user as any)?.role;
  const canUpdateStatus = useMemo(() => role === "DEPARTMENT_STAFF", [role]);

  const handleStatusUpdate = (newStatus: ReportStatus) => {
    if (!report || updatingStatus || report.status === newStatus) return;
    setShowStatusDialog({ show: true, newStatus });
  };

  const confirmStatusUpdate = async () => {
    if (!report || !showStatusDialog.newStatus) return;
    try {
      setUpdatingStatus(true);
      const res = await fetch(`/api/reports/${report.reportId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: showStatusDialog.newStatus }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.error || "Failed to update status");
      }
      await fetchReport();
    } finally {
      setUpdatingStatus(false);
      setShowStatusDialog({ show: false, newStatus: null });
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
        <button type="button" onClick={() => router.back()} className="px-4 py-2 rounded-lg border border-border bg-card hover:bg-card/70 transition">Go Back</button>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground mb-1">Report #{report.reportId}</p>
          <h1 className="text-3xl font-bold text-foreground">{report.title}</h1>
        </div>
        <div className="flex items-center gap-3">
          {latestSentiment && (
            <span className={`px-3 py-1 rounded-full text-xs font-medium ${
              latestSentiment === 'POSITIVE' ? 'bg-green-500/10 text-green-500 border border-green-500/20' :
              latestSentiment === 'NEGATIVE' ? 'bg-red-500/10 text-red-500 border border-red-500/20' :
              'bg-blue-500/10 text-blue-500 border border-blue-500/20'
            }`}>
              {String(latestSentiment).toLowerCase()}
            </span>
          )}
          <button type="button" onClick={() => router.back()} className="px-4 py-2 rounded-lg border border-border bg-background hover:bg-background/60 transition">Back</button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-card border border-border rounded-xl p-4">
          <p className="text-xs text-muted-foreground">Status</p>
          <div className={`inline-flex mt-2 px-3 py-1 rounded-full text-xs font-medium ${getStatusBadge(report.status)}`}>{report.status.replace("_", " ")}</div>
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
        {report.description && <p className="text-muted-foreground leading-relaxed">{report.description}</p>}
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
            <img src={report.image} alt="Report attachment" className="rounded-xl border border-border max-h-[360px] w-full object-cover" />
          </div>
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
                className={`px-4 py-2 rounded-lg border text-sm transition-all ${report.status === statusOption ? "bg-blue-600 text-white border-blue-600" : "bg-background text-foreground border-border hover:border-blue-500"} ${updatingStatus ? "opacity-50 cursor-not-allowed" : ""}`}
              >
                {statusOption.replace("_", " ")}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex justify-between items-center text-sm text-muted-foreground">
        <Link href="/dashboard" className="hover:text-foreground transition-colors">← Back to Dashboard</Link>
        <span>ID: {report.id}</span>
      </div>

      <div className="bg-card border border-border rounded-xl p-6">
        <FeedbackList reportId={report.reportId} />
      </div>
    </div>
  );
}