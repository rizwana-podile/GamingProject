/**
 * Unit Test Suite - DungeonRPGGame
 */

const DungeonRPGGame = require('../js/games/dungeon_rpg');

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
      arc: noop,
      fill: noop,
      fillText: noop
    })
  };
}

describe('DungeonRPGGame', () => {
  let game;

  beforeEach(() => {
    game = new DungeonRPGGame(createMockCanvas(), null, null);
    game.init();
  });

  test('fires fireballs in the player facing direction', () => {
    game.handleKeyDown('ArrowUp');
    game.update(0.05);
    game.handleKeyUp('ArrowUp');

    const fired = game.castFireball();
    expect(fired).toBe(true);
    expect(game.projectiles).toHaveLength(1);
    expect(game.projectiles[0].vx).toBeCloseTo(0);
    expect(game.projectiles[0].vy).toBeLessThan(0);
  });

  test('resets floor, level, mana, and XP on restart', () => {
    game.floor = 4;
    game.player.level = 3;
    game.player.xp = 80;
    game.player.mana = 5;
    game.isGameOver = true;

    game.handleKeyDown('Enter');

    expect(game.isGameOver).toBe(false);
    expect(game.floor).toBe(1);
    expect(game.player.level).toBe(1);
    expect(game.player.xp).toBe(0);
    expect(game.player.mana).toBe(50);
  });

  test('does not double-splice projectiles when hitting enemies near expiry', () => {
    game.enemies = [{ x: game.player.x + 5, y: game.player.y, hp: 50, maxHp: 50, speed: 0, color: '#f00' }];
    game.projectiles = [
      { x: game.player.x, y: game.player.y, vx: 0, vy: 0, damage: 10, life: 0.01, color: '#f90' },
      { x: 100, y: 100, vx: 0, vy: 0, damage: 10, life: 1.0, color: '#f90' }
    ];

    game.update(0.05);

    expect(game.projectiles).toHaveLength(1);
    expect(game.projectiles[0].x).toBe(100);
  });

  test('levels up player when XP threshold is reached', () => {
    game._grantXP(100);
    expect(game.player.level).toBe(2);
    expect(game.player.maxHp).toBe(115);
    expect(game.player.maxMana).toBe(60);
  });
});
