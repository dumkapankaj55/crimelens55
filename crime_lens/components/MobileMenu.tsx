"use client";
import Link from "next/link";
import { useSession, signIn, signOut } from "next-auth/react";

interface MobileMenuProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function MobileMenu({ isOpen, onClose }: MobileMenuProps) {
  const { data: session, status } = useSession();
  const role = session?.user?.role as string | undefined;
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 md:hidden">
      {/* baclkdrop */}

      <div className="fixed inset-0 bg-black/40 backdrop-blur-md"
        onClick={onClose}
      >
        {/* Menu */}
        <div className="fixed right-0 top-0 h-full w-72 bg-card/80 border-l border-border p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
          <div className="flex flex-col space-y-6">
            <div className="flex justify-end">
              <button
                onClick={onClose}
                className="p-2 text-muted-foreground hover:text-foreground"
                aria-label="Close menu"
                type="button"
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
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>

              </button>
            </div>

            <nav className="flex flex-col space-y-4">
              <Link
                href="/submit-report"
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                onClick={onClose}
              >
                Submit Report
              </Link>
              <Link
                href="/track-report"
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                onClick={onClose}
              >
                Track Report
              </Link>
              <Link
                href="/map"
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                onClick={onClose}
              >
                Map
              </Link>
              <Link
                href="/feedback"
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                onClick={onClose}
              >
                Feedback
              </Link>
              <Link
                href="/contact"
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                onClick={onClose}
              >
                Contact
              </Link>
            </nav>

            {/* Auth controls - mobile */}
            <div className="pt-4 border-t border-border">
              {status === 'authenticated' ? (
                <div className="flex flex-col space-y-3">
                  <Link
                    href="/dashboard"
                    className="text-sm text-muted-foreground hover:text-foreground transition-colors truncate"
                    onClick={onClose}
                    title="Open dashboard"
                  >
                    {session?.user?.name || session?.user?.email}
                  </Link>
                  <button
                    onClick={() => { onClose(); signOut(); }}
                    className="inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-medium bg-card text-foreground border border-border hover:bg-accent transition"
                    type="button"
                  >
                    Sign out
                  </button>
                </div>
              ) : (
                <div className="flex flex-col space-y-3">
                  <button
                    onClick={() => { onClose(); signIn(); }}
                    className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                    type="button"
                  >
                    Sign in
                  </button>
                  <div className="flex justify-center">
                    <Link
                      href="/auth/signup"
                      className="inline-flex items-center justify-center rounded-full px-4 py-2 text-sm font-medium bg-primary text-primary-foreground shadow-sm hover:opacity-90 transition w-full text-center"
                      onClick={onClose}
                    >
                      Sign up
                    </Link>
                  </div>
                </div>
              )}
            </div>

          </div>

        </div>


      </div>
    </div>
  )
}