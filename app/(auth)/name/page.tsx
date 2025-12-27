// app/(auth)/name/page.tsx
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { NameForm } from "@/components/forms/name-form";
import { getSession } from "@/lib/session";

interface NamePageProps {
  searchParams: { [key: string]: string | string[] | undefined };
}

export default async function NamePage({ searchParams }: NamePageProps) {
  const session = await getSession(); // Moved to the top

  const code = searchParams.code as string | undefined;

  if (!code) {
    redirect("/"); // Redirect to home if code is missing
  }

  if (session.roomId) {
    const userRoom = await prisma.room.findUnique({ 
        where: { id: session.roomId },
        select: { code: true }
    });
    // Si ya está en una sala, y es la misma, va al dashboard
    if (userRoom?.code === code) {
        redirect('/dashboard');
    }
    // Si está en una sala diferente, podría ser un error o un intento de unirse a otra
    // Por ahora, lo dejamos continuar para que pueda "unirse" a la nueva, lo que sobreescribirá su sesión.
  }
  
  // 3. Validar que la sala existe
  const room = await prisma.room.findUnique({
    where: { code: code.toUpperCase() },
    select: { id: true, status: true },
  });

  // Si no existe la sala o ya está cerrada, redirigir a la home
  if (!room || room.status !== 'predicting') {
    // Podríamos añadir un query param de error: redirect("/?error=room_not_found");
    redirect("/");
  }

  // 4. Si todo es correcto, renderizar la página con el formulario
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-8">
      <NameForm roomCode={code.toUpperCase()} />
    </main>
  );
}
