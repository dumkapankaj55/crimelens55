"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function Dashboard() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/signin');
    } else if (status === 'authenticated') {
      // Redirect based on user role
      const role = (session?.user as any)?.role;

      if (role === 'ADMIN') {
        router.push('/dashboard/admin');
      } else if (role === 'DEPARTMENT_HEAD' || role === 'DEPARTMENT') {
        router.push('/dashboard/department');
      } else if (role === 'DEPARTMENT_STAFF') {
        router.push('/dashboard/staff');
      } else {
        router.push('/dashboard/user');
      }

      setIsLoading(false);
    }
  }, [status, session, router]);

  if (status === 'loading' || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
        <p className="mt-4 text-gray-600">Redirecting you to the right dashboard...</p>
      </div>
    </div>
  );
}