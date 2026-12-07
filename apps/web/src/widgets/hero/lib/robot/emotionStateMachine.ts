import { EXPRESSION_NAMES, type ExpressionName } from './expressions';

export type EmotionPriority = 0 | 1 | 2 | 3;

export interface PointerMotionInput {
  x: number;
  y: number;
  proximityNorm: number;
  now: number;
}

export interface EmotionStateSnapshot {
  expression: ExpressionName;
  priority: EmotionPriority;
  pokeCount: number;
  strikeCount: number;
  speedPxPerSec: number;
  proximityNorm: number;
}

const IDLE_SLEEP_MS = 7000;
const POKE_WINDOW_MS = 4500;
const ANGRY_MAX_DURATION_MS = 2000;
const STRIKE_WINDOW_MS = 2200;
const SHAKE_WINDOW_MS = 900;

export class RobotEmotionStateMachine {
  private current: ExpressionName = 'neutral';
  private priority: EmotionPriority = 0;
  private stateStartedAt = 0;
  private minHoldUntil = 0;
  private expiresAt = Infinity;

  private lastActivityAt: number;
  private lastPointer?: { x: number; y: number; t: number; vx: number; vy: number; proximityNorm: number };
  private smoothedSpeed = 0;
  private lastProximityNorm = Infinity;

  private hoverAccumMs = 0;
  private shakeReversals: number[] = [];
  private pokeTimestamps: number[] = [];
  private strikeTimestamps: number[] = [];

  constructor(now = performance.now()) {
    this.lastActivityAt = now;
    this.stateStartedAt = now;
  }

  public getExpression(): ExpressionName {
    return this.current;
  }

  public getSnapshot(): EmotionStateSnapshot {
    return {
      expression: this.current,
      priority: this.priority,
      pokeCount: this.pokeTimestamps.length,
      strikeCount: this.strikeTimestamps.length,
      speedPxPerSec: this.smoothedSpeed,
      proximityNorm: this.lastProximityNorm,
    };
  }

  public forceExpression(name: ExpressionName, now = performance.now()) {
    this.current = name;
    this.priority = name === 'neutral' || name === 'sleepy' ? 0 : 2;
    this.stateStartedAt = now;
    this.minHoldUntil = now + 400;
    this.expiresAt = name === 'neutral' || name === 'sleepy' ? Infinity : now + 4000;
    this.lastActivityAt = now;
  }

  public nextExpression(now = performance.now()): ExpressionName {
    const idx = EXPRESSION_NAMES.indexOf(this.current);
    const next = EXPRESSION_NAMES[(idx + 1) % EXPRESSION_NAMES.length];
    this.forceExpression(next, now);
    return next;
  }

  public onPointerMove(input: PointerMotionInput): ExpressionName {
    const { x, y, proximityNorm, now } = input;
    this.lastActivityAt = now;
    this.lastProximityNorm = proximityNorm;

    if (!this.lastPointer) {
      this.lastPointer = { x, y, t: now, vx: 0, vy: 0, proximityNorm };
      if (this.current === 'sleepy') {
        this.transition('neutral', 0, 0, Infinity, now, true);
      }
      return this.current;
    }

    const dtMs = now - this.lastPointer.t;
    if (dtMs <= 0) return this.current;

    const dtSec = Math.max(dtMs / 1000, 0.004);
    const dx = x - this.lastPointer.x;
    const dy = y - this.lastPointer.y;
    const vx = dx / dtSec;
    const vy = dy / dtSec;
    const instantSpeed = Math.hypot(vx, vy);

    // Exponentially smooth speed so single-frame spikes don't flicker
    const alpha = 1 - Math.exp(-dtSec * 14);
    this.smoothedSpeed = this.smoothedSpeed + (instantSpeed - this.smoothedSpeed) * alpha;

    // Wake from sleepy on meaningful movement
    if (this.current === 'sleepy' && this.smoothedSpeed > 80) {
      this.transition('surprised', 2, 500, 950, now, true);
    }

    // Detect rapid back-and-forth shaking -> dizzy
    const reversedX = vx * this.lastPointer.vx < -250_000;
    const reversedY = vy * this.lastPointer.vy < -250_000;
    if (this.smoothedSpeed > 850 && (reversedX || reversedY)) {
      this.shakeReversals.push(now);
    }
    this.shakeReversals = this.shakeReversals.filter((t) => now - t <= SHAKE_WINDOW_MS);

    if (this.shakeReversals.length >= 4) {
      this.shakeReversals = [];
      this.transition('dizzy', 3, 1200, 2600, now);
    } else if (
      this.smoothedSpeed > 1800 &&
      proximityNorm < 1.5 &&
      proximityNorm < this.lastPointer.proximityNorm - 0.04
    ) {
      // Sudden fast approach toward robot -> surprised
      this.transition('surprised', 2, 650, 1400, now);
    }

    // Gentle close hover / petting
    if (proximityNorm <= 0.95 && this.smoothedSpeed < 550) {
      this.hoverAccumMs += Math.min(dtMs, 100);
      if (this.hoverAccumMs >= 1400) {
        this.transition('love', 1, 900, 2400, now);
      } else if (this.hoverAccumMs >= 450 && this.current === 'neutral') {
        this.transition('wink', 1, 600, 1400, now);
      }
    } else if (proximityNorm > 1.15) {
      this.hoverAccumMs = 0;
    }

    this.lastPointer = { x, y, t: now, vx, vy, proximityNorm };
    return this.current;
  }

  public onPoke(now = performance.now()): ExpressionName {
    this.lastActivityAt = now;
    this.pokeTimestamps = this.pokeTimestamps.filter((t) => now - t <= POKE_WINDOW_MS);
    this.pokeTimestamps.push(now);

    const count = this.pokeTimestamps.length;
    if (count >= 3) {
      // Cap angry mode to a hard maximum of 2s; never stack or extend on repeated pokes
      if (this.current !== 'angry') {
        this.transition('angry', 3, 1000, ANGRY_MAX_DURATION_MS, now, true);
      }
    } else if (count === 2) {
      this.transition('skeptical', 2, 700, 1800, now, true);
    } else {
      this.transition('surprised', 2, 600, 1400, now, true);
    }

    return this.current;
  }

  public onPointerLeave(now = performance.now()): ExpressionName {
    this.hoverAccumMs = 0;
    this.shakeReversals = [];
    this.lastPointer = undefined;
    this.smoothedSpeed = 0;

    if (this.current === 'angry') {
      this.expiresAt = Math.min(this.expiresAt, now + ANGRY_MAX_DURATION_MS);
    }

    return this.current;
  }

  public onXylophoneStrike(now = performance.now()): ExpressionName {
    this.lastActivityAt = now;
    this.strikeTimestamps = this.strikeTimestamps.filter((t) => now - t <= STRIKE_WINDOW_MS);
    this.strikeTimestamps.push(now);

    // If freshly angry from being poked, let anger hold briefly before music cheers it up
    if (this.current === 'angry' && now - this.stateStartedAt < 1200) {
      return this.current;
    }

    if (this.strikeTimestamps.length >= 4) {
      this.transition('excited', 2, 800, 2200, now, true);
    } else {
      this.transition('happy', 2, 650, 2000, now, true);
    }

    return this.current;
  }

  public update(now = performance.now()): ExpressionName {
    // Decay pointer speed when stationary
    if (this.lastPointer && now - this.lastPointer.t > 120) {
      this.smoothedSpeed *= 0.85;
      if (this.smoothedSpeed < 1) this.smoothedSpeed = 0;
    }

    // Expire active timed emotion back to neutral
    if (this.current !== 'neutral' && this.current !== 'sleepy' && now >= this.expiresAt) {
      if (this.current === 'angry') {
        this.pokeTimestamps = [];
      }
      this.transition('neutral', 0, 0, Infinity, now, true);
    }

    // Idle -> sleepy
    if (this.current === 'neutral' && now - this.lastActivityAt >= IDLE_SLEEP_MS) {
      this.transition('sleepy', 0, 500, Infinity, now, true);
    }

    return this.current;
  }

  private transition(
    next: ExpressionName,
    nextPriority: EmotionPriority,
    holdMs: number,
    ttlMs: number,
    now: number,
    force = false
  ) {
    if (!force) {
      if (nextPriority < this.priority && now < this.expiresAt) return;
      if (now < this.minHoldUntil && nextPriority <= this.priority) return;
    }

    if (this.current === next) {
      // Never extend angry beyond its 2s cap; refresh TTL for other states without re-triggering blink
      if (next !== 'angry') {
        this.expiresAt = ttlMs === Infinity ? Infinity : Math.max(this.expiresAt, now + ttlMs);
      }
      return;
    }

    this.current = next;
    this.priority = nextPriority;
    this.stateStartedAt = now;
    this.minHoldUntil = now + holdMs;
    this.expiresAt = ttlMs === Infinity ? Infinity : now + ttlMs;
  }
}
