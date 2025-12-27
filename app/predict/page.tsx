// app/predict/page.tsx
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { PredictionForm } from "@/components/forms/prediction-form";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";


export default async function PredictPage() {
    const session = await getSession();

    // 1. Validar sesión
    if (!session.roomId || !session.participantId) {
        redirect("/");
    }

    // 2. Obtener datos de la sala
    const room = await prisma.room.findUnique({
        where: { id: session.roomId },
        select: { status: true, code: true }
    });

    // 3. Validar estado de la sala
    if (!room) {
        // La sala no existe, limpiar sesión (opcional) y redirigir
        redirect("/");
    }
    
    if (room.status !== 'predicting') {
        // Las predicciones ya no están abiertas, redirigir al dashboard
        redirect("/dashboard");
    }

    // 4. Renderizar el formulario de predicción
    return (
        <main className="min-h-screen bg-neutral-50 dark:bg-neutral-950 p-4 sm:p-8">
            <div className="max-w-3xl mx-auto">
                 <header className="mb-8">
                    <Button variant="ghost" asChild>
                        <Link href="/dashboard" className="flex items-center gap-2 text-sm text-neutral-600">
                            <ArrowLeft className="h-4 w-4" />
                            Volver al Dashboard
                        </Link>
                    </Button>
                </header>

                <PredictionForm 
                    roomCode={room.code} 
                    currentParticipantId={session.participantId} 
                />
            </div>
        </main>
    );
}
