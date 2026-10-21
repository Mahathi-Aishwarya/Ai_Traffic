/**
 * TraffixAI bridge — pulls LIVE, AI-controlled junction data from the TraffixAI
 * Python backend (the control brain) and exposes it to the citizen app.
 *
 * This is what makes the app's signals REAL instead of simulated: the junction
 * state here is produced by the reinforcement-learning controller + safety
 * governor running on SUMO, served at <VITE_TRAFFIXAI_API>/junctions.
 */
import { API_CONFIG } from './config';

export type Dir = 'N' | 'S' | 'E' | 'W';

export interface LiveJunction {
  id: string;
  name: string;
  lat: number;
  lon: number;
  source: string;
  sim_time: number;
  phase: number;
  phase_state: string;
  vehicleCount: Record<Dir, number>;
  queue: Record<Dir, number>;
  avgWaitTime: number;
  totalVehicles: number;
  totalQueue: number;
  density: 'LOW' | 'MEDIUM' | 'HIGH';
}

export class TraffixAIService {
  private base = API_CONFIG.TRAFFIXAI_API;
  private timer: number | null = null;

  /** One-shot fetch of the live AI junctions. */
  async getJunctions(): Promise<LiveJunction[]> {
    const res = await fetch(`${this.base}/junctions`);
    if (!res.ok) throw new Error(`TraffixAI backend ${res.status}`);
    const data = await res.json();
    return (data.junctions ?? []) as LiveJunction[];
  }

  /** Poll the backend and call `cb` with fresh data. Returns immediately. */
  startPolling(cb: (junctions: LiveJunction[]) => void, intervalMs = 1500): void {
    const tick = async () => {
      try {
        cb(await this.getJunctions());
      } catch (e) {
        console.warn('[traffixai] backend unreachable:', e);
      }
    };
    tick();
    this.timer = window.setInterval(tick, intervalMs);
  }

  stop(): void {
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  /** Plain-language "why" for the current signal choice (explainable panel, 4b). */
  explain(j: LiveJunction): string {
    const dirs: Dir[] = ['N', 'S', 'E', 'W'];
    const busiest = dirs.reduce((a, b) => (j.queue[a] >= j.queue[b] ? a : b));
    const greenAxis = j.phase === 0 ? 'North-South' : 'East-West';
    return (
      `Green on ${greenAxis}. Busiest approach ${busiest} with ${j.queue[busiest]} ` +
      `queued. Total queue ${j.totalQueue} (${j.density}). The RL agent holds or ` +
      `switches green to clear the most congested side while the safety governor ` +
      `enforces min/max green.`
    );
  }
}
