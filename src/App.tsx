import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { isConfigured } from './lib/supabase';
import Home from './pages/Home';
import Join from './pages/Join';
import HostRoom from './pages/HostRoom';
import PlayerRoom from './pages/PlayerRoom';

// Shared links like ".../?code=ABCDE" → go straight to the join screen
const preCode = new URLSearchParams(location.search).get('code');

export default function App() {
  if (!isConfigured) {
    return (
      <main className="screen center">
        <p className="error">חסרים VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY בקובץ ‎.env</p>
      </main>
    );
  }
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={preCode ? <Navigate to={`/join?code=${preCode}`} replace /> : <Home />} />
        <Route path="/join" element={<Join />} />
        <Route path="/host/:code" element={<HostRoom />} />
        <Route path="/play/:code" element={<PlayerRoom />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  );
}
