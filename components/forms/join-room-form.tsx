// components/forms/join-room-form.tsx
"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { JoinRoomSchema, type JoinRoomInput } from "@/lib/validations";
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

export function JoinRoomForm() {
  const router = useRouter();
  // Aunque no hay llamada a API, es bueno tener un estado de carga por si la redirección tarda.
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<JoinRoomInput>({
    resolver: zodResolver(JoinRoomSchema),
    defaultValues: {
      code: "",
    },
  });

  function onSubmit(values: JoinRoomInput) {
    setIsSubmitting(true);
    // Simplemente redirigimos a la página para elegir nombre,
    // pasando el código de la sala como un query param.
    // La página /name se encargará de validar si la sala existe.
    router.push(`/name?code=${values.code.toUpperCase()}`);
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>Unirse a una Sala</CardTitle>
        <CardDescription>
          Ingresa el código de 6 caracteres que te compartieron.
        </CardDescription>
      </CardHeader>
      <form onSubmit={form.handleSubmit(onSubmit)}>
        <CardContent>
          <div className="space-y-2">
            <label htmlFor="code" className="text-sm font-medium">Código de Sala</label>
            <Input
              id="code"
              placeholder="XXXXXX"
              {...form.register("code")}
              disabled={isSubmitting}
              maxLength={6}
              // Convertir a mayúsculas al escribir
              onChange={(e) => {
                e.target.value = e.target.value.toUpperCase();
                form.setValue('code', e.target.value);
              }}
            />
            {form.formState.errors.code && (
              <p className="text-sm text-destructive">{form.formState.errors.code.message}</p>
            )}
          </div>
        </CardContent>
        <CardFooter>
          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? "Entrando..." : "Unirse a Sala"}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
