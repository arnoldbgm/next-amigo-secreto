// app/api/rooms/[code]/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

export async function GET(req: Request, { params }: { params: { code: string } }) {
  try {
    const session = await getSession();
    const { code } = params;

    // 1. Encontrar la sala por el código
    const room = await prisma.room.findUnique({
      where: { code },
      include: {
        // Contar cuántos participantes hay
        _count: {
          select: { participants: true }
        }
      }
    });

    if (!room) {
      return NextResponse.json({ message: "La sala no existe." }, { status: 404 });
    }

    // 2. Validar que el usuario pertenece a esta sala
    if (!session.participantId || session.roomId !== room.id) {
      return NextResponse.json({ message: "No tienes acceso a esta sala." }, { status: 403 });
    }

    // 3. Contar cuántas predicciones ha hecho el usuario actual
    const userPredictionsCount = await prisma.prediction.count({
        where: {
            roomId: room.id,
            userId: session.participantId,
        }
    });
    
    // Devolvemos solo la información necesaria para el dashboard
    const data = {
        code: room.code,
        status: room.status,
        totalParticipants: room._count.participants,
        userPredictionsCount: userPredictionsCount,
    }

    return NextResponse.json(data);

  } catch (error) {
    console.error(`Error al obtener la información de la sala [${params.code}]:`, error);
    return NextResponse.json({ message: "Ocurrió un error en el servidor." }, { status: 500 });
  }
}
