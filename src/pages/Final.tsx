import { useNavigate } from 'react-router-dom';
import { Leaderboard } from '../components/Leaderboard';
import { sortByScore } from '../lib/useRoom';
import type { Player } from '../lib/types';

export default function Final({ players, meId }: { players: Player[]; meId?: string }) {
  const nav = useNavigate();
  const top = sortByScore(players).slice(0, 3);
  const order = [1, 0, 2]; // 2nd, 1st, 3rd

  return (
    <main className="screen center">
      <h1>🏆 המנצחים</h1>
      <div className="podium">
        {order.map((i) =>
          top[i] ? (
            <div key={top[i].id} className={`podium-col podium-${i + 1}`}>
              <div className="podium-name">{top[i].name}</div>
              <div className="podium-block">{i + 1}</div>
              <div className="small">{top[i].score}</div>
            </div>
          ) : null,
        )}
      </div>
      <h3>הדירוג המלא</h3>
      <Leaderboard players={players} limit={999} meId={meId} />
      <button className="btn btn-gold" onClick={() => nav('/')}>משחק חדש</button>
    </main>
  );
}
