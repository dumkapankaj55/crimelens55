'use client'

import { ClientReferenceManifestPlugin } from "next/dist/build/webpack/plugins/flight-manifest-plugin"
import { ReportTracker } from "../../../components/report/ReportTracker"

export default function TrackReportPage(){
    return (
        
        <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-background text-foreground">
            <div className="container mx-auto px-4 sm:px-6 lg:px-8 flex justify-center">
                <div className="w-full max-w-5xl">
                    
                    <div className="bg-card/90 backdrop-blur rounded-2xl border border-border p-6 shadow-xl">
                        {/* {report tracker} */}
                        <ReportTracker/>
                    </div>
                </div>
            </div>
        </div>
    )
}