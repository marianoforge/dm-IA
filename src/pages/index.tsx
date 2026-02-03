import { useEffect } from "react";
import { useRouter } from "next/router";
import { useAuth } from "@/contexts/AuthContext";
import { LoginButton } from "@/components/auth/LoginButton";

export default function Home() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) {
      router.push("/campaigns");
    }
  }, [user, loading, router]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-gray-900 via-indigo-900 to-gray-900">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-400 border-t-transparent" />
      </div>
    );
  }

  if (user) {
    return null;
  }

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-br from-gray-900 via-indigo-900 to-gray-900">
      <header className="p-6">
        <h2 className="text-xl font-bold text-white">DM System</h2>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center px-4">
        <div className="mb-8 text-center">
          <h1 className="mb-4 text-5xl font-bold text-white">
            Tu Dungeon Master con IA
          </h1>
          <p className="mx-auto max-w-xl text-lg text-indigo-200">
            Crea campañas épicas de D&D con un DM potenciado por inteligencia
            artificial. Reglas precisas, narrativa inmersiva y combate
            automatizado.
          </p>
        </div>

        <div className="mb-12 rounded-xl bg-white/10 p-8 backdrop-blur-sm">
          <LoginButton />
        </div>

        <div className="grid max-w-4xl gap-6 md:grid-cols-3">
          <div className="rounded-lg bg-white/5 p-6 text-center">
            <div className="mb-3 text-3xl">🎲</div>
            <h3 className="mb-2 font-semibold text-white">Reglas Precisas</h3>
            <p className="text-sm text-gray-300">
              SRD 5.2 integrado con RAG. Sin alucinaciones, solo reglas reales.
            </p>
          </div>
          <div className="rounded-lg bg-white/5 p-6 text-center">
            <div className="mb-3 text-3xl">⚔️</div>
            <h3 className="mb-2 font-semibold text-white">
              Combate Automático
            </h3>
            <p className="text-sm text-gray-300">
              Iniciativa, ataques y daño calculados automáticamente.
            </p>
          </div>
          <div className="rounded-lg bg-white/5 p-6 text-center">
            <div className="mb-3 text-3xl">📜</div>
            <h3 className="mb-2 font-semibold text-white">Continuidad</h3>
            <p className="text-sm text-gray-300">
              Sesiones persistentes con recaps y clocks de progreso.
            </p>
          </div>
        </div>
      </main>

      <footer className="p-6 text-center text-sm text-gray-400">
        D&D 2024+ Compatible • Powered by OpenAI
      </footer>
    </div>
  );
}
