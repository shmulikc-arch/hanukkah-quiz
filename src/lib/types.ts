export type RoomStatus = 'lobby' | 'question' | 'reveal' | 'finished';

export interface Room {
  code: string;
  host_id: string;
  status: RoomStatus;
  q_index: number;
  q_started_at: string | null;
  q_seconds: number;
  question_ids: number[];
  revealed_correct: number | null;
  locked: boolean;
  created_at: string;
}

export interface Player {
  id: string;
  room_code: string;
  user_id: string;
  name: string;
  score: number;
  joined_at: string;
}

export interface Answer {
  id: number;
  room_code: string;
  player_id: string;
  q_index: number;
  choice: number;
  ms_taken: number;
  points: number;
}

export interface Question {
  id: number;
  level: number;
  topic: string | null;
  text: string;
  options: string[];
}
