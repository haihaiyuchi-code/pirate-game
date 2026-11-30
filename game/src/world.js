// The sea itself: the player's sloop, enemy sloops, treasure, hazards and cannonballs.
// The world steps in fixed 1/60 s slices from a control object {turn, sail, fire, aim}; it
// never reads the keyboard or the canvas, so the screenshot pilot can drive it exactly.
import {
  BARREL, ENEMY, EVENT_GOLD, EVENT_HIT, EVENT_OVER, EVENT_SINK, EVENT_WAVE, EVENT_WIN,
  MAX_WAVE, PLAYER, ROCK, SEA, STEP, TREASURE, WHIRLPOOL, WIN_GOLD,
} from './config.js';

const TAU = Math.PI * 2;

function angleTo(ax, ay, bx, by) {
  return Math.atan2(by - ay, bx - ax);
}

function angleDiff(a, b) {
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}

function dist(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

const ENEMY_NAMES = ['Crimson Corsair', 'Black Barnacle', 'Widow’s Revenge', 'Salted Eel', 'Grim Galleon', 'Scurvy Jack'];
const ISLAND_NAMES = ['Tortuga', 'Isle of Skulls', 'Rum Cay', 'Dead Man’s Cove', 'Parrot Bay'];

export function createWorld(random) {
  let state;

  function placeIslands() {
    const islands = [];
    for (let i = 0; i < 5; i += 1) {
      islands.push({
        x: 500 + random.range(0, SEA.width - 1000),
        y: 450 + random.range(0, SEA.height - 900),
        r: random.range(90, 150),
        name: ISLAND_NAMES[i % ISLAND_NAMES.length],
        palms: Math.floor(random.range(3, 7)),
      });
    }
    return islands;
  }

  function placeRocks(islands) {
    const rocks = [];
    for (let i = 0; i < 14; i += 1) {
      const x = random.range(200, SEA.width - 200);
      const y = random.range(200, SEA.height - 200);
      if (islands.some((is) => dist(x, y, is.x, is.y) < is.r + 120)) continue;
      rocks.push({ x, y, r: random.range(18, 34) });
    }
    return rocks;
  }

  function placeWhirlpools() {
    const pools = [];
    for (let i = 0; i < 4; i += 1) {
      pools.push({ x: random.range(400, SEA.width - 400), y: random.range(400, SEA.height - 400), r: WHIRLPOOL.r, spin: random.range(0, TAU) });
    }
    return pools;
  }

  function placeTreasures(islands) {
    // One golden X on each island's shore, and two drifting in open water.
    const treasures = islands.map((is) => ({
      x: is.x + Math.cos(is.r) * (is.r + 55),
      y: is.y + Math.sin(is.r * 2.1) * (is.r + 55),
      taken: false,
      bob: random.range(0, TAU),
    }));
    for (let i = 0; i < 2; i += 1) {
      treasures.push({ x: random.range(500, SEA.width - 500), y: random.range(500, SEA.height - 500), taken: false, bob: random.range(0, TAU) });
    }
    return treasures;
  }

  function spawnEnemy(wave) {
    const side = Math.floor(random.range(0, 4));
    const margin = 420;
    let x;
    let y;
    const px = state.player.x;
    const py = state.player.y;
    if (side === 0) { x = px + random.range(-700, 700); y = py - margin; }
    else if (side === 1) { x = px + random.range(-700, 700); y = py + margin; }
    else if (side === 2) { x = px - margin; y = py + random.range(-500, 500); }
    else { x = px + margin; y = py + random.range(-500, 500); }
    x = Math.max(80, Math.min(SEA.width - 80, x));
    y = Math.max(80, Math.min(SEA.height - 80, y));
    state.enemies.push({
      x, y,
      angle: angleTo(x, y, px, py),
      hull: ENEMY.hull + Math.floor(wave / 2),
      maxHull: ENEMY.hull + Math.floor(wave / 2),
      cooldown: random.range(1, 2.5),
      name: random.pick(ENEMY_NAMES),
      sailPhase: random.range(0, TAU),
      flash: 0,
    });
  }

  function spawnBarrel() {
    state.barrels.push({
      x: state.player.x + random.range(-500, 500),
      y: state.player.y + random.range(-350, 350),
      bob: random.range(0, TAU),
      taken: false,
    });
  }

  function firePlayer(aimWorld) {
    const p = state.player;
    if (p.cannonballs <= 0 || p.cooldown > 0) return;
    let dir = p.angle;
    if (aimWorld) {
      const want = angleTo(p.x, p.y, aimWorld.x, aimWorld.y);
      if (Math.abs(angleDiff(p.angle, want)) <= PLAYER.arcHalfAngle + 0.25) dir = want;
    } else {
      // No aim: fire at the nearest enemy inside the arc.
      let best = null;
      let bestD = PLAYER.ballRange;
      for (const e of state.enemies) {
        const d = dist(p.x, p.y, e.x, e.y);
        if (d < bestD && Math.abs(angleDiff(p.angle, angleTo(p.x, p.y, e.x, e.y))) <= PLAYER.arcHalfAngle) {
          best = e;
          bestD = d;
        }
      }
      if (best) dir = angleTo(p.x, p.y, best.x, best.y);
    }
    p.cooldown = PLAYER.fireCooldown;
    p.cannonballs -= 1;
    for (const off of [-0.09, 0, 0.09]) {
      state.balls.push({
        x: p.x + Math.cos(p.angle) * 30,
        y: p.y + Math.sin(p.angle) * 30,
        vx: Math.cos(dir + off) * PLAYER.ballSpeed,
        vy: Math.sin(dir + off) * PLAYER.ballSpeed,
        fromPlayer: true,
        life: PLAYER.ballRange / PLAYER.ballSpeed,
      });
    }
    state.shotsFired += 1;
  }

  function fireEnemy(e) {
    const p = state.player;
    const dir = angleTo(e.x, e.y, p.x, p.y);
    e.cooldown = ENEMY.fireCooldown * (0.85 + random.next() * 0.3);
    for (const off of [-0.07, 0.07]) {
      state.balls.push({
        x: e.x + Math.cos(dir) * 28,
        y: e.y + Math.sin(dir) * 28,
        vx: Math.cos(dir + off) * ENEMY.ballSpeed,
        vy: Math.sin(dir + off) * ENEMY.ballSpeed,
        fromPlayer: false,
        life: ENEMY.fireRange / ENEMY.ballSpeed,
      });
    }
  }

  function burst(x, y, color, n, speed) {
    for (let i = 0; i < n; i += 1) {
      const a = random.range(0, TAU);
      const s = random.range(speed * 0.3, speed);
      state.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: random.range(0.4, 0.9), maxLife: 0.9, color, size: random.range(2, 6) });
    }
  }

  function damagePlayer(amount) {
    const p = state.player;
    if (state.over) return EVENT_OVER;
    p.hull -= amount;
    p.crew = Math.max(0, p.crew - (amount >= 10 ? 1 : 0));
    p.flash = 0.35;
    burst(p.x, p.y, '#ffb347', 10, 120);
    if (p.hull <= 0) {
      p.hull = 0;
      state.over = true;
      state.won = false;
      burst(p.x, p.y, '#ff7b00', 40, 220);
      burst(p.x, p.y, '#ffffff', 20, 160);
      return EVENT_HIT | EVENT_OVER;
    }
    return EVENT_HIT;
  }

  function reset() {
    state = {
      time: 0,
      score: 0,
      gold: 0,
      wave: 1,
      kills: 0,
      treasuresFound: 0,
      shotsFired: 0,
      shotsHit: 0,
      over: false,
      won: false,
      waveBanner: 0,
      waveBannerText: '',
      player: {
        x: SEA.width / 2, y: SEA.height / 2,
        angle: -Math.PI / 2,
        speed: 0,
        sailLevel: 1,
        hull: PLAYER.hull,
        crew: PLAYER.crew,
        cannonballs: PLAYER.cannonballs,
        cooldown: 0,
        flash: 0,
        wake: 0,
      },
      enemies: [],
      balls: [],
      barrels: [],
      particles: [],
      floats: [],
      islands: placeIslands(),
      rocks: [],
      pools: [],
      treasures: [],
      camera: { x: SEA.width / 2, y: SEA.height / 2 },
    };
    state.rocks = placeRocks(state.islands);
    state.pools = placeWhirlpools();
    state.treasures = placeTreasures(state.islands);
    for (let i = 0; i < 2; i += 1) spawnEnemy(1);
    state.waveBanner = 2.5;
    state.waveBannerText = 'Wave 1 — enemy sails on the horizon!';
  }

  function floatText(x, y, text, color) {
    state.floats.push({ x, y, text, color, life: 1.4 });
  }

  function step(dt, ctl, demo) {
    if (state.over) return EVENT_OVER;
    let events = 0;
    const p = state.player;
    state.time += dt;
    if (state.waveBanner > 0) state.waveBanner -= dt;

    // Steering and sails.
    p.angle += ctl.turn * PLAYER.turnRate * dt;
    p.sailLevel = Math.max(0, Math.min(3, p.sailLevel + ctl.sail * dt * 1.6));
    const targetSpeed = (p.sailLevel / 3) * PLAYER.maxSpeed;
    p.speed += (targetSpeed - p.speed) * Math.min(1, dt * 1.2);
    p.x += Math.cos(p.angle) * p.speed * dt;
    p.y += Math.sin(p.angle) * p.speed * dt;
    p.x = Math.max(60, Math.min(SEA.width - 60, p.x));
    p.y = Math.max(60, Math.min(SEA.height - 60, p.y));
    p.wake += dt * (0.5 + p.speed / 60);
    if (p.cooldown > 0) p.cooldown -= dt;
    if (p.flash > 0) p.flash -= dt;
    if (ctl.fire) firePlayer(ctl.aim);

    // Whirlpools drag the ship and chew the hull.
    for (const pool of state.pools) {
      const d = dist(p.x, p.y, pool.x, pool.y);
      if (d < pool.r + 120) {
        const pull = WHIRLPOOL.pull * (1 - d / (pool.r + 120)) * dt;
        p.x += ((pool.x - p.x) / (d || 1)) * pull;
        p.y += ((pool.y - p.y) / (d || 1)) * pull;
        if (d < pool.r) events |= damagePlayer(WHIRLPOOL.damage * dt);
      }
      pool.spin += dt * 1.5;
    }

    // Rocks: a hard bump costs hull and crew.
    for (const rock of state.rocks) {
      const d = dist(p.x, p.y, rock.x, rock.y);
      if (d < rock.r + PLAYER.radius) {
        events |= damagePlayer(ROCK.damage);
        const push = angleTo(rock.x, rock.y, p.x, p.y);
        p.x = rock.x + Math.cos(push) * (rock.r + PLAYER.radius + 2);
        p.y = rock.y + Math.sin(push) * (rock.r + PLAYER.radius + 2);
        p.speed *= 0.4;
      }
    }

    // Treasure: sail over the golden X.
    for (const t of state.treasures) {
      if (t.taken) continue;
      t.bob += dt;
      if (dist(p.x, p.y, t.x, t.y) < TREASURE.radius) {
        t.taken = true;
        state.gold += TREASURE.gold;
        state.score += TREASURE.score;
        state.treasuresFound += 1;
        events |= EVENT_GOLD;
        floatText(t.x, t.y - 30, `+${TREASURE.gold} gold!`, '#ffd94a');
        burst(t.x, t.y, '#ffd94a', 24, 160);
        if (state.gold >= WIN_GOLD) {
          state.over = true;
          state.won = true;
          return events | EVENT_WIN | EVENT_OVER;
        }
      }
    }

    // Barrels: salvage cannonballs and a crew hand.
    for (const b of state.barrels) {
      if (b.taken) continue;
      b.bob += dt;
      if (dist(p.x, p.y, b.x, b.y) < BARREL.radius + PLAYER.radius) {
        b.taken = true;
        p.cannonballs += BARREL.cannonballs;
        p.crew = Math.min(16, p.crew + BARREL.crew);
        state.score += 25;
        floatText(b.x, b.y - 20, `+${BARREL.cannonballs} cannonballs`, '#9fd8ff');
      }
    }

    // Enemies: close in, hold a firing line, shoot when in range.
    for (const e of state.enemies) {
      const d = dist(e.x, e.y, p.x, p.y);
      const want = angleTo(e.x, e.y, p.x, p.y);
      const diff = angleDiff(e.angle, want);
      e.angle += Math.max(-ENEMY.turnRate * dt, Math.min(ENEMY.turnRate * dt, diff));
      const speed = d > 320 ? ENEMY.speed : ENEMY.speed * 0.45;
      e.x += Math.cos(e.angle) * speed * dt;
      e.y += Math.sin(e.angle) * speed * dt;
      e.x = Math.max(60, Math.min(SEA.width - 60, e.x));
      e.y = Math.max(60, Math.min(SEA.height - 60, e.y));
      e.sailPhase += dt * 3;
      if (e.flash > 0) e.flash -= dt;
      e.cooldown -= dt;
      if (e.cooldown <= 0 && d < ENEMY.fireRange) fireEnemy(e);
      // Ramming an enemy hurts both hulls.
      if (d < ENEMY.radius + PLAYER.radius) {
        events |= damagePlayer(8);
        e.hull -= 1;
        const push = angleTo(e.x, e.y, p.x, p.y);
        p.x = e.x + Math.cos(push) * (ENEMY.radius + PLAYER.radius + 4);
        p.y = e.y + Math.sin(push) * (ENEMY.radius + PLAYER.radius + 4);
      }
    }

    // Cannonballs fly, splash out, or hit.
    for (const b of state.balls) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.life <= 0) {
        b.dead = true;
        burst(b.x, b.y, '#cfe8ff', 5, 60);
        continue;
      }
      if (b.fromPlayer) {
        for (const e of state.enemies) {
          if (e.hull > 0 && dist(b.x, b.y, e.x, e.y) < ENEMY.radius + 4) {
            b.dead = true;
            e.hull -= 1;
            e.flash = 0.25;
            state.shotsHit += 1;
            state.score += 20;
            burst(b.x, b.y, '#ffb347', 12, 140);
            if (e.hull <= 0) {
              state.kills += 1;
              state.gold += ENEMY.gold;
              state.score += ENEMY.score;
              events |= EVENT_SINK;
              floatText(e.x, e.y - 30, `Sunk! +${ENEMY.gold} gold`, '#ffd94a');
              burst(e.x, e.y, '#ff7b00', 36, 220);
              burst(e.x, e.y, '#5a3a1a', 20, 120);
              if (random.next() < 0.6) spawnBarrel();
            }
            break;
          }
        }
      } else if (dist(b.x, b.y, p.x, p.y) < PLAYER.radius + 4) {
        b.dead = true;
        events |= damagePlayer(4);
      }
    }
    state.balls = state.balls.filter((b) => !b.dead);
    state.enemies = state.enemies.filter((e) => e.hull > 0);
    state.barrels = state.barrels.filter((b) => !b.taken);

    // Particles and floating texts age out.
    for (const pt of state.particles) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
    }
    state.particles = state.particles.filter((pt) => pt.life > 0);
    for (const f of state.floats) {
      f.y -= 24 * dt;
      f.life -= dt;
    }
    state.floats = state.floats.filter((f) => f.life > 0);

    // Wave cleared: bonus gold, tougher next wave, more sails on the horizon.
    if (state.enemies.length === 0 && !state.over) {
      const bonus = 50 + state.wave * 25;
      state.gold += bonus;
      state.score += bonus;
      state.wave += 1;
      if (state.wave > MAX_WAVE) {
        state.over = true;
        state.won = true;
        return events | EVENT_WIN | EVENT_OVER;
      }
      const count = Math.min(2 + state.wave, 6);
      for (let i = 0; i < count; i += 1) spawnEnemy(state.wave);
      state.waveBanner = 2.5;
      state.waveBannerText = `Wave ${state.wave} — ${count} enemy sails on the horizon!`;
      events |= EVENT_WAVE;
      if (state.gold >= WIN_GOLD) {
        state.over = true;
        state.won = true;
        return events | EVENT_WIN | EVENT_OVER;
      }
    }

    // Camera follows the ship.
    state.camera.x = p.x;
    state.camera.y = p.y;
    return events;
  }

  reset();

  /** Put the world back to a snapshot taken earlier (used by the screenshot pilot to rewind
   *  a run that ended a moment too soon, so the frame shows live play). */
  function restore(snapshot) {
    state = structuredClone(snapshot);
  }

  return {
    get state() {
      return state;
    },
    reset,
    step,
    restore,
  };
}
