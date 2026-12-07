// 4 colors + 4 shapes, so color is never the only cue
export const SHAPES = ['▲', '◆', '●', '■'] as const;

interface Props {
  index: number;
  label?: string;
  onClick?: () => void;
  disabled?: boolean;
  state?: 'correct' | 'wrong' | 'dim' | 'normal';
}

export function AnswerButton({ index, label, onClick, disabled, state = 'normal' }: Props) {
  return (
    <button
      type="button"
      className={`answer answer-${index} answer-${state}`}
      onClick={onClick}
      disabled={disabled}
    >
      <span className="answer-shape" aria-hidden="true">{SHAPES[index]}</span>
      {label && <span className="answer-label">{label}</span>}
      {state === 'correct' && <span className="answer-mark" aria-label="נכון">✓</span>}
    </button>
  );
}
