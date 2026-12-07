import { AnswerButton } from '../components/AnswerButton';
import { Leaderboard } from '../components/Leaderboard';
import { sortByScore } from '../lib/useRoom';
import type { Answer, Player, Question, Room } from '../lib/types';

interface Props {
  room: Room;
  question: Question | undefined;
  players: Player[];
  answers: Answer[];
  me?: Player;             // set for player view
  onNext?: () => void;     // set for host view
  busy?: boolean;
}

export default function Reveal({ room, question, players, answers, me, onNext, busy }: Props) {
  const correct = room.revealed_correct;
  const qAnswers = answers.filter((a) => a.q_index === room.q_index);
  const gained = new Map(qAnswers.map((a) => [a.player_id, a.points]));
  const isLast = room.q_index + 1 >= room.question_ids.length;

  const mine = me ? qAnswers.find((a) => a.player_id === me.id) : undefined;
  const rank = me ? sortByScore(players).findIndex((p) => p.id === me.id) + 1 : 0;

  return (
    <main className="screen">
      {me && (
        <div className={`verdict ${mine && mine.choice === correct ? 'verdict-ok' : 'verdict-bad'}`}>
          {!mine ? 'לא ענית הפעם' : mine.choice === correct ? `נכון! +${mine.points}` : 'לא נכון…'}
          <div className="small">מקום {rank} מתוך {players.length} · {me.score} נקודות</div>
        </div>
      )}

      <h2 className="q-text q-text-sm">{question?.text}</h2>
      <div className="answers">
        {question?.options.map((o, i) => {
          const count = qAnswers.filter((a) => a.choice === i).length;
          return (
            <AnswerButton
              key={i}
              index={i}
              label={`${o}${onNext ? ` (${count})` : ''}`}
              disabled
              state={i === correct ? 'correct' : 'dim'}
            />
          );
        })}
      </div>

      <h3>טבלת המובילים</h3>
      <Leaderboard players={players} meId={me?.id} gained={gained} />

      {onNext && (
        <button className="btn btn-gold" onClick={onNext} disabled={busy}>
          {isLast ? 'לתוצאות הסופיות' : 'שאלה הבאה'}
        </button>
      )}
    </main>
  );
}
