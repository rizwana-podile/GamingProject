/**
 * Unit Test Suite - StellarHorizonGame
 */

const StellarHorizonGame = require('../js/games/stellar_horizon');

function createMockCanvas(width = 640, height = 512) {
  const noop = () => {};
  return {
    width,
    height,
    getContext: () => ({
      fillStyle: '',
      strokeStyle: '',
      shadowColor: '',
      shadowBlur: 0,
      lineWidth: 1,
      font: '',
      textAlign: '',
      fillRect: noop,
      stroke: noop,
      beginPath: noop,
      moveTo: noop,
      lineTo: noop,
      closePath: noop,
      arc: noop,
      fill: noop,
      fillText: noop
    })
  };
}

describe('StellarHorizonGame', () => {
  let game;

  beforeEach(() => {
    game = new StellarHorizonGame(createMockCanvas(), null, null);
    game.init();
  });

  test('does not double-splice bullets when hitting an enemy above y = -10', () => {
    game.enemies = [{ x: 200, y: -20, vx: 0, vy: 0, hp: 20, maxHp: 20, color: '#f0a' }];
    game.bullets = [
      { x: 200, y: -10 }, // hits enemy at y < -10 after movement
      { x: 300, y: 200 }  // unrelated bullet that must survive
    ];

    game.update(0.02);

    expect(game.bullets).toHaveLength(1);
    expect(game.bullets[0].x).toBe(300);
  });

  test('advances to next wave and awards bonus when all enemies are defeated', () => {
    game.enemies = [{ x: 100, y: 100, vx: 0, vy: 0, hp: 10, maxHp: 10, color: '#f0a' }];
    game.bullets = [{ x: 100, y: 110 }];

    game.update(0.016);

    expect(game.wave).toBe(2);
    expect(game.score).toBe(700); // 200 kill + 500 wave clear
    expect(game.enemies.length).toBeGreaterThan(0);
  });

  test('triggers game over when ship HP reaches zero and resets cleanly on init', () => {
    game.ship.hp = 30;
    game.enemies = [{ x: game.ship.x, y: game.ship.y, vx: 0, vy: 0, hp: 20, maxHp: 20, color: '#f0a' }];

    game.update(0.016);
    expect(game.isGameOver).toBe(true);

    game.handleKeyDown('Enter');
    expect(game.isGameOver).toBe(false);
    expect(game.ship.hp).toBe(100);
    expect(game.wave).toBe(1);
  });
});
