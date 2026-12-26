const MILLISECONDS_PER_DAY = 86_400_000

function midnight(day: string): Date {
  return new Date(`${day}T00:00:00`)
}

export function nightsBetween(arrival: string, departure: string): number {
  return Math.floor((midnight(departure).getTime() - midnight(arrival).getTime()) / MILLISECONDS_PER_DAY)
}
