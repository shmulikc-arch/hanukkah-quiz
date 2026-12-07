import { AnswerButton } from '../components/AnswerButton';
import { Timer } from '../components/Timer';
import type { Answer, Player, Question, Room } from '../lib/types';

interface Props {
  room: Room;
  question: Question | undefined;
  players: Player[];
  answers: Answer[];
  offset: number;
  onReveal: () => void;
  busy: boolean;
}

export default function HostQuestion({ room, question, players, answers, offset, onReveal, busy }: Props) {
  const answered = answers.filter((a) => a.q_index === room.q_index).length;
  // players who joined mid-question are spectators for this one
  const eligible = players.filter((p) => room.q_started_at && p.joined_at <= room.q_started_at).length;

  return (
    <main className="screen">
      <div className="q-head">
        <span className="pill">שאלה {room.q_index + 1} מתוך {room.question_ids.length}</span>
        <span className="pill">ענו {answered} מתוך {eligible}</span>
      </div>
      <Timer startedAt={room.q_started_at} seconds={room.q_seconds} offset={offset} />
      <h2 className="q-text">{question?.text ?? '…'}</h2>
      <div className="answers">
        {question?.options.map((o, i) => <AnswerButton key={i} index={i} label={o} disabled />)}
      </div>
      <button className="btn btn-gold" onClick={onReveal} disabled={busy}>חשוף תשובה</button>
    </main>
  );
}
