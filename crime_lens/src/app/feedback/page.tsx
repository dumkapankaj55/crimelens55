"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";

export default function FeedbackPage() {
  const { status } = useSession();
  const [reportId, setReportId] = useState("");
  const [comment, setComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setError(null);

    if (!reportId.trim() || !comment.trim()) {
      setError("Report ID and feedback are required");
      return;
    }

    try {
      setIsSubmitting(true);

      const existsResp = await fetch(`/api/reports/${encodeURIComponent(reportId)}/details`);
      if (!existsResp.ok) {
        const err = await existsResp.json().catch(() => ({}));
        setError(err.error || "Report not found");
        setIsSubmitting(false);
        return;
      }

      const resp = await fetch(`/api/feedback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reportId, comment, isPublic: true }),
      });

      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        setError(data.error || "Failed to submit feedback");
      } else {
        setMessage("Feedback submitted successfully");
        setReportId("");
        setComment("");
      }
    } catch (err) {
      setError("Unexpected error. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-background text-foreground">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 flex justify-center">
        <div className="w-full max-w-2xl">
          <div className="mb-6 text-center">
            <h1 className="bg-gradient-to-b from-foreground to-foreground/70 bg-clip-text text-transparent text-3xl font-bold tracking-tight">
              Submit Feedback
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Provide feedback on a report by its reference ID
            </p>
          </div>

          <div className="bg-card/90 backdrop-blur rounded-2xl border border-border p-6 shadow-xl">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm mb-1">Report ID</label>
                <input
                  type="text"
                  value={reportId}
                  onChange={(e) => setReportId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:ring-2 focus:ring-primary/50 focus:outline-none"
                  placeholder="e.g. RPT-12345"
                />
              </div>
              <div>
                <label className="block text-sm mb-1">Feedback</label>
                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:ring-2 focus:ring-primary/50 focus:outline-none"
                  rows={4}
                  placeholder="Write your feedback"
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="text-xs text-muted-foreground">
                  {status === "authenticated" ? "Submitting as logged-in user" : "Submitting as anonymous"}
                </div>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center px-4 py-2 bg-primary hover:bg-primary/90 text-white rounded-lg transition-colors disabled:opacity-50"
                >
                  {isSubmitting ? "Submitting..." : "Submit"}
                </button>
              </div>

              {message && <div className="text-green-600 text-sm">{message}</div>}
              {error && <div className="text-red-600 text-sm">{error}</div>}
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}