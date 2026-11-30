// Shared constants for Tide of Treasure, a top-down pirate game drawn on one canvas.
// Every number lives here so the world, the renderer and the screenshot pilot agree.
export const VIEW = { width: 1280, height: 720 };
export const STEP = 1 / 60;
export const BEST_KEY = 'tide-of-treasure-best';

// The charted sea the ship sails on: far bigger than one screen, the camera follows the ship.
export const SEA = { width: 4200, height: 3000 };

// Player ship: a nimble sloop under Captain Mara Vane.
export const PLAYER = {
  radius: 22,
  turnRate: 2.1, // radians per second at full rudder
  sailAccel: 26, // speed gained per second per sail step
  maxSpeed: 165,
  hull: 130,
  crew: 12,
  cannonballs: 30,
  fireCooldown: 0.55, // seconds between volleys
  ballSpeed: 460,
  ballRange: 300,
  arcHalfAngle: 0.61, // ~35 degrees each side of the bow: the cannon arc on the water
};

// Enemy sloops: slower, tougher as the waves rise.
export const ENEMY = {
  radius: 20,
  speed: 95,
  turnRate: 1.5,
  hull: 3, // cannon hits to sink
  fireRange: 330,
  fireCooldown: 3.1,
  ballSpeed: 320,
  score: 150,
  gold: 25,
};

// Treasure and pickups.
export const TREASURE = { radius: 60, gold: 70, score: 100 };
export const BARREL = { radius: 16, cannonballs: 6, crew: 1 };

// Hazards.
export const ROCK = { radius: 26, damage: 8 };
export const WHIRLPOOL = { radius: 55, pull: 90, damage: 3 };

// The goal: a pirate legend is made at 1000 gold.
export const WIN_GOLD = 1000;
export const MAX_WAVE = 5;

// Events the world reports, one bit each, so the loop can announce them.
export const EVENT_HIT = 1;
export const EVENT_SINK = 2;
export const EVENT_GOLD = 4;
export const EVENT_OVER = 8;
export const EVENT_WIN = 16;
export const EVENT_WAVE = 32;
