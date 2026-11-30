// Everything the player sees, painted on one canvas: the charted sea, the ships, the cannon
// arc on the water, the crew and cargo panel, and the title, pause and ending screens.
// The renderer only reads state; it never changes it.
import { BARREL, ENEMY, PLAYER, SEA, TREASURE, VIEW, WIN_GOLD } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const TAU = Math.PI * 2;

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;

  function toScreen(state, x, y) {
    return {
      x: x - state.camera.x + VIEW.width / 2,
      y: y - state.camera.y + VIEW.height / 2,
    };
  }

  function onScreen(state, x, y, margin) {
    const s = toScreen(state, x, y);
    return s.x > -margin && s.x < VIEW.width + margin && s.y > -margin && s.y < VIEW.height + margin;
  }

  function drawSea(state) {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    g.addColorStop(0, '#0e4d6e');
    g.addColorStop(0.5, '#0a3d5c');
    g.addColorStop(1, '#083049');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);

    // Chart grid, faint, scrolling with the camera.
    ctx.strokeStyle = 'rgba(190, 225, 245, 0.07)';
    ctx.lineWidth = 1;
    const grid = 160;
    const ox = (-state.camera.x + VIEW.width / 2) % grid;
    const oy = (-state.camera.y + VIEW.height / 2) % grid;
    ctx.beginPath();
    for (let x = ox; x < VIEW.width; x += grid) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, VIEW.height);
    }
    for (let y = oy; y < VIEW.height; y += grid) {
      ctx.moveTo(0, y);
      ctx.lineTo(VIEW.width, y);
    }
    ctx.stroke();

    // Rolling wave crests.
    ctx.strokeStyle = 'rgba(160, 210, 235, 0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 26; i += 1) {
      const wx = ((i * 317 + state.time * 22) % (VIEW.width + 200)) - 100;
      const wy = (i * 197) % VIEW.height;
      ctx.moveTo(wx, wy);
      ctx.quadraticCurveTo(wx + 18, wy - 7, wx + 38, wy);
    }
    ctx.stroke();

    // Dotted trade routes across the chart.
    ctx.strokeStyle = 'rgba(255, 217, 74, 0.28)';
    ctx.setLineDash([2, 12]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (const is of state.islands) {
      const a = toScreen(state, is.x, is.y);
      if (a.x < -200 || a.x > VIEW.width + 200 || a.y < -200 || a.y > VIEW.height + 200) continue;
      ctx.moveTo(VIEW.width / 2, VIEW.height / 2);
      ctx.lineTo(a.x, a.y);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Compass rose, fixed to the chart's bottom-right corner.
    drawCompass(VIEW.width - 92, VIEW.height - 92, 58);
  }

  function drawCompass(x, y, r) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(8, 30, 46, 0.55)';
    ctx.beginPath();
    ctx.arc(0, 0, r + 10, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 217, 74, 0.8)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, r + 10, 0, TAU);
    ctx.stroke();
    for (let i = 0; i < 8; i += 1) {
      const a = (i * Math.PI) / 4;
      const len = i % 2 === 0 ? r : r * 0.55;
      ctx.fillStyle = i === 0 ? '#ff5a4e' : '#ffd94a';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a - 0.09) * len * 0.3, Math.sin(a - 0.09) * len * 0.3);
      ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
      ctx.lineTo(Math.cos(a + 0.09) * len * 0.3, Math.sin(a + 0.09) * len * 0.3);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#eaf6ff';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('N', 0, -r - 24);
    ctx.restore();
  }

  function drawIsland(state, is) {
    const s = toScreen(state, is.x, is.y);
    if (!onScreen(state, is.x, is.y, is.r + 80)) return;
    ctx.fillStyle = '#c9a86a';
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, is.r, is.r * 0.72, 0.3, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#3f8f4f';
    ctx.beginPath();
    ctx.ellipse(s.x, s.y - 6, is.r * 0.78, is.r * 0.55, 0.3, 0, TAU);
    ctx.fill();
    // Palm trees.
    ctx.strokeStyle = '#2c6b34';
    ctx.lineWidth = 3;
    for (let i = 0; i < is.palms; i += 1) {
      const px = s.x + Math.cos(i * 2.4) * is.r * 0.45;
      const py = s.y + Math.sin(i * 2.4) * is.r * 0.3;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + 4, py - 16);
      ctx.stroke();
      ctx.fillStyle = '#2c6b34';
      for (let f = 0; f < 4; f += 1) {
        const fa = -Math.PI / 2 + (f - 1.5) * 0.6;
        ctx.beginPath();
        ctx.ellipse(px + 4 + Math.cos(fa) * 10, py - 16 + Math.sin(fa) * 6, 11, 3.5, fa, 0, TAU);
        ctx.fill();
      }
    }
    ctx.fillStyle = '#f4e3c0';
    ctx.font = 'italic 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(is.name, s.x, s.y + is.r * 0.55);
  }

  function drawShip(x, y, angle, scale, opts) {
    const { hullColor, sailColor, flagColor, name, flash } = opts;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);
    // Wake.
    ctx.fillStyle = 'rgba(220, 240, 255, 0.35)';
    ctx.beginPath();
    ctx.ellipse(-30, 0, 22, 9, 0, 0, TAU);
    ctx.fill();
    // Hull: a long wooden sloop with a raised bow and stern.
    ctx.fillStyle = flash > 0 ? '#ffffff' : hullColor;
    ctx.beginPath();
    ctx.moveTo(34, 0);
    ctx.quadraticCurveTo(20, -13, -8, -12);
    ctx.quadraticCurveTo(-30, -11, -34, -4);
    ctx.lineTo(-34, 4);
    ctx.quadraticCurveTo(-30, 11, -8, 12);
    ctx.quadraticCurveTo(20, 13, 34, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(30, 18, 8, 0.6)';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Deck planks.
    ctx.strokeStyle = 'rgba(30, 18, 8, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-20, -8);
    ctx.lineTo(24, -8);
    ctx.moveTo(-20, 8);
    ctx.lineTo(24, 8);
    ctx.stroke();
    // Masts and sails.
    ctx.strokeStyle = '#4a2f18';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(6, 0);
    ctx.lineTo(6, -34);
    ctx.moveTo(-16, 0);
    ctx.lineTo(-16, -26);
    ctx.stroke();
    ctx.fillStyle = sailColor;
    ctx.beginPath();
    ctx.moveTo(6, -34);
    ctx.quadraticCurveTo(24, -18, 6, -4);
    ctx.quadraticCurveTo(-8, -18, 6, -34);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-16, -26);
    ctx.quadraticCurveTo(-2, -14, -16, -3);
    ctx.quadraticCurveTo(-26, -14, -16, -26);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(30, 18, 8, 0.4)';
    ctx.lineWidth = 1;
    ctx.stroke();
    // Skull-and-crossbones flag on the mainmast.
    ctx.fillStyle = flagColor;
    ctx.beginPath();
    ctx.moveTo(6, -34);
    ctx.lineTo(24, -30);
    ctx.lineTo(6, -26);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    if (name) {
      ctx.fillStyle = 'rgba(234, 246, 255, 0.9)';
      ctx.font = 'bold 12px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(name, x, y - 44);
    }
  }

  function drawCannonArc(state) {
    const p = state.player;
    const s = toScreen(state, p.x, p.y);
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(p.angle);
    // The firing arc on the water: a dashed sector ahead of the bow.
    ctx.fillStyle = 'rgba(255, 217, 74, 0.10)';
    ctx.strokeStyle = 'rgba(255, 217, 74, 0.75)';
    ctx.setLineDash([10, 8]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, PLAYER.ballRange, -PLAYER.arcHalfAngle, PLAYER.arcHalfAngle);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);
    // Range ticks.
    ctx.strokeStyle = 'rgba(255, 217, 74, 0.5)';
    ctx.beginPath();
    ctx.arc(0, 0, PLAYER.ballRange * 0.66, -PLAYER.arcHalfAngle, PLAYER.arcHalfAngle);
    ctx.stroke();
    ctx.restore();
  }

  function drawBalls(state) {
    for (const b of state.balls) {
      const s = toScreen(state, b.x, b.y);
      ctx.fillStyle = '#1a1a1a';
      ctx.beginPath();
      ctx.arc(s.x, s.y, 5, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 180, 60, 0.8)';
      ctx.beginPath();
      ctx.arc(s.x - b.vx * 0.008, s.y - b.vy * 0.008, 2.5, 0, TAU);
      ctx.fill();
    }
  }

  function drawTreasure(state, t) {
    if (t.taken) return;
    const s = toScreen(state, t.x, t.y);
    if (!onScreen(state, t.x, t.y, 90)) return;
    const bob = Math.sin(t.bob) * 4;
    ctx.save();
    ctx.translate(s.x, s.y + bob);
    ctx.fillStyle = 'rgba(255, 217, 74, 0.18)';
    ctx.beginPath();
    ctx.arc(0, 0, 46, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#ffd94a';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-16, -16);
    ctx.lineTo(16, 16);
    ctx.moveTo(16, -16);
    ctx.lineTo(-16, 16);
    ctx.stroke();
    ctx.fillStyle = '#ffd94a';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('X MARKS THE SPOT', 0, 62);
    ctx.restore();
  }

  function drawBarrel(state, b) {
    const s = toScreen(state, b.x, b.y);
    if (!onScreen(state, b.x, b.y, 60)) return;
    ctx.save();
    ctx.translate(s.x, s.y + Math.sin(b.bob) * 3);
    ctx.fillStyle = '#7a4a22';
    ctx.beginPath();
    ctx.ellipse(0, 0, 13, 10, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#3d240f';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-12, -3);
    ctx.lineTo(12, -3);
    ctx.moveTo(-12, 3);
    ctx.lineTo(12, 3);
    ctx.stroke();
    ctx.restore();
  }

  function drawRocksAndPools(state) {
    for (const r of state.rocks) {
      const s = toScreen(state, r.x, r.y);
      if (!onScreen(state, r.x, r.y, 80)) continue;
      ctx.fillStyle = '#5d6b76';
      ctx.beginPath();
      ctx.moveTo(s.x - r.r, s.y + r.r * 0.4);
      ctx.lineTo(s.x - r.r * 0.4, s.y - r.r * 0.8);
      ctx.lineTo(s.x + r.r * 0.5, s.y - r.r * 0.6);
      ctx.lineTo(s.x + r.r, s.y + r.r * 0.4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.moveTo(s.x - r.r * 0.4, s.y - r.r * 0.8);
      ctx.lineTo(s.x + r.r * 0.5, s.y - r.r * 0.6);
      ctx.lineTo(s.x + r.r * 0.2, s.y - r.r * 0.2);
      ctx.lineTo(s.x - r.r * 0.2, s.y - r.r * 0.3);
      ctx.closePath();
      ctx.fill();
    }
    for (const pool of state.pools) {
      const s = toScreen(state, pool.x, pool.y);
      if (!onScreen(state, pool.x, pool.y, 160)) continue;
      ctx.strokeStyle = 'rgba(120, 200, 240, 0.55)';
      ctx.lineWidth = 3;
      for (let ring = 1; ring <= 3; ring += 1) {
        ctx.beginPath();
        const rr = (pool.r * ring) / 3;
        for (let a = 0; a <= TAU; a += 0.35) {
          const rad = rr * (1 - (a / TAU) * 0.25);
          const px = s.x + Math.cos(a + pool.spin + ring) * rad;
          const py = s.y + Math.sin(a + pool.spin + ring) * rad;
          if (a === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
    }
  }

  function drawParticles(state) {
    for (const pt of state.particles) {
      const s = toScreen(state, pt.x, pt.y);
      ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, pt.size, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.font = 'bold 17px Georgia, serif';
    ctx.textAlign = 'center';
    for (const f of state.floats) {
      const s = toScreen(state, f.x, f.y);
      ctx.globalAlpha = clamp(f.life, 0, 1);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, s.x, s.y);
    }
    ctx.globalAlpha = 1;
  }

  // The crew and cargo panel: hull, crew, gold, cannonballs, score, wave, time.
  function drawPanel(state, best) {
    const p = state.player;
    ctx.save();
    ctx.fillStyle = 'rgba(6, 24, 38, 0.82)';
    ctx.strokeStyle = 'rgba(255, 217, 74, 0.65)';
    ctx.lineWidth = 2;
    roundRect(16, 16, 268, 208, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd94a';
    ctx.font = 'bold 19px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText('⚓ CREW & CARGO', 32, 44);
    ctx.font = '16px Georgia, serif';
    ctx.fillStyle = '#eaf6ff';
    ctx.fillText(`Crew: ${'♥'.repeat(Math.max(0, p.crew))}${'·'.repeat(Math.max(0, 16 - p.crew))}  ${p.crew}/16`, 32, 72);
    ctx.fillText(`Gold: ${state.gold} / ${WIN_GOLD}  🪙`, 32, 98);
    ctx.fillText(`Cannonballs: ${p.cannonballs}  💣`, 32, 124);
    ctx.fillText(`Score: ${state.score}   Best: ${Math.max(best, state.score)}`, 32, 150);
    ctx.fillText(`Wave: ${state.wave}   Sunk: ${state.kills}   🏴‍☠️`, 32, 176);
    // Hull bar.
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    roundRect(32, 188, 200, 16, 8);
    ctx.fill();
    ctx.fillStyle = p.hull > 65 ? '#58c96b' : p.hull > 32 ? '#ffb347' : '#ff5a4e';
    roundRect(32, 188, 200 * clamp(p.hull / PLAYER.hull, 0, 1), 16, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(`HULL ${Math.ceil(p.hull)}`, 132, 200);
    ctx.restore();

    // Top-right: the goal.
    ctx.save();
    ctx.fillStyle = 'rgba(6, 24, 38, 0.82)';
    ctx.strokeStyle = 'rgba(255, 217, 74, 0.65)';
    ctx.lineWidth = 2;
    roundRect(VIEW.width - 296, 16, 280, 54, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd94a';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText('🏴  GOAL: 1000 gold to become', VIEW.width - 280, 38);
    ctx.fillText('a Pirate Legend — or sink 5 waves!', VIEW.width - 280, 60);
    ctx.restore();
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawWaveBanner(state) {
    if (state.waveBanner <= 0) return;
    ctx.save();
    ctx.globalAlpha = clamp(state.waveBanner, 0, 1);
    ctx.fillStyle = 'rgba(6, 24, 38, 0.85)';
    const w = 560;
    roundRect((VIEW.width - w) / 2, 84, w, 52, 12);
    ctx.fill();
    ctx.strokeStyle = '#ffd94a';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#ffd94a';
    ctx.font = 'bold 22px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.waveBannerText, VIEW.width / 2, 118);
    ctx.restore();
  }

  function drawHint() {
    ctx.fillStyle = 'rgba(234, 246, 255, 0.75)';
    ctx.font = '15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('← → steer    ↑ ↓ sails    Space / click: fire cannons    P: pause    M: mute', VIEW.width / 2, VIEW.height - 18);
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(4, 18, 30, 0.62)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd94a';
    ctx.font = 'bold 76px Georgia, serif';
    ctx.fillText('🏴‍☠️ TIDE OF TREASURE', VIEW.width / 2, 250);
    ctx.fillStyle = '#eaf6ff';
    ctx.font = 'italic 26px Georgia, serif';
    ctx.fillText('Captain Mara Vane and the Gilded Gull sail for 1000 gold', VIEW.width / 2, 298);
    ctx.font = '19px Georgia, serif';
    ctx.fillText('Sink enemy sloops • Dig up the golden X • Mind the rocks and whirlpools', VIEW.width / 2, 348);
    ctx.fillText('Steer with ← → • Work the sails with ↑ ↓ • Fire with Space or a mouse click', VIEW.width / 2, 382);
    ctx.fillStyle = '#ffd94a';
    ctx.font = 'bold 24px Georgia, serif';
    const blink = Math.floor(state.time * 2) % 2 === 0 ? '▶  PRESS ENTER OR CLICK TO SET SAIL  ◀' : 'PRESS ENTER OR CLICK TO SET SAIL';
    ctx.fillText(blink, VIEW.width / 2, 448);
    ctx.fillStyle = '#eaf6ff';
    ctx.font = '17px Georgia, serif';
    if (best > 0) ctx.fillText(`Best score: ${best}`, VIEW.width / 2, 492);
    ctx.fillText('A complete original pirate game — no network, no downloads, just the open sea.', VIEW.width / 2, 522);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(4, 18, 30, 0.72)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = '#ffd94a';
    ctx.font = 'bold 54px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('⚓ BECALMED — PAUSED', VIEW.width / 2, VIEW.height / 2 - 10);
    ctx.fillStyle = '#eaf6ff';
    ctx.font = '20px Georgia, serif';
    ctx.fillText('Press P or Enter to sail on.', VIEW.width / 2, VIEW.height / 2 + 34);
  }

  function drawOver(state, best) {
    const won = state.won;
    ctx.fillStyle = won ? 'rgba(20, 40, 8, 0.78)' : 'rgba(20, 6, 10, 0.8)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd94a';
    ctx.font = 'bold 64px Georgia, serif';
    ctx.fillText(won ? '🏆 PIRATE LEGEND!' : '💀 SUNK TO THE DEEP', VIEW.width / 2, 240);
    ctx.fillStyle = '#eaf6ff';
    ctx.font = '24px Georgia, serif';
    ctx.fillText(
      won ? 'The Gilded Gull sails home laden with gold — the sea sings your name.' : 'The Gilded Gull went down with all hands. The sea keeps its secrets.',
      VIEW.width / 2, 292,
    );
    ctx.font = '21px Georgia, serif';
    const accuracy = state.shotsFired > 0 ? Math.round((100 * state.shotsHit) / state.shotsFired) : 0;
    ctx.fillText(`Score: ${state.score}   •   Gold: ${state.gold}   •   Ships sunk: ${state.kills}`, VIEW.width / 2, 350);
    ctx.fillText(`Treasures found: ${state.treasuresFound}   •   Cannon accuracy: ${accuracy}%   •   Best: ${Math.max(best, state.score)}`, VIEW.width / 2, 386);
    ctx.fillStyle = '#ffd94a';
    ctx.font = 'bold 23px Georgia, serif';
    ctx.fillText('Press R or Enter to sail again', VIEW.width / 2, 448);
  }

  function draw(state, screen, best) {
    drawSea(state);
    for (const is of state.islands) drawIsland(state, is);
    drawRocksAndPools(state);
    for (const t of state.treasures) drawTreasure(state, t);
    for (const b of state.barrels) drawBarrel(state, b);
    drawCannonArc(state);
    // Enemy sails on the horizon, then the player's ship.
    for (const e of state.enemies) {
      const s = toScreen(state, e.x, e.y);
      if (!onScreen(state, e.x, e.y, 90)) continue;
      const near = Math.hypot(e.x - state.player.x, e.y - state.player.y) < 420;
      drawShip(s.x, s.y, e.angle, 0.92, { hullColor: '#2b2b33', sailColor: '#1c1c22', flagColor: '#ff5a4e', name: near ? e.name : '', flash: e.flash });
      // Enemy hull pips.
      ctx.fillStyle = '#ff5a4e';
      for (let i = 0; i < e.maxHull; i += 1) {
        ctx.beginPath();
        ctx.arc(s.x - 12 + i * 12, s.y + 34, i < e.hull ? 4 : 3, 0, TAU);
        ctx.fill();
      }
    }
    const p = state.player;
    const ps = toScreen(state, p.x, p.y);
    drawShip(ps.x, ps.y, p.angle, 1, { hullColor: '#6b4423', sailColor: '#f4ead2', flagColor: '#d21f1f', name: 'The Gilded Gull', flash: p.flash });
    drawBalls(state);
    drawParticles(state);
    drawPanel(state, best);
    drawWaveBanner(state);
    drawHint();
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state, best);
  }

  return { draw };
}
