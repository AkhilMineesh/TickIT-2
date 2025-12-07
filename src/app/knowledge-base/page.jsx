"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getUser } from "@/lib/auth";

export default function KnowledgeBasePage() {
  const router = useRouter();

  useEffect(() => {
    const user = getUser();
    if (!user) {
      router.replace("/login");
      return;
    }

    // Redirect based on user role to the appropriate dashboard
    const role = (user.role || "").toLowerCase();
    if (role === "admin" || role === "super admin" || role === "super_admin") {
      router.replace("/dashboard/knowledge-base");
    } else if (role === "support employee") {
      router.replace("/support/knowledge-base");
    } else {
      // Default to employee dashboard
      router.replace("/employee/knowledge-base");
    }
  }, [router]);

  return (
    <div className="flex items-center justify-center h-64">
      <div className="text-center">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
        <p className="mt-2 text-gray-500">Redirecting to Knowledge Base...</p>
      </div>
    </div>
  );
}

