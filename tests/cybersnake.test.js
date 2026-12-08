/**
 * Unit Test Suite - CyberSnakeGame
 */

const CyberSnakeGame = require('../js/games/cybersnake_3d');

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

describe('CyberSnakeGame', () => {
  let game;

  beforeEach(() => {
    game = new CyberSnakeGame(createMockCanvas(), null, null);
    game.init();
  });

  test('spawns food without overlapping any snake segment', () => {
    for (let i = 0; i < 20; i++) {
      game.food = [];
      game.spawnFood(5);
      for (const f of game.food) {
        const overlapsSnake = game.snake.some((s) => s.x === f.x && s.y === f.y);
        expect(overlapsSnake).toBe(false);
      }
    }
  });

  test('prevents 180-degree self-reversal via queued inputs within a single step', () => {
    // Initially moving right (1, 0). Rapidly pressing Up then Left should still avoid immediate Left (-1, 0).
    game.handleKeyDown('ArrowUp');
    game.handleKeyDown('ArrowLeft');

    expect(game.directionQueue).toEqual([
      { x: 0, y: -1 },
      { x: -1, y: 0 }
    ]);

    game.update(0.15); // Step 1: turns Up
    expect(game.direction).toEqual({ x: 0, y: -1 });
    expect(game.isGameOver).toBe(false);
  });

  test('consumes food, grows snake, and increments score and combo', () => {
    const head = game.snake[0];
    game.food = [{ x: (head.x + 1) % game.gridWidth, y: head.y, type: 'regular', val: 100 }];
    const initialLen = game.snake.length;

    game.update(0.15);

    expect(game.score).toBe(100);
    expect(game.combo).toBe(2);
    expect(game.snake.length).toBe(initialLen + 1);
  });

  test('shield powerup absorbs one self-collision before game over', () => {
    game.activeEffects.shield = true;
    const head = game.snake[0];
    game.snake.push({ x: (head.x + 1) % game.gridWidth, y: head.y });

    game.update(0.15);
    expect(game.activeEffects.shield).toBe(false);
    expect(game.isGameOver).toBe(false);
  });
});
