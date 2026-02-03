import { useEffect } from "react";
import { useRouter } from "next/router";
import { useAuth } from "@/contexts/AuthContext";
import { LoginButton } from "@/components/auth/LoginButton";

export default function LoginPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  const redirect = (router.query.redirect as string) || "/campaigns";

  useEffect(() => {
    if (!loading && user) {
      router.push(redirect);
    }
  }, [user, loading, router, redirect]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
      </div>
    );
  }

  if (user) {
    return null;
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-gray-900 via-indigo-900 to-gray-900">
      <div className="mb-8 text-center">
        <h1 className="mb-2 text-4xl font-bold text-white">DM System</h1>
        <p className="text-lg text-indigo-200">Tu Dungeon Master con IA</p>
      </div>

      <div className="rounded-xl bg-white/10 p-8 backdrop-blur-sm">
        <LoginButton />
      </div>

      <p className="mt-8 max-w-md text-center text-sm text-gray-400">
        Inicia sesión para crear campañas, gestionar sesiones y jugar con un DM
        potenciado por inteligencia artificial.
      </p>
    </div>
  );
}
