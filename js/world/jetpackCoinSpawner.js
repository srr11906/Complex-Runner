/**
 * COMPLEX RUNNER - Dedicated Jetpack Sky Coin Spawn Algorithm
 * Keeps aerial coin choreography completely decoupled from ground obstacle/coin logic.
 * - ZERO diagonal/curved coins between lanes: every coin snaps strictly to rawLanes[0|1|2].
 * - Continuous 7.5m spacing across [0, 60) with zero empty breather gaps.
 * - Adjacent lane transitions happen cleanly at chunk boundaries only.
 */

export class JetpackCoinSpawner {
  constructor(config = {}) {
    this.baseAltitude = config.JETPACK_ALTITUDE ?? 8.2;
    this.chunkLength = config.CHUNK_LENGTH ?? 60.0;
    this.coinSpacing = 7.5; // 8 coins per 60m chunk: z = 0, 7.5, ..., 52.5 -> connects directly to next z = 0
    this.twinChance = 0.16;
    this.laneChangeChance = 0.55;
    this.reset();
  }

  reset() {
    this._currentLane = 1;
    this._lastPattern = "straight";
    this._phase = 0;
  }

  /**
   * Populate a continuous, strictly lane-aligned stream of sky coins for a 60m chunk.
   * @param {Object} chunkData
   * @param {number[]} rawLanes - [leftX, centerX, rightX]
   * @param {boolean} isJetpackActive
   * @param {Function} acquireCoin - (chunkData, x, y, z, isSkyCoin, visible) => coin
   * @returns {{ pattern: string, count: number, startLane: number, endLane: number }}
   */
  populateChunk(chunkData, rawLanes, isJetpackActive, acquireCoin) {
    if (!Array.isArray(rawLanes) || rawLanes.length < 3) {
      return { pattern: "none", count: 0, startLane: this._currentLane, endLane: this._currentLane };
    }

    // Choose whether to stay straight or cleanly step to an adjacent lane AT the chunk boundary
    const startLane = this._currentLane;
    const lane = Math.random() < this.laneChangeChance
      ? this._pickAdjacentLane(startLane)
      : startLane;
    const laneX = rawLanes[lane]; // Strictly centered on a discrete lane — never between lanes!

    const pattern = this._choosePattern();
    const num = Math.max(6, Math.round(this.chunkLength / this.coinSpacing));
    const step = this.chunkLength / num;
    let count = 0;

    if (pattern === "twin") {
      // Straight parallel double-lane bonus (two exact discrete lanes, zero diagonal curve)
      const partnerLane = this._pickAdjacentLane(lane);
      const partnerX = rawLanes[partnerLane];
      for (let i = 0; i < num; i++) {
        const z = i * step;
        acquireCoin(chunkData, laneX, this.baseAltitude, z, true, isJetpackActive);
        acquireCoin(chunkData, partnerX, this.baseAltitude, z, true, isJetpackActive);
        count += 2;
      }
      this._currentLane = lane;
    } else if (pattern === "wave") {
      // Strictly straight lane with subtle vertical ripple (always within pickup radius)
      const phase = this._phase;
      for (let i = 0; i < num; i++) {
        const z = i * step;
        const t = i / num;
        const y = this.baseAltitude + Math.sin(t * Math.PI * 2 + phase) * 0.25;
        acquireCoin(chunkData, laneX, y, z, true, isJetpackActive);
        count++;
      }
      this._phase = (this._phase + Math.PI * 0.5) % (Math.PI * 2);
      this._currentLane = lane;
    } else {
      // Crisp dead-straight lane ribbon at exact JETPACK_ALTITUDE
      for (let i = 0; i < num; i++) {
        const z = i * step;
        acquireCoin(chunkData, laneX, this.baseAltitude, z, true, isJetpackActive);
        count++;
      }
      this._currentLane = lane;
    }

    this._lastPattern = pattern;
    return { pattern, count, startLane, endLane: this._currentLane };
  }

  _choosePattern() {
    const r = Math.random();
    if (this._lastPattern !== "twin" && r < this.twinChance) {
      return "twin";
    }
    if (r < 0.45) return "wave";
    return "straight";
  }

  _pickAdjacentLane(lane) {
    const candidates = lane === 0 ? [1] : lane === 2 ? [1] : [0, 2];
    return candidates[Math.floor(Math.random() * candidates.length)];
  }
}
