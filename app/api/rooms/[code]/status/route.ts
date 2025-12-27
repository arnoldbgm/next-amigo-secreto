// app/api/rooms/[code]/status/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { UpdateStatusSchema } from "@/lib/validations";

export async function PATCH(req: NextRequest, context: { params: Promise<{ code: string; }> }) {
  let code: string | undefined; // Declare code here
  try {
    const session = await getSession();
    const awaitedParams = await context.params;
    code = awaitedParams.code; // Assign to the outer code variable

    // 1. Validar sesión y permisos de administrador
    if (!session.participantId || !session.roomId || !session.isAdmin) {
      return NextResponse.json({ message: "No autorizado." }, { status: 403 });
    }

    // 2. Validar el cuerpo de la petición
    const body = await req.json();
    const validation = UpdateStatusSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json({ message: "Estado inválido.", errors: validation.error.flatten().formErrors }, { status: 400 });
    }
    const { status: newStatus } = validation.data;

    // Iniciar transacción para validaciones y actualización
    const updatedRoom = await prisma.$transaction(async (tx) => {
      // 3. Encontrar la sala y validar que el admin pertenece a ella
      const room = await tx.room.findUnique({
        where: { id: session.roomId },
        include: { _count: { select: { assignments: true } } },
      });

      if (!room || room.code !== code) {
        throw new Error("Sala no encontrada o acceso denegado.");
      }

      const currentStatus = room.status;

      // 4. Lógica de transiciones de estado
      if (currentStatus === newStatus) {
        throw new Error(`La sala ya está en estado '${newStatus}'.`);
      }

      // Solo se puede pasar a 'results' si el sorteo ya se hizo
      if (newStatus === 'results' && room._count.assignments === 0) {
        throw new Error("No se pueden mostrar los resultados porque el sorteo aún no se ha realizado.");
      }
      
      // Lógica de qué transiciones están permitidas
      const allowedTransitions: Record<string, string[]> = {
        'predicting': ['locked'],
        'locked': ['results'],
      };

      if (!allowedTransitions[currentStatus]?.includes(newStatus)) {
          throw new Error(`No se puede cambiar el estado de '${currentStatus}' a '${newStatus}'.`);
      }

      // 5. Actualizar el estado de la sala
      return await tx.room.update({
        where: { id: room.id },
        data: { status: newStatus },
      });
    });

    return NextResponse.json({ message: `La sala ahora está en estado '${updatedRoom.status}'.`, status: updatedRoom.status });

  } catch (error) {
    console.error(`Error al actualizar el estado [${code}]:`, error);
    if (error instanceof Error) {
        return NextResponse.json({ message: error.message }, { status: 400 });
    }
    return NextResponse.json({ message: "Ocurrió un error en el servidor." }, { status: 500 });
  }
}
