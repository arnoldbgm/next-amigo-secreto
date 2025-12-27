// app/dashboard/page.tsx
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Users, Lock, Trophy, Cog, ClipboardCopy } from "lucide-react";

// Pequeño componente de cliente para el botón de copiar
import { CopyButton } from "@/components/ui/copy-button";


export default async function DashboardPage() {
  const session = await getSession();

  // 1. Validar sesión
  if (!session.roomId || !session.participantId) {
    redirect("/");
  }

  // 2. Obtener todos los datos necesarios
  const room = await prisma.room.findUnique({
    where: { id: session.roomId },
    include: {
      participants: {
        orderBy: { createdAt: 'asc' },
        select: { id: true, name: true }
      },
    }
  });

  if (!room) {
    // Esto podría pasar si la sala se elimina mientras el usuario tiene sesión
    redirect("/");
  }
  
  const currentUser = room.participants.find(p => p.id === session.participantId);
  const totalParticipants = room.participants.length;
  // Un usuario no predice sobre sí mismo
  const totalPossiblePredictions = totalParticipants > 1 ? totalParticipants -1 : 0; 
  
  const userPredictionsCount = await prisma.prediction.count({
    where: { userId: session.participantId }
  });

  const getStatusInfo = () => {
    switch(room.status) {
        case "predicting":
            return {
                title: "Fase de Predicciones",
                description: "Adivina quién regala a quién. ¡Puedes cambiar tus predicciones hasta que el admin cierre la fase!",
                icon: <Users className="h-8 w-8 text-blue-500" />,
                cta: <Button asChild><Link href="/predict">Hacer mis Predicciones</Link></Button>
            };
        case "locked":
            return {
                title: "Predicciones Cerradas",
                description: "La suerte está echada. Esperando a que el administrador revele los resultados.",
                icon: <Lock className="h-8 w-8 text-orange-500" />,
                cta: <Button disabled>Esperando Resultados</Button>
            };
        case "results":
            return {
                title: "¡Resultados Disponibles!",
                description: "Descubre quién te regala y qué tan buen predictor eres.",
                icon: <Trophy className="h-8 w-8 text-yellow-500" />,
                cta: <Button asChild><Link href="/results">Ver Resultados</Link></Button>
            };
        default:
             return { title: "Estado Desconocido", description: "", icon: null, cta: null };
    }
  }

  const statusInfo = getStatusInfo();

  return (
    <main className="min-h-screen bg-neutral-50 dark:bg-neutral-950 p-4 sm:p-8">
      <div className="max-w-4xl mx-auto">
        <header className="mb-8">
          <h1 className="text-3xl font-bold">¡Hola, {currentUser?.name}!</h1>
          <p className="text-neutral-500">Bienvenido a tu panel de Amigo Secreto.</p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Columna Principal */}
          <div className="md:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                    <div>
                        <CardTitle>{statusInfo.title}</CardTitle>
                        <CardDescription>{statusInfo.description}</CardDescription>
                    </div>
                    {statusInfo.icon}
                </div>
              </CardHeader>
              <CardContent className="flex flex-col sm:flex-row items-center justify-between gap-4">
                <p>Has completado <span className="font-bold">{userPredictionsCount}</span> de <span className="font-bold">{totalPossiblePredictions}</span> predicciones.</p>
                {statusInfo.cta}
              </CardContent>
            </Card>

            {session.isAdmin && (
                 <Card className="border-2 border-purple-500">
                    <CardHeader>
                        <div className="flex items-center gap-4">
                             <Cog className="h-6 w-6 text-purple-500"/>
                             <CardTitle>Panel de Administrador</CardTitle>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <p className="mb-4">Gestiona la sala, genera el sorteo y publica los resultados.</p>
                        <Button variant="secondary" asChild><Link href="/admin-panel">Ir al Panel de Admin</Link></Button>
                    </CardContent>
                 </Card>
            )}
          </div>

          {/* Columna Lateral */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Sala: {room.code}</CardTitle>
                <CardDescription>Invita a tus amigos con este código.</CardDescription>
              </CardHeader>
              <CardContent>
                <CopyButton textToCopy={room.code} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Participantes ({totalParticipants})</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {room.participants.map(p => (
                    <li key={p.id} className="flex items-center gap-2">
                        <Users className="h-4 w-4 text-neutral-500" />
                        <span>{p.name} {p.id === session.participantId && '(Tú)'}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </main>
  );
}
