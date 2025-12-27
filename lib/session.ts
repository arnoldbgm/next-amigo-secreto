// lib/session.ts
import { cookies } from "next/headers";
import { z } from "zod";

// Definimos la forma de los datos de sesión para validación
const SessionDataSchema = z.object({
  roomId: z.string().optional(),
  participantId: z.string().optional(),
  isAdmin: z.boolean().optional(),
});

export type SessionData = z.infer<typeof SessionDataSchema>;

const SESSION_COOKIE_NAME = "amigo_secreto_session";

/**
 * Obtiene los datos de la sesión desde las cookies.
 * Valida los datos contra un esquema Zod.
 * @returns Un objeto con los datos de la sesión o un objeto vacío si no hay sesión o los datos son inválidos.
 */
export async function getSession(): Promise<SessionData> {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME);

  if (!sessionCookie?.value) {
    return {};
  }

  try {
    const sessionData = JSON.parse(sessionCookie.value);
    // Validamos que los datos de la cookie tengan la forma esperada
    return SessionDataSchema.parse(sessionData);
  } catch (error) {
    // Si hay un error de parseo o validación, devolvemos una sesión vacía
    console.error("Error parsing session cookie:", error);
    return {};
  }
}

/**
 * Guarda los datos de la sesión en una cookie httpOnly.
 * @param sessionData Los datos de la sesión para guardar.
 */
export async function setSession(sessionData: SessionData) {
  const cookieStore = await cookies();
  const validatedData = SessionDataSchema.parse(sessionData);

  cookieStore.set(SESSION_COOKIE_NAME, JSON.stringify(validatedData), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 7, // 1 semana
  });
}

/**
 * Limpia la cookie de la sesión para cerrarla.
 */
export async function clearSession() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}
