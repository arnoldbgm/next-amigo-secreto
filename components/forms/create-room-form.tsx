// components/forms/create-room-form.tsx
"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CreateRoomSchema, type CreateRoomInput } from "@/lib/validations";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function CreateRoomForm() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<CreateRoomInput>({
    resolver: zodResolver(CreateRoomSchema),
    defaultValues: {
      name: "",
    },
  });

  async function onSubmit(values: CreateRoomInput) {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Algo salió mal.");
      }

      // La sesión se establece en el backend.
      // Redirigimos al usuario al dashboard de la sala.
      router.push(`/dashboard`);
      
    } catch (err) {
      setError(err instanceof Error ? err.message : "Un error inesperado ocurrió.");
      setIsLoading(false);
    }
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>Crear una Nueva Sala</CardTitle>
        <CardDescription>
          Ingresa tu nombre para empezar. Te convertirás en el administrador de la sala.
        </CardDescription>
      </CardHeader>
      <form onSubmit={form.handleSubmit(onSubmit)}>
        <CardContent>
          <div className="space-y-2">
            <label htmlFor="name" className="text-sm font-medium">Tu Nombre</label>
            <Input
              id="name"
              placeholder="Ej: Juan Pérez"
              {...form.register("name")}
              disabled={isLoading}
            />
            {form.formState.errors.name && (
              <p className="text-sm text-destructive">{form.formState.errors.name.message}</p>
            )}
          </div>
          {error && <p className="mt-4 text-sm text-center text-destructive">{error}</p>}
        </CardContent>
        <CardFooter>
          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading ? "Creando sala..." : "Crear Sala"}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
