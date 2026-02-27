const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const scoreEl = document.getElementById("score");
const livesEl = document.getElementById("lives");
const stateEl = document.getElementById("state");

const W = canvas.width;
const H = canvas.height;
const gravity = 0.6;
const platforms = [
  { x: 40, y: 475, w: 720, tilt: 0.05 },
  { x: 70, y: 395, w: 670, tilt: -0.08 },
  { x: 40, y: 315, w: 700, tilt: 0.07 },
  { x: 70, y: 235, w: 670, tilt: -0.08 },
  { x: 40, y: 155, w: 700, tilt: 0.05 },
];

const ladders = [
  { x: 200, top: 380, bottom: 475 },
  { x: 610, top: 305, bottom: 395 },
  { x: 260, top: 225, bottom: 315 },
  { x: 540, top: 145, bottom: 235 },
];

const key = {};
let player, barrels, kongTimer, score, lives, gameOver, win;

function platformYAt(p, x) {
  const rel = (x - p.x) / p.w;
  return p.y + p.tilt * rel * p.w;
}

function reset(full = false) {
  player = {
    x: 75,
    y: 440,
    w: 22,
    h: 26,
    vx: 0,
    vy: 0,
    climbing: false,
    onGround: false,
  };
  barrels = [];
  kongTimer = 0;
  gameOver = false;
  win = false;
  if (full) {
    score = 0;
    lives = 3;
  }
  updateHud();
}

function spawnBarrel() {
  barrels.push({ x: 700, y: 116, r: 12, vx: -2.3, vy: 0, onPlatform: 4 });
}

function updatePlayer() {
  const speed = 2.3;
  if (!player.climbing) {
    if (key.ArrowLeft) player.vx = -speed;
    else if (key.ArrowRight) player.vx = speed;
    else player.vx = 0;

    if (key.Space && player.onGround) {
      player.vy = -10;
      player.onGround = false;
    }

    player.vy += gravity;
  } else {
    player.vx = 0;
    player.vy = 0;
    if (key.ArrowUp) player.y -= 2;
    if (key.ArrowDown) player.y += 2;
    if (!isOnLadder(player.x + player.w / 2, player.y + player.h / 2)) {
      player.climbing = false;
    }
  }

  if (!player.climbing && (key.ArrowUp || key.ArrowDown)) {
    if (isOnLadder(player.x + player.w / 2, player.y + player.h / 2)) {
      player.climbing = true;
    }
  }

  player.x += player.vx;
  player.y += player.vy;
  player.x = Math.max(0, Math.min(W - player.w, player.x));

  player.onGround = false;
  for (const p of platforms) {
    const pxCenter = player.x + player.w / 2;
    if (pxCenter >= p.x && pxCenter <= p.x + p.w) {
      const py = platformYAt(p, pxCenter);
      const feet = player.y + player.h;
      const prevFeet = feet - player.vy;
      if (feet >= py && prevFeet <= py + 3 && player.vy >= 0 && !player.climbing) {
        player.y = py - player.h;
        player.vy = 0;
        player.onGround = true;
      }
    }
  }

  if (player.y > H + 50) loseLife();
  if (player.y < 110 && player.x > 650) {
    win = true;
    gameOver = true;
    score += 500;
    updateHud();
  }
}

function isOnLadder(x, y) {
  return ladders.some((l) => x > l.x - 10 && x < l.x + 10 && y > l.top && y < l.bottom);
}

function updateBarrels() {
  kongTimer++;
  if (kongTimer > 120) {
    kongTimer = 0;
    spawnBarrel();
  }

  for (const b of barrels) {
    b.vy += gravity * 0.45;
    b.x += b.vx;
    b.y += b.vy;

    for (let i = platforms.length - 1; i >= 0; i--) {
      const p = platforms[i];
      if (b.x >= p.x && b.x <= p.x + p.w) {
        const py = platformYAt(p, b.x);
        if (b.y + b.r >= py && b.y + b.r - b.vy <= py + 2) {
          b.y = py - b.r;
          b.vy = 0;
          b.onPlatform = i;
          b.vx = p.tilt > 0 ? 2 : -2;
        }
      }
    }

    if (Math.abs(b.x - (player.x + player.w / 2)) < b.r + 8 && Math.abs(b.y - (player.y + player.h / 2)) < b.r + 10) {
      loseLife();
      return;
    }

    if (b.y > H + 40 || b.x < -40 || b.x > W + 40) b.dead = true;
  }
  barrels = barrels.filter((b) => !b.dead);
  score += 1;
}

function loseLife() {
  lives--;
  if (lives <= 0) {
    gameOver = true;
    win = false;
  }
  updateHud();
  if (!gameOver) {
    player.x = 75;
    player.y = 440;
    player.vx = player.vy = 0;
    barrels.length = 0;
  }
}

function updateHud() {
  scoreEl.textContent = `Score: ${score}`;
  livesEl.textContent = `Lives: ${lives}`;
  if (gameOver) {
    stateEl.textContent = win ? "You rescued the arcade! Press R to play again." : "Game over. Press R to retry.";
    stateEl.className = win ? "win" : "lose";
  } else {
    stateEl.textContent = "";
    stateEl.className = "";
  }
}

function drawPixelMan(x, y, c) {
  ctx.fillStyle = c;
  ctx.fillRect(x + 6, y + 2, 10, 8);
  ctx.fillRect(x + 4, y + 10, 14, 10);
  ctx.fillRect(x + 2, y + 20, 6, 8);
  ctx.fillRect(x + 12, y + 20, 6, 8);
}

function draw() {
  ctx.clearRect(0, 0, W, H);

  // goal
  ctx.fillStyle = "#ffb347";
  ctx.fillRect(675, 88, 40, 16);
  ctx.fillStyle = "#ffd27e";
  ctx.fillRect(673, 104, 44, 8);

  // kong
  ctx.fillStyle = "#7a3f1f";
  ctx.fillRect(680, 112, 60, 42);
  ctx.fillStyle = "#9f5d2e";
  ctx.fillRect(690, 120, 40, 18);

  // platforms
  for (const p of platforms) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(Math.atan2(p.tilt * p.w, p.w));
    ctx.fillStyle = "#ff5f8a";
    ctx.fillRect(0, -6, p.w, 12);
    ctx.fillStyle = "#ffffff22";
    for (let x = 0; x < p.w; x += 30) ctx.fillRect(x, -6, 16, 2);
    ctx.restore();
  }

  // ladders
  for (const l of ladders) {
    ctx.strokeStyle = "#8ad7ff";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(l.x - 8, l.top);
    ctx.lineTo(l.x - 8, l.bottom);
    ctx.moveTo(l.x + 8, l.top);
    ctx.lineTo(l.x + 8, l.bottom);
    for (let y = l.top + 8; y < l.bottom; y += 12) {
      ctx.moveTo(l.x - 8, y);
      ctx.lineTo(l.x + 8, y);
    }
    ctx.stroke();
  }

  // barrels
  for (const b of barrels) {
    ctx.fillStyle = "#b56d35";
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#6c3a15";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r - 4, 0, Math.PI * 2);
    ctx.stroke();
  }

  drawPixelMan(player.x, player.y, "#5bf4ff");
}

function loop() {
  if (!gameOver) {
    updatePlayer();
    updateBarrels();
    updateHud();
  }
  draw();
  requestAnimationFrame(loop);
}

window.addEventListener("keydown", (e) => {
  key[e.code] = true;
  if (e.code === "KeyR") reset(true);
});
window.addEventListener("keyup", (e) => (key[e.code] = false));

score = 0;
lives = 3;
reset(true);
loop();
