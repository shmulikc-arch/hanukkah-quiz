import type { Player } from '../lib/types';
import { sortByScore } from '../lib/useRoom';

interface Props {
  players: Player[];
  limit?: number;
  meId?: string;
  gained?: Map<string, number>; // points gained this question
}

export function Leaderboard({ players, limit = 5, meId, gained }: Props) {
  const rows = sortByScore(players).slice(0, limit);
  return (
    <ol className="board">
      {rows.map((p, i) => (
        <li key={p.id} className={p.id === meId ? 'board-me' : ''}>
          <span className="board-rank">{i + 1}</span>
          <span className="board-name">{p.name}</span>
          {gained && (gained.get(p.id) ?? 0) > 0 && <span className="board-gain">+{gained.get(p.id)}</span>}
          <span className="board-score">{p.score}</span>
        </li>
      ))}
    </ol>
  );
}
