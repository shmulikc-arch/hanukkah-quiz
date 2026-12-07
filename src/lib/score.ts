// Display only – the real score is computed in submit_answer on the server.
export function calcPoints(msTaken: number, seconds: number): number {
  const total = seconds * 1000;
  return Math.round(1000 * (1 - (0.5 * Math.min(msTaken, total)) / total));
}
