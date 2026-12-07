import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createRoom, heError } from '../lib/roomApi';

export default function Home() {
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function open() {
    setBusy(true);
    setErr('');
    try {
      const code = await createRoom(0, 10, 20); // M3: difficulty/count chosen in lobby
      nav(`/host/${code}`);
    } catch (e) {
      setErr(heError(e));
      setBusy(false);
    }
  }

  return (
    <main className="screen center">
      <h1 className="logo">חידון חנוכה</h1>
      <p className="muted">משחק חי עם חברים – כל אחד מהנייד שלו</p>
      <div className="stack">
        <button className="btn btn-gold" onClick={open} disabled={busy}>
          {busy ? 'פותח…' : 'פתח חדר'}
        </button>
        <button className="btn btn-outline" onClick={() => nav('/join')}>הצטרף למשחק</button>
      </div>
      {err && <p className="error">{err}</p>}
    </main>
  );
}
