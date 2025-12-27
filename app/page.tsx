import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";
import { CreateRoomForm } from "@/components/forms/create-room-form";
import { JoinRoomForm } from "@/components/forms/join-room-form";

export default async function HomePage() {
  const session = await getSession();

  // Si el usuario ya está en una sala, lo redirigimos a su dashboard
  if (session.roomId) {
    redirect("/dashboard");
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-8">
      <div className="w-full max-w-4xl">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
            Amigo Secreto Predictor
          </h1>
          <p className="mt-4 text-lg text-neutral-600 dark:text-neutral-400">
            Crea una sala, invita a tus amigos y compite para ver quién adivina más regalos.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <CreateRoomForm />
          <JoinRoomForm />
        </div>
      </div>
    </main>
  );
}
