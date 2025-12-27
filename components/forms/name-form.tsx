// components/forms/name-form.tsx
"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

// Esquema de validación solo para el nombre
const NameSchema = z.object({
  name: z.string().min(2, "El nombre debe tener al menos 2 caracteres.").max(50, "El nombre no puede tener más de 50 caracteres."),
});
type NameInput = z.infer<typeof NameSchema>;

interface NameFormProps {
  roomCode: string;
}

export function NameForm({ roomCode }: NameFormProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<NameInput>({
    resolver: zodResolver(NameSchema),
    defaultValues: { name: "" },
  });

  async function onSubmit(values: NameInput) {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/rooms/${roomCode}/participants`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: values.name }),
      });

      const data = await response.json();

      if (!response.ok) {
        // El mensaje de error específico (ej. nombre duplicado) vendrá del backend
        throw new Error(data.message || "No se pudo unir a la sala.");
      }

      // La sesión se establece en el backend, ahora redirigimos al dashboard
      router.push("/dashboard");

    } catch (err) {
      setError(err instanceof Error ? err.message : "Un error inesperado ocurrió.");
      setIsLoading(false);
    }
  }

  return (
    <Card className="w-full max-w-md mt-8">
      <CardHeader>
        <CardTitle>¡Casi dentro!</CardTitle>
        <CardDescription>Elige tu nombre para unirte a la sala <span className="font-bold text-neutral-800 dark:text-neutral-200">{roomCode}</span>.</CardDescription>
      </CardHeader>
      <form onSubmit={form.handleSubmit(onSubmit)}>
        <CardContent>
          <div className="space-y-2">
            <label htmlFor="name" className="text-sm font-medium">Tu Nombre</label>
            <Input
              id="name"
              placeholder="Ej: Ana"
              {...form.register("name")}
              disabled={isLoading}
            />
            {form.formState.errors.name && (
              <p className="text-sm text-red-500">{form.formState.errors.name.message}</p>
            )}
          </div>
          {error && <p className="mt-4 text-sm text-center text-red-500">{error}</p>}
        </CardContent>
        <CardFooter>
          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading ? "Entrando..." : "Unirme y Empezar a Predecir"}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
