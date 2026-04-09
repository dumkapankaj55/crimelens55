import { ReportWizard } from "../../../components/report/ReportWizard"
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

export default function SubmitReport(){

    return (
        <div className="relative min-h-screen bg-background selection:bg-primary/10 overflow-hidden">
            {/* gradient background */}

            <div className="fixed inset-0 -z-10 min-h-screen">
                <div className="absolute inset-0 h-full bg-[radial-gradient(900px_500px_at_20%_10%,rgba(99,102,241,0.10),transparent_60%)]" />
                <div className="absolute inset-0 h-full bg-[radial-gradient(700px_400px_at_80%_20%,rgba(56,189,248,0.08),transparent_65%)]" />
            </div>
            
            <main className="relative px-6 pt-32">
                <div className="mx-auto max-w-3xl ">
                    <div className="flex flex-col items-center text-center">
                        <div className="inline-flex h-9 items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-4 text-sm text-primary">
                            <svg
                                className="h-4 w-4"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                            >
                                <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                                />
                            </svg>
                            Private, encrypted channel
                        </div>


                        <h1 className="mt-8 bg-gradient-to-b from-foreground to-foreground/70 bg-clip-text text-5xl font-bold tracking-tight text-transparent ">
                            Submit your report 
                        </h1>
                        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground">
                        Your safety is our priority. All submissions are encrypted and anonymized.
                        </p>
                    </div>

                    <div className="mt-16 bg-card/90 backdrop-blur rounded-2xl border border-border p-6 shadow-xl ">


                    {/* report wizard */}

                    <ReportWizard/>
                    </div>
                </div>
            </main>

        </div>
    )

}