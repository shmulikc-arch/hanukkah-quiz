import { useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { heError, joinRoom, normalizeCode } from '../lib/roomApi';

const NAME_KEY = 'hq_last_name';

export default function Join() {
  const nav = useNavigate();
  const [params] = useSearchParams();
  const [code, setCode] = useState(normalizeCode(params.get('code') ?? ''));
  const [name, setName] = useState(() => localStorage.getItem(NAME_KEY) ?? '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function submit(e: FormEvent) {
    e.preventDefault();
    const n = name.trim();
    if (code.length !== 5) return setErr('הקוד צריך להיות 5 תווים');
    if (!n || n.length > 16) return setErr('השם צריך להיות באורך 1–16 תווים');
    setBusy(true);
    setErr('');
    try {
      await joinRoom(code, n);
      localStorage.setItem(NAME_KEY, n);
      nav(`/play/${code}`);
    } catch (e2) {
      setErr(heError(e2));
      setBusy(false);
    }
  }

  return (
    <main className="screen center">
      <h1>הצטרפות למשחק</h1>
      <form className="stack" onSubmit={submit}>
        <label className="field">
          <span>קוד חדר</span>
          <input
            className="input input-code"
            value={code}
            onChange={(e) => setCode(normalizeCode(e.target.value))}
            inputMode="text"
            autoCapitalize="characters"
            autoComplete="off"
            dir="ltr"
            placeholder="ABCDE"
          />
        </label>
        <label className="field">
          <span>השם שלך</span>
          <input
            className="input"
            value={name}
            maxLength={16}
            onChange={(e) => setName(e.target.value)}
            placeholder="למשל: דני"
          />
        </label>
        <button className="btn btn-gold" disabled={busy}>{busy ? 'מצטרף…' : 'יאללה'}</button>
      </form>
      {err && <p className="error">{err}</p>}
      <button className="link" onClick={() => nav('/')}>חזרה</button>
    </main>
  );
}
