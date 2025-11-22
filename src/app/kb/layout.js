import RouteGuard from "@/components/authentication/RouteGuard";

export default function KnowledgeBaseLayout({ children }) {
  // Allow all authenticated users to access KB (no role restriction)
  return <RouteGuard allowedRoles={[]}>{children}</RouteGuard>;
}
