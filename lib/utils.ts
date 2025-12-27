// lib/utils.ts
import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { customAlphabet } from "nanoid";

/**
 * Combina clases de CSS de forma segura, evitando conflictos con Tailwind CSS.
 * @param inputs Clases a combinar.
 * @returns Una cadena de texto con las clases finales.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Genera un código de sala único de 6 caracteres alfanuméricos.
 * Se excluyen caracteres que pueden ser ambiguos (ej. 0/O, 1/I/l).
 */
export function generateRoomCode(): string {
  const nanoid = customAlphabet(
    "23456789ABCDEFGHJKLMNPQRSTUVWXYZ",
    6
  );
  return nanoid();
}
