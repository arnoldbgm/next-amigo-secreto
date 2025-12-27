// components/admin/admin-actions.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

// --- 1. Generar Sorteo ---
export function GenerateDrawButton({ roomCode, participantCount, disabled }: { roomCode: string; participantCount: number; disabled: boolean }) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handleDraw = async () => {
    if (participantCount < 2) {
      setError("Se necesitan al menos 2 participantes para el sorteo.");
      return;
    }
    if (!confirm("¿Estás seguro de que quieres generar el sorteo? Esta acción no se puede deshacer.")) {
        return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/rooms/${roomCode}/assignments`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      alert("¡Sorteo realizado con éxito!");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error desconocido");
    } finally {
        setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-start gap-2">
      <Button onClick={handleDraw} disabled={isLoading || disabled}>
        {isLoading ? "Generando..." : "Generar Sorteo"}
      </Button>
      {participantCount < 2 && <p className="text-sm text-yellow-600">Necesitas al menos 2 participantes.</p>}
      {error && <p className="text-sm text-red-500">{error}</p>}
    </div>
  );
}

// --- 2. Bloquear Envio de Predicciones ---
export function LockPredictionsButton({ roomCode, disabled }: { roomCode: string; disabled: boolean }) {
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const router = useRouter();

    const handleLock = async () => {
        if (!confirm("¿Estás seguro? Nadie más podrá enviar o cambiar sus predicciones.")) return;

        setIsLoading(true);
        setError(null);
        try {
            const res = await fetch(`/api/rooms/${roomCode}/status`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: 'locked' }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message);
            alert("La sala ha sido bloqueada.");
            router.refresh();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Error desconocido");
        } finally {
            setIsLoading(false);
        }
    }

    return (
        <div className="flex flex-col items-start gap-2">
            <Button onClick={handleLock} variant="secondary" disabled={isLoading || disabled}>
                {isLoading ? "Bloqueando..." : "Bloquear Predicciones"}
            </Button>
            {error && <p className="text-sm text-red-500">{error}</p>}
        </div>
    )
}

// --- 3. Publicar Resultados ---
export function PublishResultsButton({ roomCode, disabled }: { roomCode: string; disabled: boolean }) {
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const router = useRouter();

    const handlePublish = async () => {
        if (!confirm("¿Estás seguro? Todos los participantes podrán ver los resultados.")) return;

        setIsLoading(true);
        setError(null);
        try {
            const res = await fetch(`/api/rooms/${roomCode}/status`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: 'results' }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message);
            alert("¡Resultados publicados!");
            router.refresh();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Error desconocido");
        } finally {
            setIsLoading(false);
        }
    }

    return (
        <div className="flex flex-col items-start gap-2">
            <Button onClick={handlePublish} disabled={isLoading || disabled}>
                {isLoading ? "Publicando..." : "Publicar Resultados"}
            </Button>
            {error && <p className="text-sm text-red-500">{error}</p>}
        </div>
    )
}