// components/admin/manual-assignment-form.tsx
"use client";

import { useState, useEffect } from "react";
import { useForm, useFieldArray, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Ban } from "lucide-react";

// Tipos para los datos que se fetchean y se usan en el formulario
type Participant = { id: string; name: string };
type AssignmentFormInput = { giverId: string; receiverId: string };

// Esquema de validación para el formulario
const ManualAssignmentsFormSchema = z.object({
  assignments: z.array(
    z.object({
      giverId: z.string().cuid("ID de dador inválido."),
      receiverId: z.string().cuid("ID de receptor inválido."),
    })
  ).refine(assignments => {
    // Validar que cada dador y receptor sean únicos y que nadie se regale a sí mismo
    const givers = new Set<string>();
    const receivers = new Set<string>();
    for (const assign of assignments) {
      if (assign.giverId === assign.receiverId) return false; // Auto-asignación
      if (givers.has(assign.giverId)) return false; // Dador duplicado
      if (receivers.has(assign.receiverId)) return false; // Receptor duplicado
      givers.add(assign.giverId);
      receivers.add(assign.receiverId);
    }
    return true;
  }, {
    message: "Las asignaciones no son válidas. Asegúrate de que nadie se regale a sí mismo y que cada persona dé y reciba un regalo una única vez.",
  }),
});

interface ManualAssignmentFormProps {
  roomCode: string;
  participants: Participant[];
  hasAssignments: boolean;
  roomStatus: string;
}

export function ManualAssignmentForm({ roomCode, participants, hasAssignments, roomStatus }: ManualAssignmentFormProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);

  const form = useForm<{ assignments: AssignmentFormInput[] }>({
    resolver: zodResolver(ManualAssignmentsFormSchema),
    defaultValues: {
      assignments: [],
    },
    mode: "onChange" // Valida en cada cambio para feedback inmediato
  });

  const { fields, replace } = useFieldArray({
    control: form.control,
    name: "assignments",
  });

  // Inicializar el formulario con cada participante como dador
  useEffect(() => {
    if (participants.length > 0 && fields.length === 0) {
      const initialAssignments = participants.map(p => ({
        giverId: p.id,
        receiverId: "", // Vacío por defecto para que el admin lo elija
      }));
      replace(initialAssignments);
    }
  }, [participants, fields.length, replace]);

  async function onSubmit(values: { assignments: AssignmentFormInput[] }) {
    setIsLoading(true);
    setError(null);
    setSubmitSuccess(null);

    try {
      const response = await fetch(`/api/rooms/${roomCode}/manual-assignments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Error al guardar las asignaciones manuales.");
      }

      setSubmitSuccess("¡Asignaciones manuales guardadas correctamente!");
      router.refresh(); // Refrescar para reflejar los cambios
    } catch (err) {
      setError(err instanceof Error ? err.message : "Un error inesperado ocurrió.");
    } finally {
      setIsLoading(false);
    }
  }

  // Si ya hay asignaciones, no mostrar el formulario de creación manual
  if (hasAssignments) {
    return (
      <div className="flex flex-col items-center justify-center text-center p-6 bg-neutral-100 dark:bg-neutral-900 rounded-lg">
        <Ban className="h-10 w-10 text-neutral-400 mb-4" />
        <p className="text-sm text-neutral-500">Ya existen asignaciones para esta sala.</p>
        <p className="text-xs text-neutral-400 mt-2">Para asignar manualmente, primero tendrías que reiniciar la sala (funcionalidad no implementada) o borrar las asignaciones existentes (no recomendado).</p>
      </div>
    );
  }

  // Si la sala está en estado de resultados, no se pueden hacer cambios
  if (roomStatus === 'results') {
    return (
        <div className="flex flex-col items-center justify-center text-center p-6 bg-neutral-100 dark:bg-neutral-900 rounded-lg">
            <Ban className="h-10 w-10 text-neutral-400 mb-4" />
            <p className="text-sm text-neutral-500">No se pueden hacer asignaciones manuales una vez que los resultados han sido publicados.</p>
        </div>
    );
  }

  // Si no hay participantes, no se puede asignar
  if (participants.length === 0) {
    return (
        <div className="flex flex-col items-center justify-center text-center p-6 bg-neutral-100 dark:bg-neutral-900 rounded-lg">
            <Ban className="h-10 w-10 text-neutral-400 mb-4" />
            <p className="text-sm text-neutral-500">No hay participantes en la sala para asignar.</p>
        </div>
    );
  }


  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
      {fields.map((field, index) => {
        const giver = participants.find(p => p.id === field.giverId);
        if (!giver) return null;

        // Opciones para el receptor (todos excepto el propio dador)
        const receiverOptions = participants.filter(p => p.id !== giver.id);

        return (
          <div key={field.id} className="grid grid-cols-2 items-center gap-4">
            <label className="font-medium text-right">{giver.name} regala a:</label>
            <Controller
              control={form.control}
              name={`assignments.${index}.receiverId`}
              render={({ field }) => (
                <Select onValueChange={field.onChange} value={field.value}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Seleccionar receptor..." />
                  </SelectTrigger>
                  <SelectContent>
                    {receiverOptions.map(receiver => (
                      <SelectItem key={receiver.id} value={receiver.id}>
                        {receiver.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {form.formState.errors.assignments?.[index]?.receiverId && (
              <p className="col-span-2 text-sm text-red-500 text-right">
                {form.formState.errors.assignments?.[index]?.receiverId?.message}
              </p>
            )}
          </div>
        );
      })}

      {form.formState.errors.assignments && (
        <p className="text-sm text-red-500 text-center">
            {form.formState.errors.assignments.message || "Hay errores en las asignaciones."}
        </p>
      )}

      <div className="flex flex-col items-center gap-4 pt-4">
        <Button type="submit" disabled={isLoading || !form.formState.isValid || !form.formState.isDirty} className="w-full">
          {isLoading ? "Guardando..." : "Guardar Asignaciones Manuales"}
        </Button>
        {submitSuccess && <p className="text-green-600">{submitSuccess}</p>}
        {error && <p className="text-red-500">{error}</p>}
      </div>
    </form>
  );
}