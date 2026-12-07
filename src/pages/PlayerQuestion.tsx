import { useState } from 'react';
import { AnswerButton } from '../components/AnswerButton';
import { Timer, useRemaining } from '../components/Timer';
import { heError, submitAnswer } from '../lib/roomApi';
import type { Answer, Player, Question, Room } from '../lib/types';

interface Props {
  room: Room;
  me: Player;
  question: Question | undefined;
  myAnswer: Answer | undefined;
  offset: number;
}

export default function PlayerQuestion({ room, me, question, myAnswer, offset }: Props) {
  const [sent, setSent] = useState<{ q: number; choice: number } | null>(null);
  const [err, setErr] = useState('');
  const left = useRemaining({ startedAt: room.q_started_at, seconds: room.q_seconds, offset });

  const spectator = !!room.q_started_at && me.joined_at > room.q_started_at;
  const sentNow = sent && sent.q === room.q_index;
  const done = !!myAnswer || sentNow;

  async function choose(i: number) {
    if (done) return;
    setSent({ q: room.q_index, choice: i });
    try {
      const ok = await submitAnswer(me.id, room.q_index, i);
      if (!ok) setErr('התשובה לא נקלטה (אולי הזמן נגמר)');
    } catch (e) {
      setErr(heError(e));
    }
  }

  return (
    <main className="screen">
      <div className="q-head">
        <span className="pill">שאלה {room.q_index + 1}/{room.question_ids.length}</span>
        <span className="pill">{me.name} · {me.score}</span>
      </div>
      <Timer startedAt={room.q_started_at} seconds={room.q_seconds} offset={offset} />
      <h2 className="q-text q-text-sm">{question?.text ?? '…'}</h2>

      {spectator ? (
        <div className="waiting">הצטרפת באמצע השאלה – תתחיל לצבור מהשאלה הבאה 👀</div>
      ) : done ? (
        <div className="waiting">
          {err || 'נשלח! ממתינים לשאר…'}
        </div>
      ) : left <= 0 ? (
        <div className="waiting">הזמן נגמר ⏱️</div>
      ) : (
        <div className="answers answers-player">
          {question?.options.map((o, i) => (
            <AnswerButton key={i} index={i} label={o} onClick={() => choose(i)} />
          ))}
        </div>
      )}
    </main>
  );
}
