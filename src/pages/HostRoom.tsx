import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { finish, heError, reveal, startQuestion } from '../lib/roomApi';
import { currentQuestion, useRoom } from '../lib/useRoom';
import HostLobby from './HostLobby';
import HostQuestion from './HostQuestion';
import Reveal from './Reveal';
import Final from './Final';

export default function HostRoom() {
  const code = (useParams().code ?? '').toUpperCase();
  const nav = useNavigate();
  const s = useRoom(code);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function act(fn: (c: string) => Promise<unknown>) {
    setBusy(true);
    setErr('');
    try {
      await fn(code);
    } catch (e) {
      setErr(heError(e));
    } finally {
      setBusy(false);
    }
  }

  if (s.error) return <main className="screen center"><p className="error">{s.error}</p></main>;
  if (s.notFound) return (
    <main className="screen center">
      <p className="error">החדר לא נמצא</p>
      <button className="btn btn-outline" onClick={() => nav('/')}>לדף הבית</button>
    </main>
  );
  if (s.loading || !s.room) return <main className="screen center"><p className="muted">טוען…</p></main>;
  if (s.room.host_id !== s.uid) return <main className="screen center"><p className="error">רק המארח יכול לפתוח את המסך הזה</p></main>;

  const room = s.room;
  const q = currentQuestion(s);

  let body: JSX.Element;
  switch (room.status) {
    case 'lobby':
      body = <HostLobby room={room} players={s.players} busy={busy} onStart={() => act(startQuestion)} />;
      break;
    case 'question':
      body = (
        <HostQuestion room={room} question={q} players={s.players} answers={s.answers}
          offset={s.offset} busy={busy} onReveal={() => act(reveal)} />
      );
      break;
    case 'reveal':
      body = (
        <Reveal room={room} question={q} players={s.players} answers={s.answers}
          busy={busy} onNext={() => act(startQuestion)} />
      );
      break;
    default:
      body = <Final players={s.players} />;
  }

  return (
    <>
      {body}
      {err && <p className="error center-text">{err}</p>}
      {room.status !== 'finished' && (
        <div className="footer">
          <button className="link" disabled={busy}
            onClick={() => confirm('לסיים את המשחק לכולם?') && act(finish)}>סיים משחק</button>
        </div>
      )}
    </>
  );
}
