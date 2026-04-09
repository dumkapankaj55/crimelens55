'use client'

import { useState } from "react"
import { ReportForm } from "./ReportForm";
// from 1 Reoprt form
// form 2  TO see the Report sumbitted 
import { ReportSubmitted } from "./ReportFormCompleted";

export function ReportWizard(){
    const [currentStep,setCurrentStep] = useState(1);
    const [ reportData,setReportData] = useState<any>(null);

    const handleStepComplete = async (data:any)=>{
        setReportData({...reportData,...data});

        if (currentStep == 3 ){
            return;
        } 
        setCurrentStep((prev)=>prev+1);
    }
    return(
        <div className="rounded-2xl bg-card/90 backdrop-blur border border-border p-8 shadow-xl">
            {currentStep==1 &&<ReportForm onComplete={handleStepComplete}/> }
            {currentStep==2 &&(
        <ReportSubmitted data={reportData} onComplete={handleStepComplete} />
      )}
        </div>
    )
}
