// app/results/page.tsx
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Trophy, Gift, CheckCircle, XCircle } from "lucide-react";

type Score = {
    participantId: string;
    name: string;
    score: number;
}

type FinalAssignment = {
    giver: string;
    receiver: string;
}

// Tipo para el detalle de predicciones
type DetailedPrediction = {
    predictedGiverName: string;
    predictedReceiverName: string;
    isCorrect: boolean;
    correctGiverName?: string;
}

export default async function ResultsPage() {
    const session = await getSession();

    // 1. Validar sesión
    if (!session.roomId || !session.participantId) {
        redirect("/");
    }

    // 2. Obtener datos de la sala
    const room = await prisma.room.findUnique({
        where: { id: session.roomId },
        select: { status: true }
    });

    if (!room) redirect("/");

    // 3. Verificar que los resultados estén disponibles
    if (room.status !== 'results') {
        redirect("/dashboard?error=results_not_ready");
    }

    // --- Lógica de cálculo de resultados ---
    const [assignments, allPredictions, participants] = await prisma.$transaction([
        prisma.assignment.findMany({ where: { roomId: session.roomId } }),
        prisma.prediction.findMany({ where: { roomId: session.roomId } }),
        prisma.participant.findMany({ where: { roomId: session.roomId }, select: { id: true, name: true } }),
    ]);

    const participantMap = new Map(participants.map(p => [p.id, p.name]));
    const assignmentMap = new Map(assignments.map(a => [a.receiverId, a.giverId]));
    
    // Objeto para almacenar los detalles por participante
    const resultsByUser: Record<string, { name: string; score: number; predictions: DetailedPrediction[] }> = {};
    for (const p of participants) {
        resultsByUser[p.id] = { name: p.name, score: 0, predictions: [] };
    }

    // Procesar cada predicción para obtener el detalle
    for (const prediction of allPredictions) {
        const correctGiverId = assignmentMap.get(prediction.predictedReceiverId);
        const isCorrect = correctGiverId === prediction.predictedGiverId;

        if (resultsByUser[prediction.userId]) {
            const predictionDetail: DetailedPrediction = {
                predictedGiverName: participantMap.get(prediction.predictedGiverId) || '?',
                predictedReceiverName: participantMap.get(prediction.predictedReceiverId) || '?',
                isCorrect: isCorrect,
                correctGiverName: isCorrect ? undefined : participantMap.get(correctGiverId || '') || '?',
            };
            resultsByUser[prediction.userId].predictions.push(predictionDetail);
            if (isCorrect) {
                resultsByUser[prediction.userId].score++;
            }
        }
    }
    
    const ranking = Object.entries(resultsByUser)
        .map(([participantId, data]) => ({
            participantId,
            name: data.name,
            score: data.score,
        }))
        .sort((a, b) => b.score - a.score);

    const highScore = ranking[0]?.score ?? 0;

    let finalAssignments: FinalAssignment[] = [];
    if (session.isAdmin) {
        finalAssignments = assignments.map(a => ({
            giver: participantMap.get(a.giverId) || 'Desconocido',
            receiver: participantMap.get(a.receiverId) || 'Desconocido',
        }));
    }
    // --- Fin de la lógica de cálculo ---

    return (
        <main className="min-h-screen bg-neutral-50 dark:bg-neutral-950 p-4 sm:p-8">
            <div className="max-w-4xl mx-auto">
                <header className="mb-8">
                    <Button variant="ghost" asChild>
                        <Link href="/dashboard" className="flex items-center gap-2 text-sm text-neutral-600">
                            <ArrowLeft className="h-4 w-4" />
                            Volver al Dashboard
                        </Link>
                    </Button>
                    <h1 className="text-3xl font-bold mt-2">Resultados Finales</h1>
                    <p className="text-neutral-500">¡Descubre quién ganó y quién regala a quién!</p>
                </header>

                <div className="space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>🏆 Ranking de Predictores</CardTitle>
                            <CardDescription>Los mejores adivinos de la sala.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <ul className="space-y-3">
                                {ranking.map((player, index) => (
                                    <li key={player.participantId} className="flex items-center justify-between p-3 rounded-lg bg-neutral-100 dark:bg-neutral-900">
                                        <div className="flex items-center gap-3">
                                            <span className="font-bold text-lg w-6">{index + 1}.</span>
                                            <span className={player.score === highScore && highScore > 0 ? "font-bold text-yellow-600" : ""}>{player.name}</span>
                                            {player.participantId === session.participantId && <span className="text-xs font-semibold text-blue-600">(Tú)</span>}
                                        </div>
                                        <div className="flex items-center gap-2">
                                            {player.score === highScore && highScore > 0 && <Trophy className="h-5 w-5 text-yellow-500" />}
                                            <span className="font-bold text-lg">{player.score} {player.score === 1 ? 'acierto' : 'aciertos'}</span>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </CardContent>
                    </Card>

                    {/* Nueva sección de detalles */}
                    <Card>
                        <CardHeader>
                            <CardTitle>🔍 Detalle de Predicciones</CardTitle>
                            <CardDescription>Revisa qué tan acertado estuvo cada participante.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {ranking.map(({ participantId }) => {
                                const userData = resultsByUser[participantId];
                                return (
                                    <details key={participantId} className="bg-neutral-100 dark:bg-neutral-900 rounded-lg p-4">
                                        <summary className="font-semibold text-lg cursor-pointer">
                                            {userData.name} - {userData.score} {userData.score === 1 ? 'acierto' : 'aciertos'}
                                        </summary>
                                        <ul className="mt-4 space-y-3 pl-4 border-l-2 border-neutral-200 dark:border-neutral-700">
                                            {userData.predictions.length > 0 ? userData.predictions.map((pred, i) => (
                                                <li key={i} className="flex flex-col">
                                                    <div className="flex items-center gap-2">
                                                        {pred.isCorrect 
                                                            ? <CheckCircle className="h-5 w-5 text-green-500 flex-shrink-0" /> 
                                                            : <XCircle className="h-5 w-5 text-red-500 flex-shrink-0" />}
                                                        <p>
                                                            Predijo: <span className="font-semibold">{pred.predictedGiverName}</span> → <span className="font-semibold">{pred.predictedReceiverName}</span>
                                                        </p>
                                                    </div>
                                                    {!pred.isCorrect && (
                                                        <p className="pl-7 text-xs text-neutral-500">
                                                            Respuesta correcta: <span className="font-semibold">{pred.correctGiverName}</span>
                                                        </p>
                                                    )}
                                                </li>
                                            )) : <p className="text-sm text-neutral-500">No se encontraron predicciones.</p>}
                                        </ul>
                                    </details>
                                );
                            })}
                        </CardContent>
                    </Card>

                    {session.isAdmin && (
                        <Card>
                             <CardHeader>
                                <CardTitle>🎁 Asignaciones Finales</CardTitle>
                                <CardDescription>Vista de administrador: Quién regala a quién.</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <ul className="space-y-2">
                                    {finalAssignments.map((a, i) => (
                                        <li key={i} className="flex items-center gap-2 p-2 rounded-md bg-neutral-100 dark:bg-neutral-900">
                                            <Gift className="h-4 w-4 text-neutral-500"/>
                                            <span className="font-semibold">{a.giver}</span>
                                            <span>le regala a</span>
                                            <span className="font-semibold">{a.receiver}</span>
                                        </li>
                                    ))}
                                </ul>
                            </CardContent>
                        </Card>
                    )}
                </div>
            </div>
        </main>
    )
}
