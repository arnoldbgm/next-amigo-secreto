// app/api/rooms/[code]/participants/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { setSession } from "@/lib/session";
import { z } from "zod";

// Usamos un esquema solo para el nombre, ya que el código viene de la URL.
const ParticipantNameSchema = z.object({
    name: z.string().min(2, "El nombre debe tener al menos 2 caracteres.").max(50, "El nombre no puede tener más de 50 caracteres."),
});


import { getSession } from "@/lib/session";

export async function GET(req: NextRequest, context: { params: Promise<{ code: string; }> }) {
    let code: string | undefined; // Declare code here
    try {
        const session = await getSession();
        const awaitedParams = await context.params;
        code = awaitedParams.code; // Assign to the outer code variable

        // 1. Encontrar la sala para obtener su ID
        const room = await prisma.room.findUnique({
            where: { code },
            select: { id: true }
        });

        if (!room) {
            return NextResponse.json({ message: "La sala no existe." }, { status: 404 });
        }

        // 2. Validar la sesión
        if (!session.participantId || session.roomId !== room.id) {
            return NextResponse.json({ message: "No tienes permiso para ver esta información." }, { status: 403 });
        }

        // 3. Obtener los participantes de la sala
        const participants = await prisma.participant.findMany({
            where: {
                roomId: room.id,
            },
            orderBy: {
                createdAt: 'asc',
            },
        });

        return NextResponse.json(participants);

    } catch (error) {
        console.error("Error al obtener los participantes:", error);
        return NextResponse.json({ message: "Ocurrió un error en el servidor." }, { status: 500 });
    }
}

export async function POST(req: NextRequest, context: { params: Promise<{ code: string; }> }) {
  let code: string | undefined; // Declare code here
  try {
    const awaitedParams = await context.params;
    code = awaitedParams.code; // Assign to the outer code variable
    
    // 1. Validar el cuerpo de la petición
    const body = await req.json();
    const validation = ParticipantNameSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json({ message: "Nombre inválido.", errors: validation.error.flatten().formErrors }, { status: 400 });
    }
    const { name } = validation.data;

    // 2. Encontrar la sala
    const room = await prisma.room.findUnique({
      where: { code },
    });

    if (!room) {
      return NextResponse.json({ message: "La sala no existe." }, { status: 404 });
    }

    // 3. Verificar estado de la sala (opcional, pero buena práctica)
    if (room.status !== "predicting") {
        return NextResponse.json({ message: "Ya no es posible unirse a esta sala." }, { status: 403 });
    }

    // 4. Crear el nuevo participante
    // Prisma se encargará de lanzar un error si el nombre ya existe gracias a la constraint `@@unique([roomId, name])`
    const newParticipant = await prisma.participant.create({
      data: {
        name,
        roomId: room.id,
        isAdmin: false,
      },
    });

    // 5. Establecer la sesión para el nuevo participante
    await setSession({
      roomId: room.id,
      participantId: newParticipant.id,
      isAdmin: false,
    });
    
    return NextResponse.json(newParticipant, { status: 201 });

  } catch (error) {
    console.error("Error al añadir participante:", error);

    // Manejar error de nombre duplicado
    if (error instanceof Error && 'code' in error && error.code === 'P2002') {
         return NextResponse.json({ message: "Ese nombre ya está en uso en esta sala. Por favor, elige otro." }, { status: 409 }); // 409 Conflict
    }

    return NextResponse.json({ message: "Ocurrió un error en el servidor." }, { status: 500 });
  }
}
