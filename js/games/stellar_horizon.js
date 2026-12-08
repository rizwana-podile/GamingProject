/**
 * Aetheria Arcade - Stellar Horizon Space Shooter Engine
 * High speed 60 FPS space shooter featuring progressive enemy waves,
 * dual laser cannons, safe bullet collision cleanup, starfield parallax,
 * and game over/restart handling.
 */

class StellarHorizonGame {
  constructor(canvas, synth, sfx) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.synth = synth;
    this.sfx = sfx;

    this.ship = {
      x: canvas.width / 2,
      y: canvas.height - 60,
      width: 32,
      height: 32,
      speed: 350,
      hp: 100,
      maxHp: 100
    };

    this.bullets = [];
    this.enemies = [];
    this.stars = [];
    this.wave = 1;
    this.score = 0;
    this.isGameOver = false;
    this.fireCooldown = 0;

    this.keys = {};
    this.initStars();
  }

  initStars() {
    this.stars = [];
    for (let i = 0; i < 80; i++) {
      this.stars.push({
        x: Math.random() * this.canvas.width,
        y: Math.random() * this.canvas.height,
        speed: 45 + Math.random() * 140,
        size: 1 + Math.random() * 2
      });
    }
  }

  init() {
    this.ship.x = this.canvas.width / 2;
    this.ship.y = this.canvas.height - 60;
    this.ship.hp = this.ship.maxHp;
    this.bullets = [];
    this.enemies = [];
    this.wave = 1;
    this.score = 0;
    this.isGameOver = false;
    this.fireCooldown = 0;
    this.keys = {};

    this.spawnEnemyWave();
    this.updateHUD();
  }

  spawnEnemyWave() {
    const count = Math.min(12, 6 + this.wave);
    const spacing = (this.canvas.width - 100) / Math.max(1, count - 1);
    const enemyHp = 20 + (this.wave - 1) * 5;

    for (let i = 0; i < count; i++) {
      this.enemies.push({
        x: 50 + i * spacing,
        y: -40 - Math.random() * 120,
        vx: (Math.random() - 0.5) * (60 + this.wave * 8),
        vy: 65 + Math.random() * 45 + this.wave * 6,
        hp: enemyHp,
        maxHp: enemyHp,
        color: '#ff00aa'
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

  update(dt) {
    // Frame-rate independent starfield scrolling
    for (const star of this.stars) {
      star.y += star.speed * dt;
      if (star.y > this.canvas.height) {
        star.y = 0;
        star.x = Math.random() * this.canvas.width;
      }
    }

    if (this.isGameOver) return;

    // Ship input movement
    if (this.keys['a'] || this.keys['A'] || this.keys['ArrowLeft']) this.ship.x -= this.ship.speed * dt;
    if (this.keys['d'] || this.keys['D'] || this.keys['ArrowRight']) this.ship.x += this.ship.speed * dt;
    if (this.keys['w'] || this.keys['W'] || this.keys['ArrowUp']) this.ship.y -= this.ship.speed * dt;
    if (this.keys['s'] || this.keys['S'] || this.keys['ArrowDown']) this.ship.y += this.ship.speed * dt;

    this.ship.x = Math.max(20, Math.min(this.canvas.width - 20, this.ship.x));
    this.ship.y = Math.max(20, Math.min(this.canvas.height - 20, this.ship.y));

    // Shooting with cooldown
    if (this.fireCooldown > 0) this.fireCooldown -= dt;
    if (this.keys[' '] && this.fireCooldown <= 0) {
      this.fireBullet();
      this.fireCooldown = 0.15;
    }

    // Update player bullets (single-pass safe removal)
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.y -= 550 * dt;

      let hit = false;
      for (let j = this.enemies.length - 1; j >= 0; j--) {
        const e = this.enemies[j];
        if (Math.hypot(b.x - e.x, b.y - e.y) < 22) {
          e.hp -= 10;
          if (this.sfx) this.sfx.hit();
          this.bullets.splice(i, 1);
          hit = true;
          if (e.hp <= 0) {
            this.enemies.splice(j, 1);
            this.score += 200;
            this.updateHUD();
          }
          break;
        }
      }

      if (!hit && b.y < -10) {
        this.bullets.splice(i, 1);
      }
    }

    // Update enemies & check collision with player ship
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      e.y += e.vy * dt;
      e.x += e.vx * dt;

      if (e.x < 20) {
        e.x = 20;
        e.vx = Math.abs(e.vx);
      } else if (e.x > this.canvas.width - 20) {
        e.x = this.canvas.width - 20;
        e.vx = -Math.abs(e.vx);
      }

      if (Math.hypot(this.ship.x - e.x, this.ship.y - e.y) < 26) {
        this.ship.hp = Math.max(0, this.ship.hp - 35);
        if (this.sfx) this.sfx.hit();
        this.enemies.splice(i, 1);
        if (this.ship.hp <= 0) {
          this.triggerGameOver();
          return;
        }
        continue;
      }

      if (e.y > this.canvas.height + 30) {
        e.y = -40;
        e.x = 20 + Math.random() * (this.canvas.width - 40);
      }
    }

    if (this.enemies.length === 0) {
      this.wave += 1;
      this.score += 500;
      this.updateHUD();
      this.spawnEnemyWave();
    }
  }

  fireBullet() {
    if (this.sfx) this.sfx.laser();
    this.bullets.push({ x: this.ship.x - 8, y: this.ship.y - 15 });
    this.bullets.push({ x: this.ship.x + 8, y: this.ship.y - 15 });
  }

  updateHUD() {
    if (typeof document === 'undefined') return;
    const hudScore = document.getElementById('hud-score');
    if (hudScore) hudScore.textContent = this.score;
  }

  triggerGameOver() {
    this.isGameOver = true;
    if (this.sfx) this.sfx.gameOver();
    this.updateHUD();
  }

  render() {
    this.ctx.fillStyle = '#050608';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    // Render starfield
    this.ctx.fillStyle = '#ffffff';
    for (const star of this.stars) {
      this.ctx.fillRect(star.x, star.y, star.size, star.size);
    }

    // Ship rendering
    this.ctx.fillStyle = '#00ffff';
    this.ctx.shadowColor = '#00ffff';
    this.ctx.shadowBlur = 12;
    this.ctx.beginPath();
    this.ctx.moveTo(this.ship.x, this.ship.y - 18);
    this.ctx.lineTo(this.ship.x - 14, this.ship.y + 14);
    this.ctx.lineTo(this.ship.x + 14, this.ship.y + 14);
    this.ctx.closePath();
    this.ctx.fill();
    this.ctx.shadowBlur = 0;

    // Player bullets
    this.ctx.fillStyle = '#00ffcc';
    for (const b of this.bullets) {
      this.ctx.fillRect(b.x - 2, b.y, 4, 12);
    }

    // Enemies
    for (const e of this.enemies) {
      this.ctx.fillStyle = e.color;
      this.ctx.beginPath();
      this.ctx.arc(e.x, e.y, 16, 0, Math.PI * 2);
      this.ctx.fill();
    }

    // Ship HP Bar & Wave HUD
    this.ctx.fillStyle = 'rgba(255,0,0,0.3)';
    this.ctx.fillRect(20, 20, 150, 10);
    this.ctx.fillStyle = '#00ffcc';
    this.ctx.fillRect(20, 20, Math.max(0, (this.ship.hp / this.ship.maxHp) * 150), 10);

    this.ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    this.ctx.font = '13px Orbitron';
    this.ctx.fillText(`WAVE ${this.wave}`, 20, 48);

    if (this.isGameOver) {
      this.ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
      this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

      this.ctx.fillStyle = '#ff00aa';
      this.ctx.font = '28px Orbitron';
      this.ctx.textAlign = 'center';
      this.ctx.fillText('SHIP DESTROYED', this.canvas.width / 2, this.canvas.height / 2 - 20);

      this.ctx.fillStyle = '#ffffff';
      this.ctx.font = '16px Outfit';
      this.ctx.fillText(`FINAL SCORE: ${this.score}`, this.canvas.width / 2, this.canvas.height / 2 + 20);
      this.ctx.fillText('Press SPACE or ENTER to Restart', this.canvas.width / 2, this.canvas.height / 2 + 50);
      this.ctx.textAlign = 'left';
    }
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = StellarHorizonGame;
}
