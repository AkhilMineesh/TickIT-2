"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function KnowledgeBasePage() {
  const router = useRouter();
  
  useEffect(() => {
    // Redirect to the new knowledge-base route
    router.replace("/knowledge-base");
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
