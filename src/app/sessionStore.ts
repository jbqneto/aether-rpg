import { create } from 'zustand';
import type { SessionProjection } from '../game/application/session';

interface SessionStore extends SessionProjection {
  publish: (session: SessionProjection) => void;
}

export const useSessionStore = create<SessionStore>((set) => ({
  x: 0, y: 0, started: false,
  publish: (session) => set(session)
}));
