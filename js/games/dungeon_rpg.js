/**
 * Aetheria Arcade - Aether Dungeon Action RPG Engine
 * Top-down action RPG featuring directional fireball combat, wave progression,
 * XP leveling, mana regeneration, safe enemy spawning, and health/XP HUD.
 */

class DungeonRPGGame {
  constructor(canvas, synth, sfx) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.synth = synth;
    this.sfx = sfx;

    this.player = this._createDefaultPlayer();
    this.enemies = [];
    this.projectiles = [];
    this.floor = 1;
    this.isGameOver = false;
    this.keys = {};
  }

  _createDefaultPlayer() {
    return {
      x: this.canvas.width / 2,
      y: this.canvas.height / 2,
      vx: 0,
      vy: 0,
      facingX: 1,
      facingY: 0,
      speed: 180,
      hp: 100,
      maxHp: 100,
      mana: 50,
      maxMana: 50,
      level: 1,
      xp: 0,
      xpToNext: 100,
      score: 0,
      attackCooldown: 0
    };
  }

  init() {
    this.player = this._createDefaultPlayer();
    this.floor = 1;
    this.enemies = [];
    this.projectiles = [];
    this.isGameOver = false;
    this.keys = {};

    this.spawnEnemies(5);
    this.updateHUD();
  }

  spawnEnemies(count) {
    const minSafeDist = 90;
    for (let i = 0; i < count; i++) {
      let ex = 50;
      let ey = 50;
      for (let attempt = 0; attempt < 15; attempt++) {
        ex = Math.random() * (this.canvas.width - 100) + 50;
        ey = Math.random() * (this.canvas.height - 100) + 50;
        if (Math.hypot(ex - this.player.x, ey - this.player.y) >= minSafeDist) {
          break;
        }
      }
      const hp = 30 + (this.floor - 1) * 10;
      this.enemies.push({
        x: ex,
        y: ey,
        hp,
        maxHp: hp,
        speed: 70 + Math.random() * 30 + (this.floor - 1) * 5,
        color: '#ff3333'
      });
    }
  }

  handleKeyDown(key) {
    this.keys[key] = true;
    if (this.isGameOver && (key === 'Enter' || key === ' ')) {
      this.init();
    }
  }

  handleKeyUp(key) {
    this.keys[key] = false;
  }

  _grantXP(amount) {
    this.player.xp += amount;
    while (this.player.xp >= this.player.xpToNext) {
      this.player.xp -= this.player.xpToNext;
      this.player.level += 1;
      this.player.xpToNext = this.player.level * 100;
      this.player.maxHp += 15;
      this.player.hp = this.player.maxHp;
      this.player.maxMana += 10;
      this.player.mana = this.player.maxMana;
      if (this.sfx && typeof this.sfx.powerup === 'function') {
        this.sfx.powerup();
      }
    }
  }

  update(dt) {
    if (this.isGameOver) return;

    // Passive mana regeneration
    this.player.mana = Math.min(this.player.maxMana, this.player.mana + 12 * dt);

    // Player input movement
    let moveX = 0;
    let moveY = 0;
    if (this.keys['w'] || this.keys['W'] || this.keys['ArrowUp']) moveY -= 1;
    if (this.keys['s'] || this.keys['S'] || this.keys['ArrowDown']) moveY += 1;
    if (this.keys['a'] || this.keys['A'] || this.keys['ArrowLeft']) moveX -= 1;
    if (this.keys['d'] || this.keys['D'] || this.keys['ArrowRight']) moveX += 1;

    if (moveX !== 0 || moveY !== 0) {
      const len = Math.hypot(moveX, moveY);
      const nx = moveX / len;
      const ny = moveY / len;
      this.player.facingX = nx;
      this.player.facingY = ny;
      this.player.x += nx * this.player.speed * dt;
      this.player.y += ny * this.player.speed * dt;
    }

    // Keep player in bounds
    this.player.x = Math.max(16, Math.min(this.canvas.width - 16, this.player.x));
    this.player.y = Math.max(16, Math.min(this.canvas.height - 16, this.player.y));

    // Attack action (Space)
    if (this.player.attackCooldown > 0) {
      this.player.attackCooldown -= dt;
    }
    if (this.keys[' '] && this.player.attackCooldown <= 0) {
      this.castFireball();
      this.player.attackCooldown = 0.25;
    }

    // Update projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;

      let removed = false;
      for (let j = this.enemies.length - 1; j >= 0; j--) {
        const e = this.enemies[j];
        if (Math.hypot(p.x - e.x, p.y - e.y) < 22) {
          e.hp -= p.damage;
          if (this.sfx) this.sfx.hit();
          this.projectiles.splice(i, 1);
          removed = true;
          if (e.hp <= 0) {
            this.enemies.splice(j, 1);
            this.player.score += 150;
            this._grantXP(35);
            this.updateHUD();
          }
          break;
        }
      }

      if (
        !removed &&
        (p.life <= 0 || p.x < -20 || p.x > this.canvas.width + 20 || p.y < -20 || p.y > this.canvas.height + 20)
      ) {
        this.projectiles.splice(i, 1);
      }
    }

    // Enemy AI movement & player collision
    for (const e of this.enemies) {
      const dx = this.player.x - e.x;
      const dy = this.player.y - e.y;
      const dist = Math.hypot(dx, dy) || 1;

      e.x += (dx / dist) * e.speed * dt;
      e.y += (dy / dist) * e.speed * dt;

      if (dist < 20) {
        this.player.hp = Math.max(0, this.player.hp - 20 * dt);
        if (this.player.hp <= 0) {
          this.isGameOver = true;
          if (this.sfx) this.sfx.gameOver();
          this.updateHUD();
          return;
        }
      }
    }

    if (this.enemies.length === 0) {
      this.floor += 1;
      this.player.score += 500;
      this._grantXP(50);
      this.updateHUD();
      this.spawnEnemies(5 + this.floor * 2);
    }
  }

  updateHUD() {
    if (typeof document === 'undefined') return;
    const hudScore = document.getElementById('hud-score');
    if (hudScore) hudScore.textContent = this.player.score;
  }

  castFireball() {
    if (this.player.mana < 4) return false;
    this.player.mana -= 4;
    if (this.sfx) this.sfx.laser();
    const speed = 450;
    const damage = 15 + (this.player.level - 1) * 4;
    this.projectiles.push({
      x: this.player.x,
      y: this.player.y,
      vx: this.player.facingX * speed,
      vy: this.player.facingY * speed,
      damage,
      life: 1.5,
      color: '#ff9900'
    });
    return true;
  }

  render() {
    this.ctx.fillStyle = '#0f0e17';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    // Floor & Level title
    this.ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    this.ctx.font = '16px Orbitron';
    this.ctx.fillText(`AETHER DUNGEON - FLOOR ${this.floor}  |  LVL ${this.player.level}`, 20, 32);

    // Player rendering
    this.ctx.fillStyle = '#00ffcc';
    this.ctx.shadowColor = '#00ffcc';
    this.ctx.shadowBlur = 10;
    this.ctx.beginPath();
    this.ctx.arc(this.player.x, this.player.y, 14, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.shadowBlur = 0;

    // Facing direction indicator
    this.ctx.strokeStyle = '#ffffff';
    this.ctx.lineWidth = 2;
    this.ctx.beginPath();
    this.ctx.moveTo(this.player.x, this.player.y);
    this.ctx.lineTo(this.player.x + this.player.facingX * 18, this.player.y + this.player.facingY * 18);
    this.ctx.stroke();

    // Enemies rendering with HP bars
    for (const e of this.enemies) {
      this.ctx.fillStyle = e.color;
      this.ctx.beginPath();
      this.ctx.arc(e.x, e.y, 12, 0, Math.PI * 2);
      this.ctx.fill();

      const hpRatio = Math.max(0, e.hp / e.maxHp);
      this.ctx.fillStyle = 'rgba(0,0,0,0.6)';
      this.ctx.fillRect(e.x - 12, e.y - 20, 24, 4);
      this.ctx.fillStyle = '#00ff88';
      this.ctx.fillRect(e.x - 12, e.y - 20, 24 * hpRatio, 4);
    }

    // Projectiles rendering
    for (const p of this.projectiles) {
      this.ctx.fillStyle = p.color;
      this.ctx.shadowColor = p.color;
      this.ctx.shadowBlur = 8;
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.shadowBlur = 0;
    }

    // HUD HP & Mana Bars
    this.ctx.fillStyle = 'rgba(255,0,0,0.3)';
    this.ctx.fillRect(20, 44, 150, 10);
    this.ctx.fillStyle = '#ff3366';
    this.ctx.fillRect(20, 44, Math.max(0, (this.player.hp / this.player.maxHp) * 150), 10);

    this.ctx.fillStyle = 'rgba(0,150,255,0.3)';
    this.ctx.fillRect(20, 58, 150, 6);
    this.ctx.fillStyle = '#00ccff';
    this.ctx.fillRect(20, 58, Math.max(0, (this.player.mana / this.player.maxMana) * 150), 6);

    if (this.isGameOver) {
      this.ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
      this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

      this.ctx.fillStyle = '#ff00aa';
      this.ctx.font = '28px Orbitron';
      this.ctx.textAlign = 'center';
      this.ctx.fillText('YOU DIED', this.canvas.width / 2, this.canvas.height / 2 - 20);

      this.ctx.fillStyle = '#ffffff';
      this.ctx.font = '16px Outfit';
      this.ctx.fillText(`DUNGEON SCORE: ${this.player.score}`, this.canvas.width / 2, this.canvas.height / 2 + 20);
      this.ctx.fillText('Press SPACE or ENTER to Restart', this.canvas.width / 2, this.canvas.height / 2 + 50);
      this.ctx.textAlign = 'left';
    }
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = DungeonRPGGame;
}
