import { ReactNode } from "react";
import Link from "next/link";
import { UserMenu } from "@/components/auth/UserMenu";
import { useAuth } from "@/contexts/AuthContext";

interface LayoutProps {
  children: ReactNode;
  title?: string;
}

export function Layout({ children, title }: LayoutProps) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
          <div className="flex items-center gap-8">
            <Link href="/campaigns" className="text-xl font-bold text-gray-900">
              DM System
            </Link>
            {user && (
              <nav className="hidden space-x-6 md:flex">
                <Link
                  href="/campaigns"
                  className="text-sm text-gray-600 hover:text-gray-900"
                >
                  Campañas
                </Link>
              </nav>
            )}
          </div>
          <UserMenu />
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8">
        {title && (
          <h1 className="mb-6 text-2xl font-bold text-gray-900">{title}</h1>
        )}
        {children}
      </main>
    </div>
  );
}
