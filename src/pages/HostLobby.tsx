import { PlayerList } from '../components/PlayerList';
import type { Player, Room } from '../lib/types';

interface Props {
  room: Room;
  players: Player[];
  onStart: () => void;
  busy: boolean;
}

export default function HostLobby({ room, players, onStart, busy }: Props) {
  const joinUrl = `${location.origin}${location.pathname}#/join?code=${room.code}`;
  return (
    <main className="screen center">
      <p className="muted">הקוד להצטרפות</p>
      <div className="big-code" dir="ltr">{room.code}</div>
      <p className="muted small" dir="ltr">{joinUrl}</p>
      <h2>שחקנים ({players.length})</h2>
      <PlayerList players={players} />
      <p className="muted small">{room.question_ids.length} שאלות · {room.q_seconds} שניות לשאלה</p>
      <button className="btn btn-gold" onClick={onStart} disabled={busy || players.length === 0}>
        התחל
      </button>
    </main>
  );
}
