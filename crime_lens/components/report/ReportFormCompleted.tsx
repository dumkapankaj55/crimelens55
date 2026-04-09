'use client'

interface ReportSubmittedProps{
    data:any;
    onComplete:(data:any)=>void;

}

export function ReportSubmitted({data}:ReportSubmittedProps){
    const reportId = data.reportId||'ERROR-ID-NOT-FOUND'
    return (
    <div className="text-center space-y-6">
        <div className="flex flex-col items-center">
            <div className="bg-emerald-500/10 rounded-full p-3">
          <svg
            className="w-16 h-16 text-emerald-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M5 13l4 4L19 7"
            />
          </svg>
        </div>
        <h3 className="mt-4 text-xl font-medium text-foreground">
          Report Successfully Submitted
        </h3>
        <p className="mt-2 text-sm text-muted-foreground">
          Your report has been securely transmitted to law enforcement
        </p>
      </div>

      <div className="bg-card/90 border border-border rounded-lg p-6 max-w-md mx-auto">
        <h4 className="text-foreground font-medium mb-2">Your Report ID</h4>
        <div className="bg-background rounded p-3 border border-border">
          <code className="text-primary">{reportId}</code>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          Save this ID to check your report status or communicate securely with
          law enforcement
        </p>
      </div>

      <div className="pt-4">
        <button
          onClick={() => (window.location.href = "/")}
          className="inline-flex items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
        >
          Return to Home
        </button>
      </div>
    </div>
    );
}