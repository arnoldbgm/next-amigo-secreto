// lib/sorteo.ts

type Participant = {
  id: string;
  name: string;
};

type Assignment = {
  giverId: string;
  receiverId: string;
};

/**
 * Realiza una copia aleatoria de un array (implementación del algoritmo Fisher-Yates).
 * @param array El array a barajar.
 * @returns Un nuevo array con los elementos barajados.
 */
function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

/**
 * Genera las asignaciones para el amigo secreto, asegurando que nadie se regale a sí mismo.
 * Utiliza un algoritmo de "derangement" (desarreglo) para garantizar que no haya puntos fijos.
 *
 * @param participants Un array de objetos Participant, cada uno con un `id`.
 * @returns Un array de objetos Assignment con las parejas `giverId` y `receiverId`.
 * @throws Si hay menos de 2 participantes.
 */
export function generarSorteo(participants: Pick<Participant, 'id'>[]): Omit<Assignment, 'roomId' | 'id'>[] {
  const n = participants.length;
  if (n < 2) {
    throw new Error("Se necesitan al menos 2 participantes para realizar el sorteo.");
  }

  const givers = participants.map(p => p.id);
  const receivers = shuffleArray(givers);

  // Comprobar si hay auto-asignaciones y corregirlas.
  // Un simple swap es suficiente para resolver conflictos.
  for (let i = 0; i < n; i++) {
    if (givers[i] === receivers[i]) {
      // Si el dador y el receptor son el mismo, intercambiamos el receptor
      // con el siguiente en la lista (o el primero si es el último).
      const nextIndex = (i + 1) % n;
      [receivers[i], receivers[nextIndex]] = [receivers[nextIndex], receivers[i]];
    }
  }
  
  // En el caso extremadamente improbable de que el último elemento después de los swaps siga siendo un punto fijo
  // (solo puede ocurrir si el penúltimo y el último eran puntos fijos), hacemos un último swap.
  if (givers[n - 1] === receivers[n - 1]) {
       [receivers[n - 1], receivers[0]] = [receivers[0], receivers[n - 1]];
  }


  const assignments = givers.map((giverId, i) => ({
    giverId: giverId,
    receiverId: receivers[i],
  }));

  return assignments;
}
