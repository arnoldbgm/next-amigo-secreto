// app/admin-panel/page.tsx
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { GenerateDrawButton, LockPredictionsButton, PublishResultsButton } from "@/components/admin/admin-actions";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Key } from "lucide-react"; // Removed unused Ban, Gift, Lock icons
import { ManualAssignmentForm } from "@/components/admin/manual-assignment-form";

export default async function AdminPanelPage() {
  const session = await getSession();

  // 1. Validar sesión y permisos de admin
  if (!session.roomId || !session.participantId || !session.isAdmin) {
    redirect("/dashboard");
  }

  // 2. Obtener datos de la sala
  const room = await prisma.room.findUnique({
    where: { id: session.roomId },
    include: {
      participants: { // Fetch all participants
        select: { id: true, name: true },
        orderBy: { name: 'asc' }
      },
      _count: {
        select: { assignments: true },
      },
    },
  });

  if (!room) {
    redirect("/"); // La sala no existe
  }

  const hasAssignments = room._count.assignments > 0;
  
  return (
    <main className="min-h-screen bg-neutral-50 dark:bg-neutral-950 p-4 sm:p-8">
      <div className="max-w-4xl mx-auto">
        <header className="mb-8">
          <Button variant="ghost" asChild>
            <Link href="/dashboard" className="flex items-center gap-2 text-sm text-neutral-600">
              <ArrowLeft className="h-4 w-4" />
              Volver al Dashboard
            </Link>
          </Button>
          <h1 className="text-3xl font-bold mt-2">Panel de Administración</h1>
          <p className="text-neutral-500">Gestiona el ciclo de vida de la sala <span className="font-bold">{room.code}</span>.</p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Columna de Acciones Principales */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>1. Generar Sorteo</CardTitle>
                <CardDescription>Asigna aleatoriamente quién regala a quién. Esta acción no se puede deshacer.</CardDescription>
              </CardHeader>
              <CardContent>
                <GenerateDrawButton 
                    roomCode={room.code}
                    participantCount={room.participants.length}
                    disabled={hasAssignments}
                />
                 {hasAssignments && <p className="text-sm text-green-600 mt-2">El sorteo ya ha sido realizado.</p>}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>2. Bloquear Predicciones</CardTitle>
                <CardDescription>Impide que los participantes puedan enviar o modificar sus predicciones.</CardDescription>
              </CardHeader>
              <CardContent>
                <LockPredictionsButton 
                    roomCode={room.code}
                    disabled={room.status !== 'predicting'}
                />
                {room.status !== 'predicting' && <p className="text-sm text-green-600 mt-2">La sala ya no está en fase de predicción.</p>}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>3. Publicar Resultados</CardTitle>
                <CardDescription>Permite que todos los participantes vean la página de resultados.</CardDescription>
              </CardHeader>
              <CardContent>
                 <PublishResultsButton 
                    roomCode={room.code}
                    disabled={room.status !== 'locked' || !hasAssignments}
                 />
                 {room.status === 'results' && <p className="text-sm text-green-600 mt-2">Los resultados ya están publicados.</p>}
                 {room.status === 'predicting' && <p className="text-sm text-yellow-600 mt-2">Primero debes bloquear las predicciones y generar el sorteo.</p>}
              </CardContent>
            </Card>
          </div>

          {/* Columna de Asignación Manual */}
          <div className="space-y-6">
            <Card> {/* Removed border-dashed here to make it a regular card */}
                <CardHeader>
                    <div className="flex items-center gap-3">
                        <Key className="h-5 w-5 text-neutral-500" />
                        <CardTitle>Asignación Manual</CardTitle>
                    </div>
                    <CardDescription>Asigna manualmente quién regala a quién. Esto es útil para salas pequeñas o para tener control total.</CardDescription>
                </CardHeader>
                <CardContent>
                    <ManualAssignmentForm
                        roomCode={room.code}
                        participants={room.participants}
                        hasAssignments={hasAssignments}
                        roomStatus={room.status}
                    />
                </CardContent>
            </Card>
          </div>

        </div>
      </div>
    </main>
  );
}