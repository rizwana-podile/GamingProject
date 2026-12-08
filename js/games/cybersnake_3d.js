/**
 * Aetheria Arcade - CyberSnake 3D & 2D Deluxe Game Engine
 * Smooth 60 FPS Snake Arcade with queued directional input, safe food spawning,
 * timed powerups (shield, double points, turbo), combo decay, particle explosions,
 * and centered grid rendering.
 */

class CyberSnakeGame {
  constructor(canvas, synth, sfx) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.synth = synth;
    this.sfx = sfx;

    this.gridWidth = 24;
    this.gridHeight = 20;
    this.tileSize = Math.floor(Math.min(canvas.width / this.gridWidth, canvas.height / this.gridHeight));
    this.offsetX = Math.floor((canvas.width - this.gridWidth * this.tileSize) / 2);
    this.offsetY = Math.floor((canvas.height - this.gridHeight * this.tileSize) / 2);

    this.snake = [];
    this.direction = { x: 1, y: 0 };
    this.nextDirection = { x: 1, y: 0 };
    this.directionQueue = [];

    this.food = [];
    this.powerups = [];
    this.activeEffects = {
      doublePoints: 0,
      speedBoost: 0,
      shield: false
    };

    this.score = 0;
    this.combo = 1;
    this.comboTimer = 0;
    this.isGameOver = false;
    this.gameOverReason = '';

    this.baseStepInterval = 0.12;
    this.stepInterval = this.baseStepInterval;
    this.stepTimer = 0;
    this.powerupSpawnTimer = 8;

    this.emitter = typeof ParticleEmitter !== 'undefined' ? new ParticleEmitter({ maxParticles: 500 }) : null;
  }

  init() {
    this.score = 0;
    this.combo = 1;
    this.comboTimer = 0;
    this.isGameOver = false;
    this.gameOverReason = '';
    this.stepInterval = this.baseStepInterval;
    this.stepTimer = 0;
    this.powerupSpawnTimer = 8;
    this.powerups = [];
    this.activeEffects = {
      doublePoints: 0,
      speedBoost: 0,
      shield: false
    };

    const startX = Math.floor(this.gridWidth / 2);
    const startY = Math.floor(this.gridHeight / 2);
    this.snake = [
      { x: startX, y: startY },
      { x: startX - 1, y: startY },
      { x: startX - 2, y: startY }
    ];

    this.direction = { x: 1, y: 0 };
    this.nextDirection = { x: 1, y: 0 };
    this.directionQueue = [];

    this.spawnFood();
    this.updateHUD();
  }

  _isCellOccupied(x, y) {
    if (this.snake.some((seg) => seg.x === x && seg.y === y)) return true;
    if (this.food.some((f) => f.x === x && f.y === y)) return true;
    if (this.powerups.some((p) => p.x === x && p.y === y)) return true;
    return false;
  }

  _getFreeCells() {
    const free = [];
    for (let y = 0; y < this.gridHeight; y++) {
      for (let x = 0; x < this.gridWidth; x++) {
        if (!this._isCellOccupied(x, y)) {
          free.push({ x, y });
        }
      }
    }
    return free;
  }

  spawnFood(count = 3) {
    const needed = Math.max(0, count - this.food.length);
    for (let i = 0; i < needed; i++) {
      const free = this._getFreeCells();
      if (free.length === 0) break;
      const pick = free[Math.floor(Math.random() * free.length)];
      this.food.push({ x: pick.x, y: pick.y, type: 'regular', val: 100 });
    }
  }

  spawnPowerup() {
    if (this.powerups.length >= 2) return;
    const free = this._getFreeCells();
    if (free.length === 0) return;

    const types = [
      { type: 'double_points', color: '#ffcc00', label: '2X' },
      { type: 'speed_boost', color: '#00ff88', label: 'SPD' },
      { type: 'shield', color: '#9d00ff', label: 'SHD' }
    ];
    const spec = types[Math.floor(Math.random() * types.length)];
    const pick = free[Math.floor(Math.random() * free.length)];

    this.powerups.push({
      x: pick.x,
      y: pick.y,
      type: spec.type,
      color: spec.color,
      label: spec.label,
      ttl: 12
    });
  }

  handleKeyDown(key) {
    if (this.isGameOver) {
      if (key === 'Enter' || key === ' ') {
        this.init();
      }
      return;
    }

    let requested = null;
    if (key === 'ArrowUp' || key === 'w' || key === 'W') {
      requested = { x: 0, y: -1 };
    } else if (key === 'ArrowDown' || key === 's' || key === 'S') {
      requested = { x: 0, y: 1 };
    } else if (key === 'ArrowLeft' || key === 'a' || key === 'A') {
      requested = { x: -1, y: 0 };
    } else if (key === 'ArrowRight' || key === 'd' || key === 'D') {
      requested = { x: 1, y: 0 };
    }

    if (!requested) return;

    const lastPlanned =
      this.directionQueue.length > 0
        ? this.directionQueue[this.directionQueue.length - 1]
        : this.direction;

    // Prevent reversing directly into the neck or queuing duplicate turns
    const isOpposite = requested.x === -lastPlanned.x && requested.y === -lastPlanned.y;
    const isSame = requested.x === lastPlanned.x && requested.y === lastPlanned.y;

    if (!isOpposite && !isSame && this.directionQueue.length < 2) {
      this.directionQueue.push(requested);
      this.nextDirection = requested;
    }
  }

  update(dt) {
    if (this.emitter) this.emitter.update(dt);
    if (this.isGameOver) return;

    // Update active powerup timers and combo decay
    if (this.activeEffects.doublePoints > 0) {
      this.activeEffects.doublePoints = Math.max(0, this.activeEffects.doublePoints - dt);
    }
    if (this.activeEffects.speedBoost > 0) {
      this.activeEffects.speedBoost = Math.max(0, this.activeEffects.speedBoost - dt);
    }
    if (this.combo > 1) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 1;
      }
    }

    // Powerup lifetime and spawning
    for (let i = this.powerups.length - 1; i >= 0; i--) {
      this.powerups[i].ttl -= dt;
      if (this.powerups[i].ttl <= 0) {
        this.powerups.splice(i, 1);
      }
    }
    this.powerupSpawnTimer -= dt;
    if (this.powerupSpawnTimer <= 0) {
      this.spawnPowerup();
      this.powerupSpawnTimer = 10;
    }

    // Adjust step speed based on length and speed boost
    const lengthBonus = Math.min(0.045, Math.max(0, this.snake.length - 3) * 0.0015);
    const boostFactor = this.activeEffects.speedBoost > 0 ? 0.72 : 1;
    this.stepInterval = Math.max(0.055, (this.baseStepInterval - lengthBonus) * boostFactor);

    this.stepTimer += dt;
    if (this.stepTimer < this.stepInterval) {
      return;
    }
    this.stepTimer -= this.stepInterval;

    if (this.directionQueue.length > 0) {
      this.direction = this.directionQueue.shift();
    } else {
      this.direction = { ...this.nextDirection };
    }

    const head = {
      x: (this.snake[0].x + this.direction.x + this.gridWidth) % this.gridWidth,
      y: (this.snake[0].y + this.direction.y + this.gridHeight) % this.gridHeight
    };

    // Self collision check (ignore tail tip unless eating, handled conservatively)
    const hitSelf = this.snake.some((seg) => seg.x === head.x && seg.y === head.y);
    if (hitSelf) {
      if (this.activeEffects.shield) {
        this.activeEffects.shield = false;
        if (this.sfx) this.sfx.hit();
      } else {
        this.triggerGameOver('Tail Collision');
        return;
      }
    }

    this.snake.unshift(head);

    let ate = false;
    for (let i = this.food.length - 1; i >= 0; i--) {
      if (this.food[i].x === head.x && this.food[i].y === head.y) {
        const multiplier = this.activeEffects.doublePoints > 0 ? 2 : 1;
        this.score += this.food[i].val * this.combo * multiplier;
        this.combo = Math.min(8, this.combo + 1);
        this.comboTimer = 4.5;

        if (this.sfx) this.sfx.coin();
        if (this.emitter) {
          this.emitter.explode(
            this.offsetX + head.x * this.tileSize + this.tileSize / 2,
            this.offsetY + head.y * this.tileSize + this.tileSize / 2,
            20,
            '#00ffff'
          );
        }
        this.food.splice(i, 1);
        ate = true;
      }
    }

    // Powerup pickup
    for (let i = this.powerups.length - 1; i >= 0; i--) {
      const p = this.powerups[i];
      if (p.x === head.x && p.y === head.y) {
        this._applyPowerup(p);
        this.powerups.splice(i, 1);
      }
    }

    if (!ate) {
      this.snake.pop();
    } else {
      if (this.food.length === 0) this.spawnFood(3);
      this.updateHUD();
    }
  }

  _applyPowerup(powerup) {
    if (this.sfx) this.sfx.powerup();
    if (powerup.type === 'double_points') {
      this.activeEffects.doublePoints = 8;
    } else if (powerup.type === 'speed_boost') {
      this.activeEffects.speedBoost = 6;
    } else if (powerup.type === 'shield') {
      this.activeEffects.shield = true;
    }
    this.score += 50;
    this.updateHUD();
  }

  updateHUD() {
    if (typeof document === 'undefined') return;
    const hudScore = document.getElementById('hud-score');
    if (hudScore) hudScore.textContent = this.score;
  }

  triggerGameOver(reason = 'System Crash') {
    this.isGameOver = true;
    this.gameOverReason = reason;
    if (this.sfx) this.sfx.gameOver();
    this.updateHUD();
  }

  render() {
    this.ctx.fillStyle = '#07080c';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    const boardW = this.gridWidth * this.tileSize;
    const boardH = this.gridHeight * this.tileSize;

    // Grid lines
    this.ctx.strokeStyle = 'rgba(0, 240, 255, 0.06)';
    this.ctx.lineWidth = 1;
    for (let x = 0; x <= boardW; x += this.tileSize) {
      this.ctx.beginPath();
      this.ctx.moveTo(this.offsetX + x, this.offsetY);
      this.ctx.lineTo(this.offsetX + x, this.offsetY + boardH);
      this.ctx.stroke();
    }
    for (let y = 0; y <= boardH; y += this.tileSize) {
      this.ctx.beginPath();
      this.ctx.moveTo(this.offsetX, this.offsetY + y);
      this.ctx.lineTo(this.offsetX + boardW, this.offsetY + y);
      this.ctx.stroke();
    }

    // Food rendering
    for (const f of this.food) {
      this.ctx.fillStyle = '#ff00aa';
      this.ctx.shadowColor = '#ff00aa';
      this.ctx.shadowBlur = 12;
      this.ctx.fillRect(
        this.offsetX + f.x * this.tileSize + 3,
        this.offsetY + f.y * this.tileSize + 3,
        this.tileSize - 6,
        this.tileSize - 6
      );
    }
    this.ctx.shadowBlur = 0;

    // Powerups rendering
    for (const p of this.powerups) {
      this.ctx.fillStyle = p.color;
      this.ctx.shadowColor = p.color;
      this.ctx.shadowBlur = 10;
      this.ctx.beginPath();
      this.ctx.arc(
        this.offsetX + p.x * this.tileSize + this.tileSize / 2,
        this.offsetY + p.y * this.tileSize + this.tileSize / 2,
        this.tileSize / 2 - 3,
        0,
        Math.PI * 2
      );
      this.ctx.fill();
      this.ctx.shadowBlur = 0;
    }

    // Snake rendering
    for (let i = 0; i < this.snake.length; i++) {
      const seg = this.snake[i];
      if (i === 0) {
        this.ctx.fillStyle = this.activeEffects.shield ? '#9d00ff' : '#00ffff';
        this.ctx.shadowColor = this.ctx.fillStyle;
        this.ctx.shadowBlur = 10;
      } else {
        this.ctx.fillStyle = '#00aaee';
      }
      this.ctx.fillRect(
        this.offsetX + seg.x * this.tileSize + 1,
        this.offsetY + seg.y * this.tileSize + 1,
        this.tileSize - 2,
        this.tileSize - 2
      );
      this.ctx.shadowBlur = 0;
    }

    if (this.emitter) this.emitter.render(this.ctx);

    // Active combo & effect indicators
    if (this.combo > 1 || this.activeEffects.doublePoints > 0 || this.activeEffects.shield) {
      this.ctx.fillStyle = '#ffcc00';
      this.ctx.font = '12px Orbitron';
      const tags = [];
      if (this.combo > 1) tags.push(`COMBO x${this.combo}`);
      if (this.activeEffects.doublePoints > 0) tags.push(`2X (${this.activeEffects.doublePoints.toFixed(1)}s)`);
      if (this.activeEffects.shield) tags.push('SHIELD');
      this.ctx.fillText(tags.join('  |  '), 16, 22);
    }

    if (this.isGameOver) {
      this.ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
      this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

      this.ctx.fillStyle = '#ff00aa';
      this.ctx.font = '28px Orbitron';
      this.ctx.textAlign = 'center';
      this.ctx.fillText('SYSTEM CRASH', this.canvas.width / 2, this.canvas.height / 2 - 20);

      this.ctx.fillStyle = '#ffffff';
      this.ctx.font = '16px Outfit';
      this.ctx.fillText(`FINAL SCORE: ${this.score}`, this.canvas.width / 2, this.canvas.height / 2 + 20);
      this.ctx.fillText('Press SPACE or ENTER to Restart', this.canvas.width / 2, this.canvas.height / 2 + 50);
      this.ctx.textAlign = 'left';
    }
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = CyberSnakeGame;
}
