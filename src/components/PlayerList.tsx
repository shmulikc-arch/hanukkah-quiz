import type { Player } from '../lib/types';

export function PlayerList({ players, meId }: { players: Player[]; meId?: string }) {
  if (players.length === 0) return <p className="muted">עוד אין שחקנים… שתפו את הקוד</p>;
  const sorted = [...players].sort((a, b) => a.joined_at.localeCompare(b.joined_at));
  return (
    <ul className="chips">
      {sorted.map((p) => (
        <li key={p.id} className={`chip ${p.id === meId ? 'chip-me' : ''}`}>{p.name}</li>
      ))}
    </ul>
  );
}
