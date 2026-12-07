import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { currentQuestion, useRoom } from '../lib/useRoom';
import PlayerLobby from './PlayerLobby';
import PlayerQuestion from './PlayerQuestion';
import Reveal from './Reveal';
import Final from './Final';

export default function PlayerRoom() {
  const code = (useParams().code ?? '').toUpperCase();
  const nav = useNavigate();
  const s = useRoom(code);

  if (s.error) return <main className="screen center"><p className="error">{s.error}</p></main>;
  if (s.notFound) return (
    <main className="screen center">
      <p className="error">החדר לא נמצא</p>
      <button className="btn btn-outline" onClick={() => nav('/')}>לדף הבית</button>
    </main>
  );
  if (s.loading || !s.room) return <main className="screen center"><p className="muted">טוען…</p></main>;

  const me = s.players.find((p) => p.user_id === s.uid);
  if (!me) return <Navigate to={`/join?code=${code}`} replace />;

  const room = s.room;
  const q = currentQuestion(s);

  switch (room.status) {
    case 'lobby':
      return <PlayerLobby me={me} players={s.players} />;
    case 'question':
      return (
        <PlayerQuestion key={room.q_index} room={room} me={me} question={q} offset={s.offset}
          myAnswer={s.answers.find((a) => a.player_id === me.id && a.q_index === room.q_index)} />
      );
    case 'reveal':
      return <Reveal room={room} question={q} players={s.players} answers={s.answers} me={me} />;
    default:
      return <Final players={s.players} meId={me.id} />;
  }
}
