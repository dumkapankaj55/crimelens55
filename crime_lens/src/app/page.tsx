import Link from "next/link";

export default function Home() {
  return (
    <main className="relative px-6 pt-32 text-foreground">
      <div className="mx-auto max-w-5xl">
        {/* hero section */}
        <div className="flex flex-col items-center text-center">
          <div className="inline-flex h-9 items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-4 text-sm text-primary">
            <svg
              className="h-4 w-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
              />
            </svg>
            Private, encrypted reporting
          </div>

          <h1 className="mt-8 bg-gradient-to-b from-foreground to-foreground/70 bg-clip-text text-6xl font-bold tracking-tight text-transparent sm:text-7xl">
            Speak Up. Stay Safe.
            <span className="block bg-gradient-to-r from-primary via-sky-400 to-violet-400 bg-clip-text text-transparent">
              Anonymous by design.
            </span>
          </h1>

          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground">
            Make your community safer without compromising your identity. Our
            advanced encryption keeps you in control while your report reaches the right hands.
          </p>

          <div className="mt-10 flex flex-col sm:flex-row gap-4">
            <Link href="/submit-report?anonymous=0">
              <button className="group relative flex h-12 items-center justify-center gap-2 rounded-xl bg-card ring-1 ring-border px-8 text-sm font-medium text-foreground transition-all hover:bg-accent">
                Submit a report
                <svg
                  className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 12h14M12 5l7 7-7 7"
                  />
                </svg>
              </button>
            </Link>

            <Link href="/submit-report?anonymous=1">
              <button className="group relative flex h-12 items-center justify-center gap-2 rounded-xl bg-primary px-8 text-sm font-medium text-primary-foreground transition-all hover:opacity-90">
                Report anonymously
                <svg
                  className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 12h14M12 5l7 7-7 7"
                  />
                </svg>
              </button>
            </Link>

            {/* <Link href="/how-it-works">
              <button className="flex h-12 items-center justify-center gap-2 rounded-xl bg-white/5 px-8 text-sm font-medium text-white ring-1 ring-inset ring-white/10 transition-all hover:bg-white/10">
                How it Works
              </button>
            </Link> */}
          </div>
        </div>

        {/* Features Grid */}
        <div className="mt-40 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              title: "Global access",
              description:
                "Securely submit from any device, anywhere. No apps, no accounts required to start.",
              icon: (
                <svg className="h-6 w-6 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10V3L4 14h7v7l9-11h-7z"/>
</svg>

              ),
            },
            {
              title: "Real-time processing",
              description:
                "Instant verification and secure routing so your report moves fast.",
              icon: (
                <svg
                  className="h-6 w-6 text-primary"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13 10V3L4 14h7v7l9-11h-7z"
                  />
                </svg>
              ),
            },
            {
              title: "Secure communication",
              description: "Two-way anonymous follow‑ups with authorized responders.",
              icon: (
                <svg
                  className="h-6 w-6 text-primary"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                  />
                </svg>
              ),
            },
          ].map((feature, i) => (
            <div
              key={i}
              className="group relative overflow-hidden rounded-2xl bg-card border border-border p-8 transition-all hover:bg-accent/50"
            >
              <div className="relative">
                <div className="mb-5 inline-flex rounded-xl bg-primary/10 p-3">
                  {feature.icon}
                </div>
                <h3 className="mb-3 text-lg font-medium text-foreground">
                  {feature.title}
                </h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {feature.description}
                </p>
              </div>
              <div className="absolute inset-0 bg-gradient-to-b from-primary/10 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
            </div>
          ))}
        </div>

        {/* Stats Section */}
        <div className="mt-40 rounded-2xl bg-card border border-border p-8">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-8">
            {[
              { value: "100K+", label: "Reports filed" },
              { value: "100%", label: "Anonymity rate" },
              { value: "24/7", label: "Support available" },
            ].map((stat, i) => (
              <div key={i} className="text-center">
                <div className="text-3xl font-bold text-foreground">
                  {stat.value}
                </div>
                <div className="mt-1 text-sm text-muted-foreground">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Trust Badge */}
        <div className="mt-40 mb-20 flex justify-center">
          <div className="inline-flex items-center gap-3 rounded-full bg-card border border-border px-5 py-2 text-sm text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Trusted by agencies nationwide
          </div>
        </div>
      </div>
    </main>
  );
}

