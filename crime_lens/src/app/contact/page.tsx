"use client";

import React from "react";

type DepartmentContact = {
    name: string;
    role: string;
    phone: string;
    email?: string;
};

const DEPARTMENT_CONTACTS: DepartmentContact[] = [
    // Unified & core emergency
    {
        name: "Unified Emergency Helpline",
        role: "All emergencies (police, fire, ambulance)",
        phone: "112",
    },
    {
        name: "Police Control Room",
        role: "Emergency & crime reporting",
        phone: "100",
    },
    {
        name: "Fire & Emergency Services",
        role: "Fire outbreak & rescue",
        phone: "101",
    },
    {
        name: "Ambulance Services (Medical Emergency)",
        role: "Ambulance & urgent medical help",
        phone: "108",
    },

    // Women & children
    {
        name: "Women Helpline",
        role: "Women in distress (general)",
        phone: "181",
    },
    {
        name: "Women Police Helpline",
        role: "Women-specific police emergencies",
        phone: "1091",
    },
    {
        name: "Child Helpline",
        role: "Emergency support for children",
        phone: "1098",
    },

    // Cybercrime & fraud
    {
        name: "Cybercrime & Online Fraud Hotline",
        role: "Cybercrime, online financial fraud, UPI/OTP scams",
        phone: "1930",
    },
    {
        name: "Financial Fraud Helpline",
        role: "Banking & digital payment fraud reporting",
        phone: "155260",
    },

    // Health & mental health
    {
        name: "Health & Medical Help",
        role: "Non-emergency health advice & information",
        phone: "104",
    },
    {
        name: "AIDS Helpline",
        role: "Information & support related to HIV/AIDS",
        phone: "1097",
    },
    {
        name: "Mental Health Helpline",
        role: "Psychological support & counselling",
        phone: "14416",
    },
    {
        name: "Senior Citizen Helpline",
        role: "Support & assistance for senior citizens",
        phone: "14567",
    },

    // Utilities & disaster management
    {
        name: "Disaster Management Control Room",
        role: "Floods, landslides, natural disasters",
        phone: "1078",
    },
    {
        name: "Highway & Road Accident Helpline",
        role: "Major road accidents & emergencies",
        phone: "1073",
    },
    {
        name: "Electricity Complaints",
        role: "Power cuts, electrical hazards & complaints",
        phone: "1912",
    },
    {
        name: "Water Supply Complaints",
        role: "Water supply issues & pipeline leaks",
        phone: "1916",
    },
];

export default function ContactPage() {
    return (
        <div className="relative min-h-screen bg-background text-foreground selection:bg-primary/10">
            {/* Background gradients */}
            <div className="fixed inset-0 -z-10">
                <div className="absolute inset-0 h-full bg-[radial-gradient(900px_500px_at_20%_10%,rgba(99,102,241,0.10),transparent_60%)]" />
                <div className="absolute inset-0 h-full bg-[radial-gradient(700px_400px_at_80%_20%,rgba(56,189,248,0.08),transparent_65%)]" />
            </div>

            <main className="relative px-6 pt-24 pb-16">
                <div className="mx-auto max-w-4xl">
                    <div className="text-center">
                        <h1 className="bg-gradient-to-b from-foreground to-foreground/70 bg-clip-text text-4xl md:text-5xl font-bold tracking-tight text-transparent">
                            Contact & Helpline Directory
                        </h1>
                        <p className="mt-4 text-base md:text-lg text-muted-foreground max-w-2xl mx-auto">
                            Reach the right department quickly in case of emergencies or locality issues.
                            For life-threatening situations, always use the national emergency number <span className="font-semibold text-destructive">112</span> first.
                        </p>
                    </div>

                    <div className="mt-10 grid gap-6 md:grid-cols-2">
                        {DEPARTMENT_CONTACTS.map((dept) => (
                            <div
                                key={dept.name}
                                className="bg-card/90 backdrop-blur rounded-2xl border border-border p-5 md:p-6 shadow-sm hover:shadow-md transition-shadow flex flex-col gap-3"
                            >
                                <div>
                                    <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
                                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary text-sm font-bold">
                                            {dept.name.charAt(0)}
                                        </span>
                                        <span>{dept.name}</span>
                                    </h2>
                                    <p className="mt-1 text-sm text-muted-foreground">{dept.role}</p>
                                </div>

                                <div className="mt-2 flex flex-col gap-1 text-sm">
                                    <div className="inline-flex items-center gap-2">
                                        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-400 text-xs font-medium">
                                            +91
                                        </span>
                                        <span className="font-mono text-base text-foreground">{dept.phone}</span>
                                    </div>
                                    {dept.email && (
                                        <div className="inline-flex items-center gap-2 text-xs md:text-sm text-muted-foreground">
                                            <span className="font-medium">Email:</span>
                                            <span>{dept.email}</span>
                                        </div>
                                    )}
                                </div>

                                <div className="mt-3 flex flex-wrap gap-2 text-[11px] uppercase tracking-wide text-muted-foreground/80">
                                    <span className="rounded-full border border-border px-2 py-0.5 bg-background/40">
                                        Indian helpline
                                    </span>
                                    <span className="rounded-full border border-border px-2 py-0.5 bg-background/40">
                                        24x7 (subject to local availability)
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="mt-10 text-xs md:text-sm text-muted-foreground text-center md:text-left">
                        <p>
                            Numbers above follow Indian dialling format. Actual phone numbers may differ for your city.
                            please verify with official government sources for the most accurate contact details.
                        </p>
                    </div>
                </div>
            </main>
        </div>
    );
}
