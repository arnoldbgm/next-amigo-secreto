// lib/validations.ts
import { z } from "zod";

// Esquema para la creación de una sala
export const CreateRoomSchema = z.object({
  name: z.string().min(2, "El nombre debe tener al menos 2 caracteres.").max(50, "El nombre no puede tener más de 50 caracteres."),
});

// Esquema para unirse a una sala
export const JoinRoomSchema = z.object({
  code: z.string().length(6, "El código de la sala debe tener 6 caracteres."),
});

// Esquema para añadir un nuevo participante (cuando se unen a una sala existente)
export const AddParticipantSchema = z.object({
  name: z.string().min(2, "El nombre debe tener al menos 2 caracteres.").max(50, "El nombre no puede tener más de 50 caracteres."),
  code: z.string().length(6, "El código de la sala debe tener 6 caracteres."),
});

// Esquema para una única predicción
const SinglePredictionSchema = z.object({
  predictedGiverId: z.string().cuid("ID de dador inválido."),
  predictedReceiverId: z.string().cuid("ID de receptor inválido."),
});

// Esquema para el envío de un conjunto de predicciones
export const PredictionsSchema = z.object({
  predictions: z.array(SinglePredictionSchema),
});

// Esquema para actualizar el estado de la sala
export const UpdateStatusSchema = z.object({
    status: z.enum(["predicting", "locked", "results"], {
        errorMap: () => ({ message: "El estado proporcionado no es válido." })
    })
})

export type CreateRoomInput = z.infer<typeof CreateRoomSchema>;
export type JoinRoomInput = z.infer<typeof JoinRoomSchema>;
export type AddParticipantInput = z.infer<typeof AddParticipantSchema>;
export type PredictionsInput = z.infer<typeof PredictionsSchema>;
export type UpdateStatusInput = z.infer<typeof UpdateStatusSchema>;
