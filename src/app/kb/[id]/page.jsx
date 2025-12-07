"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";

export default function KnowledgeBaseArticlePage() {
  const params = useParams();
  const router = useRouter();
  const articleId = params?.id;

  useEffect(() => {
    // Redirect to the new knowledge-base route
    if (articleId) {
      router.replace(`/knowledge-base/${articleId}`);
    } else {
      router.replace("/knowledge-base");
    }
  }, [articleId, router]);

  return (
    <div className="flex items-center justify-center h-64">
      <div className="text-center">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
        <p className="mt-2 text-gray-500">Redirecting to Knowledge Base...</p>
      </div>
    </div>
  );
}
