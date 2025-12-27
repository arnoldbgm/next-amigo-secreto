// app/api/rooms/[code]/assignments/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { generarSorteo } from "@/lib/sorteo";

export async function POST(req: NextRequest, context: { params: Promise<{ code: string; }> }) {
  let code: string | undefined; // Declare code here
  try {
    const session = await getSession();
    const awaitedParams = await context.params;
    code = awaitedParams.code; // Assign to the outer code variable

    // 1. Validar sesión y permisos de administrador
    if (!session.participantId || !session.roomId || !session.isAdmin) {
      return NextResponse.json({ message: "No autorizado." }, { status: 403 });
    }

    // Iniciar transacción
    await prisma.$transaction(async (tx) => {
        // 2. Encontrar la sala y validar que el admin pertenece a ella
        const room = await tx.room.findUnique({
            where: { id: session.roomId },
            include: { 
                participants: { select: { id: true } },
                _count: { select: { assignments: true } }
            },
        });

        if (!room || room.code !== code) {
            throw new Error("Sala no encontrada o acceso denegado.");
        }

        // 3. Verificar que el sorteo no se haya realizado ya
        if (room._count.assignments > 0) {
            throw new Error("El sorteo para esta sala ya ha sido realizado.");
        }
        
        // 4. Verificar número de participantes
        if (room.participants.length < 2) {
            throw new Error("Se necesitan al menos 2 participantes para realizar el sorteo.");
        }

        // 5. Generar y guardar las asignaciones
        const assignmentsToCreate = generarSorteo(room.participants).map(a => ({
            ...a,
            roomId: room.id,
        }));
        
        await tx.assignment.createMany({
            data: assignmentsToCreate,
        });
    });

    return NextResponse.json({ message: "Sorteo realizado correctamente." });

  } catch (error) {
    console.error(`Error al generar el sorteo [${code}]:`, error);
    if (error instanceof Error) {
        return NextResponse.json({ message: error.message }, { status: 400 });
    }
    return NextResponse.json({ message: "Ocurrió un error en el servidor." }, { status: 500 });
  }
}
