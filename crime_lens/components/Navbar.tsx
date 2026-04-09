'use client'

import Link from "next/link"
import { useEffect, useState } from "react"
import { useSession, signIn, signOut } from "next-auth/react"
import MobileMenu from "./MobileMenu";
// import MobileMenu

export default function Navbar() {

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { data: session, status } = useSession();
  const role = session?.user?.role as string | undefined;
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return (
    <>

      <nav className="fixed top-0 left-0 w-full border-b border-border/60 bg-card/60 backdrop-blur-xl z-50 text-foreground">
        <div className="mx-auto max-w-7xl px-6">
          <div className="flex h-16 items-center justify-between">
            {/* Logo + Brand */}
            <Link href="/" className="flex items-center space-x-3">
              <span className="text-lg font-semibold bg-gradient-to-r from-primary to-sky-400 bg-clip-text text-transparent tracking-tight">
                AwazUthao
              </span>
            </Link>

            {/* Main navigation (desktop) */}
            <div className="hidden md:flex items-center space-x-6">
              <Link
                href="/submit-report"
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                Submit Report
              </Link>
              <Link
                href="/track-report"
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                Track Report
              </Link>
              <Link
                href="/map"
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                Map
                
              </Link>
              <Link
                href="/feedback"
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                Feedback
              </Link>
            </div>

            {/* Contact + Emergency */}
            <div className="flex items-center space-x-4">
              <Link
                href="/contact"
                className="hidden md:block text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                Contact
              </Link>
              <button className="group flex h-9 items-center gap-2 rounded-full bg-destructive/10 pl-4 pr-5 text-sm font-medium text-destructive ring-1 ring-inset ring-destructive/20 transition-all hover:bg-destructive/15">
                <span className="h-2 w-2 rounded-full bg-destructive animate-pulse shadow-[0_0_12px_theme(colors.destructive)]"></span>
                Emergency: 112
              </button>

              {/* Auth controls beside emergency - render only after mount to prevent hydration mismatch */}
              {mounted && status === 'authenticated' ? (
                <div className="hidden md:flex items-center space-x-3">

                  <Link
                    href="/dashboard"
                    className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                    title="Open dashboard"
                  >
                    {session?.user?.name || session?.user?.email}
                  </Link>
                  <button
                    onClick={() => signOut()}
                    className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                    type="button"
                  >
                    Sign out
                  </button>
                </div>
              ) : mounted ? (
                <div className="hidden md:flex items-center space-x-3">
                  <button
                    onClick={() => signIn()}
                    className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                    type="button"
                  >
                    Sign in
                  </button>
                  <Link
                    href="/auth/signup"
                    className="inline-flex items-center rounded-full px-4 py-2 text-sm font-medium bg-primary text-primary-foreground shadow-sm hover:opacity-90 transition"
                  >
                    Sign up
                  </Link>
                </div>
              ) : null}

              {/* Mobile menue button */}
              <button className="md:hidden p-2 text-muted-foreground hover:text-foreground"
                onClick={() => {
                  setIsMobileMenuOpen(true)
                }}
              >
                <svg
                  className="h-6 w-6"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 6h16M4 12h16M4 18h16"
                  />
                </svg>

              </button>
            </div>
          </div>
        </div>
      </nav>
      <MobileMenu
        isOpen={isMobileMenuOpen}
        onClose={() => {
          setIsMobileMenuOpen(false)

        }}
      />
    </>
  );
}

