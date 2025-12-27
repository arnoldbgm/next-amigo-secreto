// app/api/rooms/[code]/predictions/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { PredictionsSchema } from "@/lib/validations";

export async function GET(req: NextRequest, context: { params: Promise<{ code: string; }> }) {
    let code: string | undefined; // Declare code here
    try {
        const session = await getSession();
        const awaitedParams = await context.params;
        code = awaitedParams.code; // Assign to the outer code variable


        // 1. Validar sesión
        if (!session.participantId || !session.roomId) {
            return NextResponse.json({ message: "No autenticado." }, { status: 401 });
        }

        // 2. Encontrar la sala y validar que el usuario pertenece a ella
        const room = await prisma.room.findUnique({
            where: { id: session.roomId },
        });

        if (!room || room.code !== code) {
            return NextResponse.json({ message: "Sala no encontrada o acceso denegado." }, { status: 404 });
        }
        
        // 3. Obtener datos para el formulario de predicciones
        const [participants, userPredictions] = await prisma.$transaction([
            // a) Todos los participantes de la sala para los dropdowns
            prisma.participant.findMany({
                where: { roomId: room.id },
                select: { id: true, name: true },
                orderBy: { name: 'asc' }
            }),
            // b) Las predicciones que el usuario actual ya ha hecho
            prisma.prediction.findMany({
                where: { 
                    roomId: room.id,
                    userId: session.participantId 
                },
                select: {
                    predictedGiverId: true,
                    predictedReceiverId: true,
                }
            })
        ]);

        return NextResponse.json({ participants, userPredictions });

    } catch (error) {
        console.error(`Error al obtener datos para predicciones [${code}]:`, error);
        return NextResponse.json({ message: "Ocurrió un error en el servidor." }, { status: 500 });
    }
}

export async function POST(req: NextRequest, context: { params: Promise<{ code: string; }> }) {
  let code: string | undefined; // Declare code here
  try {
    const session = await getSession();
    const awaitedParams = await context.params;
    code = awaitedParams.code; // Assign to the outer code variable

    
    // 1. Validar sesión
    if (!session.participantId || !session.roomId) {
      return NextResponse.json({ message: "No autenticado." }, { status: 401 });
    }

    // 2. Encontrar la sala y validar que el usuario pertenece a ella
    const room = await prisma.room.findUnique({
      where: { id: session.roomId },
    });

    if (!room || room.code !== code) {
      return NextResponse.json({ message: "Sala no encontrada o acceso denegado." }, { status: 404 });
    }

    // 3. Verificar estado de la sala
    if (room.status !== 'predicting') {
      return NextResponse.json({ message: "Las predicciones están cerradas para esta sala." }, { status: 403 });
    }

    // 4. Validar el cuerpo de la petición
    const body = await req.json();
    const validation = PredictionsSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json({ message: "Datos de predicción inválidos.", errors: validation.error.flatten().formErrors }, { status: 400 });
    }

    const { predictions } = validation.data;
    const userId = session.participantId;

    // 5. Usar una transacción para actualizar/crear todas las predicciones
    await prisma.$transaction(async (tx) => {
      for (const p of predictions) {
        // Asegurarse de que el usuario no esté prediciendo sobre sí mismo en un contexto que no lo permita
        // En este caso, el `predictedGiverId` es quien predice y `predictedReceiverId` es a quien se le predice.
        // El `userId` es la persona que está haciendo la predicción.
        await tx.prediction.upsert({
          where: {
            roomId_userId_predictedReceiverId: {
              roomId: room.id,
              userId: userId,
              predictedReceiverId: p.predictedReceiverId,
            }
          },
          update: {
            predictedGiverId: p.predictedGiverId,
          },
          create: {
            roomId: room.id,
            userId: userId,
            predictedGiverId: p.predictedGiverId,
            predictedReceiverId: p.predictedReceiverId,
          },
        });
      }
    });

    return NextResponse.json({ message: "Predicciones guardadas correctamente." });

  } catch (error) {
    console.error(`Error al guardar las predicciones [${code}]:`, error);
    return NextResponse.json({ message: "Ocurrió un error en el servidor." }, { status: 500 });
  }
}