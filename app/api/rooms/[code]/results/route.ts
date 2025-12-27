// app/api/rooms/[code]/results/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

type Score = {
    participantId: string;
    name: string;
    score: number;
}

type FinalAssignment = {
    giver: string;
    receiver: string;
}

export async function GET(req: NextRequest, context: { params: Promise<{ code: string; }> }) {
  let code: string | undefined; // Declare code here
  try {
    const session = await getSession();
    const awaitedParams = await context.params;
    code = awaitedParams.code; // Assign to the outer code variable


    // 1. Validar sesión
    if (!session.participantId || !session.roomId) {
      return NextResponse.json({ message: "No autorizado." }, { status: 403 });
    }

    // 2. Obtener datos de la sala y validar acceso
    const room = await prisma.room.findUnique({
      where: { id: session.roomId },
    });

    if (!room || room.code !== code) {
      return NextResponse.json({ message: "Sala no encontrada o acceso denegado." }, { status: 404 });
    }

    // 3. Verificar que los resultados estén disponibles
    if (room.status !== 'results') {
      return NextResponse.json({ message: "Los resultados aún no están disponibles para esta sala." }, { status: 403 });
    }

    // 4. Obtener todos los datos necesarios en una transacción
    const [assignments, predictions, participants] = await prisma.$transaction([
      prisma.assignment.findMany({ where: { roomId: room.id } }),
      prisma.prediction.findMany({ where: { roomId: room.id } }),
      prisma.participant.findMany({ where: { roomId: room.id }, select: { id: true, name: true } }),
    ]);

    // 5. Calcular puntuaciones
    const scores: Record<string, Score> = {};
    for (const p of participants) {
        scores[p.id] = { participantId: p.id, name: p.name, score: 0 };
    }

    const assignmentMap = new Map(assignments.map(a => [a.receiverId, a.giverId]));

    for (const prediction of predictions) {
        const correctGiverId = assignmentMap.get(prediction.predictedReceiverId);
        if (correctGiverId && correctGiverId === prediction.predictedGiverId) {
            // Acierto: Incrementar la puntuación del usuario que hizo la predicción
            if(scores[prediction.userId]) {
                scores[prediction.userId].score++;
            }
        }
    }
    
    // 6. Ordenar el ranking
    const ranking = Object.values(scores).sort((a, b) => b.score - a.score);

    // 7. Preparar la respuesta
    const response: { ranking: Score[], assignments?: FinalAssignment[] } = { ranking };
    
    // Si el usuario es admin, incluir las asignaciones reales
    if (session.isAdmin) {
        response.assignments = assignments.map(a => {
            const giverName = participants.find(p => p.id === a.giverId)?.name || 'Desconocido';
            const receiverName = participants.find(p => p.id === a.receiverId)?.name || 'Desconocido';
            return { giver: giverName, receiver: receiverName };
        });
    }

    return NextResponse.json(response);

  } catch (error) {
    console.error(`Error al obtener los resultados [${code}]:`, error);
    return NextResponse.json({ message: "Ocurrió un error en el servidor." }, { status: 500 });
  }
}
