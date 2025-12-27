// app/api/rooms/[code]/manual-assignments/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { z } from "zod";

// Esquema para validar una asignación individual
const SingleManualAssignmentSchema = z.object({
    giverId: z.string().cuid("ID de dador inválido."),
    receiverId: z.string().cuid("ID de receptor inválido."),
});

// Esquema para validar la lista completa de asignaciones
const ManualAssignmentsSchema = z.object({
    assignments: z.array(SingleManualAssignmentSchema),
});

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

    const body = await req.json();
    const validation = ManualAssignmentsSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json({ message: "Datos de asignación inválidos.", errors: validation.error.flatten().formErrors }, { status: 400 });
    }

    const { assignments } = validation.data;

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

        // 3. Validar estado de la sala: solo permitir si está en 'predicting' o 'locked'
        if (room.status === 'results') {
            throw new Error("No se pueden hacer asignaciones manuales una vez que los resultados han sido publicados.");
        }

        // 4. Validar que no existan asignaciones previas si se desea una asignación limpia
        // Para simplificar, solo permitimos manual si no hay asignaciones.
        // Si el admin quiere sobrescribir, debería resetear la sala (funcionalidad no implementada).
        if (room._count.assignments > 0) {
            throw new Error("Ya existen asignaciones para esta sala. No se pueden sobrescribir manualmente en este momento.");
        }

        // 5. Validar las asignaciones recibidas
        const participantIds = new Set(room.participants.map(p => p.id));
        const assignedGivers = new Set<string>();
        const assignedReceivers = new Set<string>();

        for (const assign of assignments) {
            if (!participantIds.has(assign.giverId) || !participantIds.has(assign.receiverId)) {
                throw new Error(`Participante inválido en la asignación: ${assign.giverId} o ${assign.receiverId}`);
            }
            if (assign.giverId === assign.receiverId) {
                throw new Error(`El participante ${assign.giverId} no puede regalarse a sí mismo.`);
            }
            if (assignedGivers.has(assign.giverId)) {
                throw new Error(`El dador ${assign.giverId} ya ha sido asignado.`);
            }
            if (assignedReceivers.has(assign.receiverId)) {
                throw new Error(`El receptor ${assign.receiverId} ya ha sido asignado.`);
            }
            assignedGivers.add(assign.giverId);
            assignedReceivers.add(assign.receiverId);
        }

        if (assignedGivers.size !== room.participants.length || assignedReceivers.size !== room.participants.length) {
            throw new Error("Cada participante debe ser dador y receptor una única vez.");
        }

        // 6. Guardar las asignaciones manuales
        const assignmentsToCreate = assignments.map(a => ({
            ...a,
            roomId: room.id,
        }));
        
        await tx.assignment.createMany({
            data: assignmentsToCreate,
        });

    });

    return NextResponse.json({ message: "Asignaciones manuales guardadas correctamente." });

  } catch (error) {
    console.error(`Error al guardar asignaciones manuales [${code}]:`, error);
    if (error instanceof Error) {
        return NextResponse.json({ message: error.message }, { status: 400 });
    }
    return NextResponse.json({ message: "Ocurrió un error en el servidor." }, { status: 500 });
  }
}
