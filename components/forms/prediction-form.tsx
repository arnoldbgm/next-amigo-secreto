// components/forms/prediction-form.tsx
"use client";

import { useEffect, useState } from "react";
import { useForm, useFieldArray, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { PredictionsSchema, type PredictionsInput } from "@/lib/validations";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

// Tipos para los datos que se fetchean
type Participant = { id: string; name: string };
type UserPrediction = { predictedGiverId: string; predictedReceiverId: string };

interface PredictionFormProps {
  roomCode: string;
  currentParticipantId: string;
}

export function PredictionForm({ roomCode, currentParticipantId }: PredictionFormProps) {
  const router = useRouter();
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);


  const form = useForm<PredictionsInput>({
    resolver: zodResolver(PredictionsSchema),
    defaultValues: {
      predictions: [],
    },
  });

  const { fields, replace } = useFieldArray({
    control: form.control,
    name: "predictions",
  });

  // Fetch inicial de datos
  useEffect(() => {
    async function fetchData() {
      try {
        const response = await fetch(`/api/rooms/${roomCode}/predictions`);
        if (!response.ok) {
          throw new Error("No se pudieron cargar los datos para las predicciones.");
        }
        const data: { participants: Participant[]; userPredictions: UserPrediction[] } = await response.json();
        
        setParticipants(data.participants);

        // Pre-rellenar el formulario
        const formData = data.participants

          .map(receiver => {
            const existingPrediction = data.userPredictions.find(p => p.predictedReceiverId === receiver.id);
            return {
              predictedReceiverId: receiver.id,
              predictedGiverId: existingPrediction?.predictedGiverId || "",
            };
        });
        
        replace(formData);
        
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error desconocido.");
      } finally {
        setIsLoading(false);
      }
    }
    fetchData();
  }, [roomCode, currentParticipantId, replace]);

  // Handler para el submit
  async function onSubmit(values: PredictionsInput) {
    setIsSubmitting(true);
    setError(null);
    setSubmitSuccess(null);
    try {
        const response = await fetch(`/api/rooms/${roomCode}/predictions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(values),
        });
        const data = await response.json();
        if (!response.ok) {
            throw new Error(data.message || "Error al guardar las predicciones.");
        }
        setSubmitSuccess("¡Tus predicciones se han guardado!");
    } catch (err) {
        setError(err instanceof Error ? err.message : "Error desconocido.");
    } finally {
        setIsSubmitting(false);
    }
  }
  
  if (isLoading) return <p>Cargando formulario de predicciones...</p>;
  if (error && !isLoading) return <p className="text-red-500">{error}</p>;

  // Filtrar la lista de posibles dadores para que no incluyan al receptor
  const getPossibleGivers = (receiverId: string) => {
    return participants.filter(p => p.id !== receiverId);
  }

  return (
    <Card className="w-full max-w-2xl">
      <CardHeader>
        <CardTitle>Hagan sus Apuestas</CardTitle>
        <CardDescription>Para cada participante, predice quién crees que le hará el regalo.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {fields.map((field, index) => {
             const receiver = participants.find(p => p.id === field.predictedReceiverId);
             if (!receiver) return null;

             const possibleGivers = getPossibleGivers(receiver.id);

             return (
                <div key={field.id} className="grid grid-cols-3 items-center gap-4">
                    <label className="font-medium text-right">A {receiver.name} le regala:</label>
                    <div className="col-span-2">
                         <Controller
                            control={form.control}
                            name={`predictions.${index}.predictedGiverId`}
                            render={({ field }) => (
                                <Select onValueChange={field.onChange} value={field.value}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Selecciona un dador..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {possibleGivers.map(giver => (
                                            <SelectItem key={giver.id} value={giver.id}>
                                                {giver.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            )}
                        />
                    </div>
                </div>
             )
          })}

          <div className="flex flex-col items-center gap-4 pt-4">
             <Button type="submit" disabled={isSubmitting} className="w-full max-w-xs">
                {isSubmitting ? "Guardando..." : "Guardar Predicciones"}
             </Button>
             {submitSuccess && <p className="text-green-600">{submitSuccess}</p>}
             {error && <p className="text-red-500">{error}</p>}
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
