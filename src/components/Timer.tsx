import { useEffect, useState } from 'react';

interface Props {
  startedAt: string | null;
  seconds: number;
  offset: number; // server - local, ms
}

export function useRemaining({ startedAt, seconds, offset }: Props): number {
  const calc = () => {
    if (!startedAt) return seconds;
    const elapsed = Date.now() + offset - new Date(startedAt).getTime();
    return Math.max(0, seconds - elapsed / 1000);
  };
  const [left, setLeft] = useState(calc);
  useEffect(() => {
    setLeft(calc());
    const t = setInterval(() => setLeft(calc()), 200);
    return () => clearInterval(t);
  }, [startedAt, seconds, offset]);
  return left;
}

export function Timer(props: Props) {
  const left = useRemaining(props);
  const pct = (left / props.seconds) * 100;
  return (
    <div className={`timer ${left <= 5 ? 'timer-low' : ''}`} aria-label={`נותרו ${Math.ceil(left)} שניות`}>
      <div className="timer-bar" style={{ width: `${pct}%` }} />
      <span className="timer-num">{Math.ceil(left)}</span>
    </div>
  );
}
