"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

import type { ReportStatus, ReportType } from "@/lib/db";

interface Report {
    id: string;
    reportId: string;
    title: string;
    description?: string;
    status: ReportStatus;
    type: ReportType;
    createdAt: string;
    departmentName?: string | null;
    location?: string | null;
    reporterName?: string | null;
    reporterEmail?: string | null;
    reporterPhone?: string | null;
    isAnonymous?: boolean;
    image?: string | null;
}

const STATUS_OPTIONS: ReportStatus[] = ["PENDING", "IN_PROGRESS", "RESOLVED", "DISMISSED"];
const TYPE_OPTIONS: ReportType[] = ["EMERGENCY", "NON_EMERGENCY"];

export default function StaffDashboard() {
    const { data: session, status } = useSession();
    const router = useRouter();

    const [reports, setReports] = useState<Report[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [statusFilter, setStatusFilter] = useState<ReportStatus | "ALL">("ALL");
    const [typeFilter, setTypeFilter] = useState<ReportType | "ALL">("ALL");
    const [sentiments, setSentiments] = useState<Record<string, string | null>>({});

    const role = (session?.user as any)?.role;
    const departmentName = (session?.user as any)?.department ?? null;

    useEffect(() => {
        if (status === "unauthenticated") {
            router.push("/auth/signin");
            return;
        }

        if (status === "authenticated") {
            if (role !== "DEPARTMENT_STAFF") {
                router.push("/dashboard");
                return;
            }
            fetchReports();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [status, role, statusFilter, typeFilter]);

    const fetchReports = async () => {
        try {
            setIsLoading(true);
            const params = new URLSearchParams();
            params.append("assigned", "true");
            if (statusFilter !== "ALL") params.append("status", statusFilter);
            if (typeFilter !== "ALL") params.append("type", typeFilter);

            const res = await fetch(`/api/reports?${params.toString()}`, {
                headers: { "Content-Type": "application/json" },
                cache: "no-store",
            });

            if (!res.ok) {
                console.error("Failed to load assigned reports");
                setReports([]);
                return;
            }

            const data = await res.json();
            setReports(Array.isArray(data) ? data : []);
            try {
                const entries = await Promise.all(
                    (Array.isArray(data) ? data : []).map(async (r: any) => {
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
        } catch (error) {
            console.error("Error fetching assigned reports", error);
            setReports([]);
        } finally {
            setIsLoading(false);
        }
    };

    const metrics = useMemo(() => {
        const total = reports.length;
        const pending = reports.filter((report) => report.status === "PENDING").length;
        const inProgress = reports.filter((report) => report.status === "IN_PROGRESS").length;
        const resolved = reports.filter((report) => report.status === "RESOLVED").length;

        return { total, pending, inProgress, resolved };
    }, [reports]);

    const getStatusColor = (status: ReportStatus) => {
        const map: Record<ReportStatus, string> = {
            PENDING: "bg-amber-500/10 text-amber-400 border border-amber-500/20",
            IN_PROGRESS: "bg-blue-500/10 text-blue-400 border border-blue-500/20",
            RESOLVED: "bg-green-500/10 text-green-400 border border-green-500/20",
            DISMISSED: "bg-neutral-500/10 text-neutral-400 border border-neutral-500/20",
        };

        return map[status];
    };

    const getTypeColor = (type: ReportType) =>
        type === "EMERGENCY"
            ? "bg-red-500/10 text-red-400 border border-red-500/20"
            : "bg-orange-500/10 text-orange-300 border border-orange-500/20";

    if (status === "loading" || isLoading) {
        return (
            <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4">
                <div className="h-12 w-12 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                <p className="text-muted-foreground">Loading assigned reports...</p>
            </div>
        );
    }

    return (
        <div className="max-w-6xl mx-auto p-6 space-y-6">
            <div className="space-y-2">
                <h1 className="text-3xl font-semibold text-foreground">Assigned Reports</h1>
                <p className="text-sm text-muted-foreground">
                    {departmentName ? `${departmentName} Department` : "Department"} · {session?.user?.name}
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                {[{
                    label: "Total",
                    value: metrics.total,
                }, {
                    label: "Pending",
                    value: metrics.pending,
                }, {
                    label: "In Progress",
                    value: metrics.inProgress,
                }, {
                    label: "Resolved",
                    value: metrics.resolved,
                }].map((card) => (
                    <div key={card.label} className="border border-border bg-card rounded-xl p-4">
                        <p className="text-xs text-muted-foreground">{card.label}</p>
                        <p className="text-2xl font-semibold text-foreground">{card.value}</p>
                    </div>
                ))}
            </div>

            <div className="bg-card border border-border rounded-xl p-4 flex flex-wrap gap-4 items-center justify-between">
                <div className="flex gap-3 flex-wrap">
                    <select
                        value={typeFilter}
                        onChange={(event) => setTypeFilter(event.target.value as ReportType | "ALL")}
                        className="px-4 py-2 rounded-lg border border-border bg-background text-foreground"
                    >
                        <option value="ALL">All Types</option>
                        {TYPE_OPTIONS.map((type) => (
                            <option key={type} value={type}>
                                {type.replace("_", " ")}
                            </option>
                        ))}
                    </select>

                    <select
                        value={statusFilter}
                        onChange={(event) => setStatusFilter(event.target.value as ReportStatus | "ALL")}
                        className="px-4 py-2 rounded-lg border border-border bg-background text-foreground"
                    >
                        <option value="ALL">All Statuses</option>
                        {STATUS_OPTIONS.map((statusOption) => (
                            <option key={statusOption} value={statusOption}>
                                {statusOption.replace("_", " ")}
                            </option>
                        ))}
                    </select>
                </div>
                <p className="text-sm text-muted-foreground">
                    Showing {reports.length} {reports.length === 1 ? "report" : "reports"}
                </p>
            </div>

            <div className="grid gap-4">
                {reports.length === 0 ? (
                    <div className="text-center py-12 border border-dashed border-border rounded-xl">
                        <p className="text-lg font-medium text-foreground">No assigned reports</p>
                        <p className="text-sm text-muted-foreground">Once your department head assigns you, they will show up here.</p>
                    </div>
                ) : (
                    reports.map((report) => (
                        <div key={report.id} className="bg-neutral-900/50 backdrop-blur-sm rounded-xl p-6 border border-neutral-800 hover:border-neutral-700 transition-all">
                            <div className="flex justify-between items-start gap-6">
                                <div className="space-y-4 flex-1">
                                    <div className="flex items-center gap-3">
                                        <h2 className="text-lg font-medium text-neutral-200">{report.title}</h2>
                                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(report.status)}`}>
                                            {report.status.replace("_", " ")}
                                        </span>
                                        {sentiments[report.id] && (
                                            <span className={`ml-auto px-3 py-1 rounded-full text-xs font-medium ${sentiments[report.id] === 'POSITIVE' ? 'bg-green-500/10 text-green-500 border border-green-500/20' :
                                                    sentiments[report.id] === 'NEGATIVE' ? 'bg-red-500/10 text-red-500 border border-red-500/20' :
                                                        'bg-blue-500/10 text-blue-500 border border-blue-500/20'
                                                }`}>
                                                {String(sentiments[report.id]).toLowerCase()}
                                            </span>
                                        )}
                                        {report.departmentName && (
                                            <span className="px-3 py-1 rounded-full text-xs font-medium bg-purple-500/10 text-purple-300 border border-purple-500/20">
                                                {report.departmentName}
                                            </span>
                                        )}
                                    </div>

                                    <div className="space-y-1">
                                        <div className="flex items-center gap-2 text-sm">
                                            <span className="text-neutral-400">Reported by:</span>
                                            <span className="font-medium text-neutral-200">
                                                {report.isAnonymous ? 'Anonymous' : report.reporterName || 'Unknown'}
                                                {report.reporterEmail && !report.isAnonymous && ` (${report.reporterEmail})`}
                                            </span>
                                        </div>
                                        {!report.isAnonymous && report.reporterPhone && (
                                            <div className="flex items-center gap-2 text-sm">
                                                <span className="text-neutral-400">Phone:</span>
                                                <span className="text-neutral-300">
                                                    {report.reporterPhone}
                                                </span>
                                            </div>
                                        )}
                                    </div>

                                    {report.description && (
                                        <p className="text-neutral-400 text-sm">
                                            {report.description.length > 200
                                                ? `${report.description.substring(0, 200)}...`
                                                : report.description}
                                        </p>
                                    )}

                                    <div className="flex flex-wrap gap-6 text-sm text-neutral-500 pt-2">
                                        <span className="flex items-center gap-2">
                                            <div className="w-4 h-4 rounded-full bg-neutral-800 flex items-center justify-center">
                                                <div className="w-2 h-2 rounded-full bg-neutral-600"></div>
                                            </div>
                                            {report.type.replace('_', ' ')}
                                        </span>
                                        {report.location && (
                                            <span className="flex items-center gap-2">
                                                <div className="w-4 h-4 rounded-full bg-neutral-800 flex items-center justify-center">
                                                    <div className="w-2 h-2 rounded-full bg-neutral-600"></div>
                                                </div>
                                                {report.location}
                                            </span>
                                        )}
                                        <span className="flex items-center gap-2">
                                            <div className="w-4 h-4 rounded-full bg-neutral-800 flex items-center justify-center">
                                                <div className="w-2 h-2 rounded-full bg-neutral-600"></div>
                                            </div>
                                            {new Date(report.createdAt).toLocaleDateString()}
                                        </span>
                                    </div>

                                    {report.image && (
                                        <div className="mt-2">
                                            <img
                                                src={report.image}
                                                alt="Report"
                                                className="rounded-lg border border-neutral-800 max-w-md max-h-48 object-cover"
                                            />
                                        </div>
                                    )}
                                </div>

                                <div className="flex flex-col items-end gap-3 min-w-[220px]">
                                    <Link
                                        href={`/dashboard/staff/reports/${report.reportId}`}
                                        className="inline-flex flex-shrink-0 items-center px-3 py-1.5 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                                    >
                                        View Details
                                    </Link>
                                </div>
                            </div>
                            <div className="text-xs text-neutral-500 mt-auto pt-2 text-right">
                                ID: {report.reportId}
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
