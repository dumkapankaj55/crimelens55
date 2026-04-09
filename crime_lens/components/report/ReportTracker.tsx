'use client';
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Loader } from "lucide-react";

interface ReportDetails {
    id: string;
    reportId: string;
    status: string;
    createdAt: string;
    title: string;
    description: string;
    location?: string;
}

export function ReportTracker() {
    const [reportId, setReportId] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [reportDetails, setReportDetails] = useState<ReportDetails | null>(
        null
    );
    const router = useRouter();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");
        setReportDetails(null);
        setLoading(true);

        if (!reportId.trim()) {
            setError("Please enter a report ID");
            setLoading(false);
            return;
        }

        try {
            const response = await fetch(`/api/reports/${reportId}/details`);
            if (!response.ok) {
                throw new Error("Report not found");
            }
            const data = await response.json();
            setReportDetails(data);
        } catch (err) {
            setError("Unable to find report. Please check the ID and try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="w-full">
            {/* Header Section */}
            <div className="text-center mb-8">
                <div className="inline-flex h-9 items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-4 text-sm text-primary">
                    <Search className="w-4 h-4" />
                    Track Your Report Status
                </div>
                <h1 className="mt-6 bg-gradient-to-b from-foreground to-foreground/70 bg-clip-text text-4xl font-bold tracking-tight text-transparent">
                    Track Your Report
                    <span className="block bg-gradient-to-r from-primary to-sky-400 bg-clip-text text-transparent">
                        Stay Informed
                    </span>
                </h1>
                <p className="mt-4 text-muted-foreground max-w-xl mx-auto">
                    Enter your report ID to check the current status and updates
                </p>
            </div>

            {/* Dynamic Layout Container */}
            <div className="flex justify-center">
                <div
                    className={`transition-all duration-300 ease-in-out 
          ${reportDetails
                            ? "w-full grid md:grid-cols-2 gap-8"
                            : "max-w-lg w-full"
                        }`}
                >
                    {/* Form Section */}
                    <div
                        className={`bg-card/90 backdrop-blur-xl rounded-2xl border 
            border-border p-6 w-full transition-all duration-300
            ${reportDetails ? "" : "mx-auto"}`}
                    >
                        <form onSubmit={handleSubmit} className="space-y-6">
                            <div className="relative">
                                <label
                                    htmlFor="reportId"
                                    className="block text-sm font-medium mb-2 text-foreground"
                                >
                                    Report ID
                                </label>
                                <input
                                    type="text"
                                    id="reportId"
                                    value={reportId}
                                    onChange={(e) => setReportId(e.target.value)}
                                    className="w-full px-4 py-3 bg-background border border-border rounded-xl
                           text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 
                           focus:ring-primary/30 focus:border-primary/30 transition-all"
                                    placeholder="Enter your report ID"
                                    disabled={loading}
                                />
                            </div>

                            {error && (
                                <div className="flex items-center gap-2 text-destructive text-sm bg-destructive/10 p-4 rounded-xl border border-destructive/20">
                                    <svg
                                        className="h-5 w-5 flex-shrink-0"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        stroke="currentColor"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                                        />
                                    </svg>
                                    {error}
                                </div>
                            )}

                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full bg-gradient-to-r from-primary to-sky-500 
                         text-primary-foreground py-3 px-4 rounded-xl hover:opacity-90 
                         transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed
                         flex items-center justify-center space-x-2"
                            >
                                {loading ? (
                                    <Loader className="w-5 h-5 animate-spin" />
                                ) : (
                                    <Search className="w-5 h-5" />
                                )}
                                <span>{loading ? "Searching..." : "Track Report"}</span>
                            </button>
                        </form>
                    </div>

                    {/* Results Section */}
                    <div
                        className={`transition-all duration-300 
            ${reportDetails
                                ? "opacity-100 translate-x-0"
                                : "opacity-0 translate-x-8 absolute"
                            }`}
                    >
                        {reportDetails && (
                            <div className="rounded-xl border border-border bg-card/90 backdrop-blur-xl p-6 h-full">
                                <h2 className="text-xl font-semibold text-foreground flex items-center gap-2 mb-6">
                                    <div className="h-2 w-2 rounded-full bg-primary" />
                                    Report Details
                                </h2>

                                <div className="grid gap-4">
                                    <div className="flex justify-between items-center p-3 rounded-lg bg-accent/10">
                                        <span className="text-muted-foreground">Status</span>
                                        <span
                                            className={`font-medium ${getStatusColor(
                                                reportDetails.status
                                            )} 
                        px-3 py-1 rounded-full bg-accent/10`}
                                        >
                                            {reportDetails.status.toUpperCase()}
                                        </span>
                                    </div>

                                    <div className="flex justify-between items-center p-3 rounded-lg bg-accent/10">
                                        <span className="text-muted-foreground">Report ID</span>
                                        <span className="text-foreground font-mono">
                                            {reportDetails.reportId || reportDetails.id}
                                        </span>
                                    </div>

                                    <div className="flex justify-between items-center p-3 rounded-lg bg-accent/10">
                                        <span className="text-muted-foreground">Submitted On</span>
                                        <span className="text-foreground">
                                            {new Date(reportDetails.createdAt).toLocaleDateString(
                                                undefined,
                                                {
                                                    year: "numeric",
                                                    month: "long",
                                                    day: "numeric",
                                                }
                                            )}
                                        </span>
                                    </div>

                                    <div className="p-3 rounded-lg bg-accent/10 space-y-1.5">
                                        <span className="text-muted-foreground text-sm">Title</span>
                                        <span className="text-foreground block font-medium">
                                            {reportDetails.title}
                                        </span>
                                    </div>

                                    {reportDetails.location && (
                                        <div className="p-3 rounded-lg bg-accent/10 space-y-1.5">
                                            <span className="text-muted-foreground text-sm">Location</span>
                                            <span className="text-foreground block font-medium">
                                                {reportDetails.location}
                                            </span>
                                        </div>
                                    )}

                                    <div className="p-3 rounded-lg bg-accent/10 space-y-1.5">
                                        <span className="text-muted-foreground text-sm">Description</span>
                                        <p className="text-foreground text-sm leading-relaxed">
                                            {reportDetails.description}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

function getStatusColor(status: string): string {
    const statusColors: Record<string, string> = {
        pending: "text-yellow-400",
        in_progress: "text-sky-400",
        resolved: "text-emerald-400",
        dismissed: "text-red-400",
    };
    return statusColors[status.toLowerCase()] || "text-white";
}
