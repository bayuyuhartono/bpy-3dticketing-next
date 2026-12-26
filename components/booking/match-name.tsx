import type { Match } from "@/lib/booking/types";

/** "A vs B" untuk pertandingan, atau nama acaranya saja. */
export function MatchName({ match: { home, away } }: { match: Match }) {
  return away ? <>{home} <small>vs</small> {away}</> : home;
}
