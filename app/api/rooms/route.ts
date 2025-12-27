// app/api/rooms/route.ts
import { NextRequest, NextResponse } from "next/server";

import { CreateRoomSchema } from "@/lib/validations";
import { generateRoomCode } from "@/lib/utils";
import { prisma } from "@/lib/prisma";
import { setSession } from "@/lib/session";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const validation = CreateRoomSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json({ message: "Datos inválidos.", errors: validation.error.flatten().formErrors }, { status: 400 });
    }

    const { name } = validation.data;
    const roomCode = generateRoomCode();

    // Iniciar una transacción para asegurar la atomicidad
    const newRoom = await prisma.$transaction(async (tx) => {
      // 1. Crear la sala
      const room = await tx.room.create({
        data: {
          code: roomCode,
          status: "predicting", // Estado inicial
        },
      });

      // 2. Crear el participante administrador
      const adminParticipant = await tx.participant.create({
        data: {
          name: name,
          isAdmin: true,
          roomId: room.id,
        },
      });

      return { room, adminParticipant };
    });

    // 3. Establecer la sesión para el usuario
    await setSession({
      roomId: newRoom.room.id,
      participantId: newRoom.adminParticipant.id,
      isAdmin: true,
    });

    return NextResponse.json({ code: newRoom.room.code }, { status: 201 });

  } catch (error) {
    console.error("Error al crear la sala:", error);

    // Manejar errores de base de datos, como un código de sala duplicado (muy improbable)
    if (error instanceof Error && 'code' in error && error.code === 'P2002') {
         return NextResponse.json({ message: "Error al generar un código de sala único. Por favor, inténtalo de nuevo." }, { status: 500 });
    }

    return NextResponse.json({ message: "Ocurrió un error en el servidor." }, { status: 500 });
  }
}
