import { PlayerList } from '../components/PlayerList';
import type { Player } from '../lib/types';

export default function PlayerLobby({ me, players }: { me: Player; players: Player[] }) {
  return (
    <main className="screen center">
      <h1>אתה בפנים, {me.name}!</h1>
      <p className="muted">ממתינים שהמארח יתחיל…</p>
      <PlayerList players={players} meId={me.id} />
    </main>
  );
}
