(() => {
  'use strict';

  const W = 1000;
  const H = 600;
  const COLORS = {
    standard: '#77dce8', splitter: '#ffc16b', attractor: '#b997ff',
    repulsor: '#ff8dab', armored: '#f3a5ff', dampener: '#9da7c3',
    mega: '#ffe17c', void: '#ff607e', portal: '#69a8ff'
  };
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const ui = {
    phase: document.getElementById('phase-number'),
    title: document.getElementById('phase-title'),
    caught: document.getElementById('caught-count'),
    goal: document.getElementById('goal-count'),
    tip: document.getElementById('phase-tip'),
    hint: document.getElementById('canvas-hint'),
    select: document.getElementById('phase-select'),
    dots: document.getElementById('phase-dots'),
    fill: document.getElementById('progress-fill'),
    progress: document.getElementById('progress-text'),
    overlay: document.getElementById('result-overlay'),
    resultIcon: document.getElementById('result-icon'),
    resultKicker: document.getElementById('result-kicker'),
    resultTitle: document.getElementById('result-title'),
    resultMessage: document.getElementById('result-message'),
    resultButton: document.getElementById('result-button'),
    sound: document.getElementById('sound-toggle')
  };

  const savedPhase = Number(localStorage.getItem('chain-reaction-phase')) || 0;
  let phaseIndex = Math.max(0, Math.min(window.PHASES.length - 1, savedPhase));
  let cleared = new Set(JSON.parse(localStorage.getItem('chain-reaction-cleared') || '[]'));
  let nodes = [];
  let blasts = [];
  let projectiles = [];
  let portals = [];
  let walls = [];
  let round = {};
  let lastTime = 0;
  let soundOn = false;
  let audioContext;

  function rand(seed) {
    let value = seed >>> 0;
    return () => {
      value = (value * 1664525 + 1013904223) >>> 0;
      return value / 4294967296;
    };
  }

  function buildLayout(phase) {
    const random = rand(phase.id * 9347 + 191);
    const result = [];
    for (let i = 0; i < phase.total; i++) {
      let x = 500 + (random() - .5) * 500;
      let y = 300 + (random() - .5) * 260;
      const t = i / phase.total;
      switch (phase.layout) {
        case 'cluster': {
          const angle = i * 2.399;
          const r = 28 + (i % 4) * 17;
          x = 500 + Math.cos(angle) * r;
          y = 300 + Math.sin(angle) * r;
          break;
        }
        case 'bridge':
          if (i === 0) { x = 500; y = 300; }
          else if (i % 2) { x = 255 + (random() - .5) * 165; y = 300 + (random() - .5) * 180; }
          else { x = 745 + (random() - .5) * 165; y = 300 + (random() - .5) * 180; }
          break;
        case 'orbit':
          x = 500 + Math.cos(t * Math.PI * 2) * 190;
          y = 300 + Math.sin(t * Math.PI * 2) * 150;
          break;
        case 'eight':
          x = 500 + Math.sin(t * Math.PI * 2) * 230;
          y = 300 + Math.sin(t * Math.PI * 4) * 125;
          break;
        case 'dense':
          x = 500 + Math.cos(i * 2.399) * (35 + (i % 4) * 24);
          y = 300 + Math.sin(i * 2.399) * (28 + (i % 4) * 18);
          break;
        case 'pendulum':
          x = 160 + (i % 5) * 170 + Math.floor(i / 5) * 25;
          y = 150 + Math.floor(i / 5) * 135;
          break;
        case 'rings': {
          const ring = i % 3;
          const count = Math.ceil(phase.total / 3);
          const angle = Math.floor(i / 3) / count * Math.PI * 2;
          const radius = 65 + ring * 72;
          x = 500 + Math.cos(angle) * radius;
          y = 300 + Math.sin(angle) * radius * .72;
          break;
        }
        case 'corners': {
          const corner = i % 4;
          const cx = corner % 2 ? 850 : 150;
          const cy = corner > 1 ? 470 : 130;
          x = cx + (random() - .5) * 90;
          y = cy + (random() - .5) * 90;
          break;
        }
        case 'rooms':
          x = 170 + (i % 3) * 330 + (random() - .5) * 125;
          y = 105 + random() * 390;
          break;
        case 'corridor':
          x = 135 + random() * 730;
          y = 450 + random() * 90;
          break;
        case 'cross':
          if (i % 4 === 0) { x = 500 + (i % 8 - 4) * 65; y = 300; }
          else if (i % 4 === 1) { x = 500; y = 300 + (i % 8 - 4) * 48; }
          else { x = 500 + (random() - .5) * 300; y = 300 + (random() - .5) * 240; }
          break;
        case 'line':
          x = 180 + t * 640;
          y = 250 + (i % 2 ? 28 : -28) + (random() - .5) * 20;
          break;
        case 'twin':
          x = 500 + Math.cos(t * Math.PI * 2) * (150 + (i % 2) * 78);
          y = 300 + Math.sin(t * Math.PI * 2) * (105 + (i % 2) * 57);
          break;
        case 'quadrants':
          x = (i % 4 % 2 ? 750 : 250) + (random() - .5) * 140;
          y = (i % 4 > 1 ? 440 : 160) + (random() - .5) * 120;
          break;
        case 'spread':
          x = 65 + random() * 870;
          y = 55 + random() * 490;
          break;
        case 'grand':
          x = 500 + Math.cos(t * Math.PI * 2) * (90 + (i % 3) * 135);
          y = 300 + Math.sin(t * Math.PI * 2) * (65 + (i % 3) * 100);
          break;
        default:
          x = 180 + random() * 640;
          y = 110 + random() * 380;
      }

      const speed = phase.speed || 0;
      const angle = random() * Math.PI * 2;
      result.push({
        id: i, x, y, homeX: x, homeY: y, vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed, radius: phase.pulse ? 8 : 8.5,
        type: 'standard', caught: false, triggered: false, hits: 0,
        hitBy: new Set(), orbitAngle: t * Math.PI * 2, phase: random() * Math.PI * 2,
        axis: i % 2 ? 'x' : 'y'
      });
    }

    let typeIndex = 0;
    const specials = phase.specials || {};
    for (const [type, count] of Object.entries(specials)) {
      for (let i = 0; i < count; i++) {
        const node = result[typeIndex % result.length];
        if (node) node.type = type;
        typeIndex++;
      }
    }
    const countedSpecials = [
      ['armored', phase.armoredCount || 0],
      ['mega', phase.megaCount || 0],
      ['void', phase.voidCount || 0],
      ['dampener', phase.dampenerCount || 0]
    ];
    countedSpecials.forEach(([type, count]) => {
      for (let i = 0; i < count; i++) {
        const node = result[(typeIndex + i) % result.length];
        if (node) node.type = type;
      }
      typeIndex += count;
    });

    if (phase.motion === 'orbit' || phase.motion === 'twin' || phase.motion === 'eight') {
      result.forEach((node, i) => { node.orbitAngle = i / result.length * Math.PI * 2; });
    }
    return result;
  }

  function buildWalls(phase) {
    const result = [];
    if (phase.walls === 'rooms') {
      result.push({ x: 330, y: 80, w: 18, h: 205 }, { x: 330, y: 350, w: 18, h: 170 });
      result.push({ x: 650, y: 80, w: 18, h: 170 }, { x: 650, y: 315, w: 18, h: 205 });
    } else if (phase.walls === 'gauntlet') {
      result.push({ x: 240, y: 180, w: 410, h: 14, moving: true, baseX: 240, amplitude: 170, speed: 1.2 });
      result.push({ x: 360, y: 300, w: 420, h: 14, moving: true, baseX: 360, amplitude: 125, speed: -1.05 });
    } else if (phase.walls === 'cross' && !phase.rotatingCross) {
      result.push({ x: 480, y: 65, w: 40, h: 170 }, { x: 480, y: 365, w: 40, h: 170 });
      result.push({ x: 180, y: 280, w: 300, h: 40 }, { x: 520, y: 280, w: 300, h: 40 });
    } else if (phase.walls === 'reflectors') {
      result.push({ x: 280, y: 185, w: 160, h: 12, angle: -.35 }, { x: 560, y: 385, w: 160, h: 12, angle: .35 });
    } else if (phase.walls === 'central') {
      result.push({ x: 450, y: 180, w: 100, h: 240 });
    }
    return result;
  }

  function setupPhase() {
    const phase = window.PHASES[phaseIndex];
    if (!phase) return;
    nodes = buildLayout(phase);
    blasts = [];
    projectiles = [];
    walls = buildWalls(phase);
    portals = [];
    const portalPairs = phase.portalPairs || (phase.portals ? 1 : 0);
    for (let i = 0; i < portalPairs; i++) {
      const y = H * (i + 1) / (portalPairs + 1);
      portals.push({ x: 125, y, r: 28 }, { x: 875, y, r: 28 });
    }
    round = {
      active: false, finished: false, elapsed: 0, caught: 0, phaseTime: 0,
      phase, nextBlastId: 1, outcomeShown: false
    };
    ui.phase.textContent = `PHASE ${String(phase.id).padStart(2, '0')} / 30`;
    ui.title.textContent = phase.name;
    ui.caught.innerHTML = `0 <small>/ ${phase.total}</small>`;
    ui.goal.textContent = phase.goal;
    ui.tip.textContent = phase.tip || 'Wait for the right moment, then click anywhere to spark a chain.';
    ui.hint.classList.remove('hidden');
    ui.overlay.hidden = true;
    ui.select.value = String(phaseIndex);
    localStorage.setItem('chain-reaction-phase', String(phaseIndex));
    updateProgress();
    draw();
  }

  function updateProgress() {
    const count = cleared.size;
    ui.progress.textContent = `${count} / 30 CLEARED`;
    ui.fill.style.width = `${count / 30 * 100}%`;
    [...ui.dots.children].forEach((dot, i) => {
      dot.classList.toggle('active', i === phaseIndex);
      dot.classList.toggle('cleared', cleared.has(i + 1));
    });
  }

  function trigger(x, y, node) {
    if (!round.active) {
      round.active = true;
      ui.hint.classList.add('hidden');
    }
    const blast = {
      id: round.nextBlastId++, x, y, age: 0,
      duration: round.phase.duration || 2,
      radius: round.phase.blastRadius || 75,
      source: node ? node.type : 'spark',
      maxRadius: round.phase.blastRadius || 75,
      hitNodes: new Set()
    };
    if (node && node.type === 'mega') blast.maxRadius *= 2;
    blasts.push(blast);
    if (node) {
      node.triggered = true;
      if (node.type === 'splitter') spawnSplitter(node);
      if (node.type === 'attractor' || node.type === 'repulsor') node.effectUntil = round.elapsed + 1.3;
      if (node.type === 'void') {
        round.cancelBlasts = true;
        round.voidBlast = blast;
        projectiles = [];
      }
      if (node.type === 'dampener') {
        blasts.forEach(item => { if (item !== blast) item.maxRadius *= .5; });
      }
    }
    playTone(node && node.type === 'void' ? 140 : 540);
  }

  function spawnSplitter(node) {
    for (const [vx, vy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      projectiles.push({ x: node.x, y: node.y, vx: vx * 270, vy: vy * 270, life: 1.5, radius: 5 });
    }
  }

  function playTone(frequency) {
    if (!soundOn) return;
    try {
      audioContext = audioContext || new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(.035, audioContext.currentTime);
      gain.gain.exponentialRampToValueAtTime(.001, audioContext.currentTime + .13);
      oscillator.connect(gain);
      gain.connect(audioContext.destination);
      oscillator.start();
      oscillator.stop(audioContext.currentTime + .13);
    } catch (error) {
      console.warn('Audio could not be started:', error);
    }
  }

  function pointInWall(x, y, wall) {
    return x >= wall.x && x <= wall.x + wall.w && y >= wall.y && y <= wall.y + wall.h;
  }

  function update(dt) {
    const phase = round.phase;
    round.phaseTime += dt;
    if (phase.motion === 'orbit' || phase.motion === 'twin' || phase.motion === 'eight') {
      nodes.forEach(node => {
        node.orbitAngle += dt * (phase.motion === 'twin' && node.id % 2 ? -1.1 : 1.1);
        if (phase.motion === 'eight') {
          node.x = 500 + Math.sin(node.orbitAngle) * 230;
          node.y = 300 + Math.sin(node.orbitAngle * 2) * 125;
        } else {
          const ring = phase.motion === 'twin' ? 150 + node.id % 2 * 78 : 190;
          node.x = 500 + Math.cos(node.orbitAngle) * ring;
          node.y = 300 + Math.sin(node.orbitAngle) * ring * .75;
        }
      });
    } else if (phase.motion === 'pendulum') {
      nodes.forEach(node => {
        node.x = node.homeX + Math.sin(round.phaseTime * 1.25 + node.phase) * 90;
      });
    } else if (phase.motion === 'pulse') {
      nodes.forEach(node => { node.pulseSize = 1 + .3 * Math.sin(round.phaseTime * Math.PI * 2 / 1.6); });
    }
    if (phase.rotatingCross) {
      const angle = round.phaseTime * .55;
      nodes.slice(0, 4).forEach((node, i) => {
        const a = angle + i * Math.PI / 2;
        node.x = 500 + Math.cos(a) * 224;
        node.y = 300 + Math.sin(a) * 224;
      });
    }

    const radiusLimit = phase.shrink && round.active ? Math.max(265, 530 - round.elapsed * 16) : null;
    nodes.forEach(node => {
      const pulseScale = phase.pulse ? 1 + .3 * Math.sin(round.phaseTime * Math.PI * 2 / 1.6) : 1;
      node.currentRadius = node.radius * pulseScale;
      if (phase.phaseShift && round.active) node.solid = Math.floor(round.elapsed / 1.5) % 2 === 0;
      else node.solid = true;

      if (node.effectUntil > round.elapsed) {
        for (const other of nodes) {
          if (other === node || other.triggered) continue;
          const dx = node.x - other.x;
          const dy = node.y - other.y;
          const distance = Math.max(1, Math.hypot(dx, dy));
          if (distance < 220) {
            const force = node.type === 'attractor' ? 62 : -68;
            other.vx += dx / distance * force * dt;
            other.vy += dy / distance * force * dt;
          }
        }
      }

      const movable = phase.speed || phase.motion === 'pendulum' || phase.motion === 'orbit' || phase.motion === 'twin' || phase.motion === 'eight';
      if (movable && phase.motion !== 'pendulum' && phase.motion !== 'orbit' && phase.motion !== 'twin' && phase.motion !== 'eight') {
        node.x += node.vx * dt;
        node.y += node.vy * dt;
        if (node.x < 18 || node.x > W - 18) node.vx *= -1;
        if (node.y < 18 || node.y > H - 18) node.vy *= -1;
        node.x = Math.max(18, Math.min(W - 18, node.x));
        node.y = Math.max(18, Math.min(H - 18, node.y));
        walls.forEach(wall => {
          if (pointInWall(node.x, node.y, wall)) {
            node.vx *= -1;
            node.vy *= -1;
            node.x += node.vx * dt * 2;
            node.y += node.vy * dt * 2;
          }
        });
      }
      if (radiusLimit && Math.hypot(node.x - 500, node.y - 300) > radiusLimit) {
        const dx = node.x - 500;
        const dy = node.y - 300;
        const d = Math.hypot(dx, dy);
        node.x = 500 + dx / d * radiusLimit;
        node.y = 300 + dy / d * radiusLimit;
        node.vx *= -.8;
        node.vy *= -.8;
      }
    });

    portals.forEach((portal, index) => {
      const pairStart = Math.floor(index / 2) * 2;
      const mate = portals[pairStart + (index % 2 ? 0 : 1)];
      nodes.forEach(node => {
        if (node.teleportCooldown > 0) node.teleportCooldown -= dt;
        else if (Math.hypot(node.x - portal.x, node.y - portal.y) < portal.r) {
          node.x = mate.x + (index % 2 ? -34 : 34);
          node.y = mate.y + (node.y - portal.y);
          node.teleportCooldown = .8;
        }
      });
    });

    walls.forEach(wall => {
      if (wall.moving) {
        wall.x = wall.baseX + Math.sin(round.phaseTime * wall.speed) * wall.amplitude;
      }
    });
    projectiles = projectiles.filter(projectile => {
      projectile.life -= dt;
      projectile.x += projectile.vx * dt;
      projectile.y += projectile.vy * dt;
      if (projectile.x < 8 || projectile.x > W - 8) projectile.vx *= -1;
      if (projectile.y < 8 || projectile.y > H - 8) projectile.vy *= -1;
      for (const portal of portals) {
        if (Math.hypot(projectile.x - portal.x, projectile.y - portal.y) < portal.r) {
          const index = portals.indexOf(portal);
          const pairStart = Math.floor(index / 2) * 2;
          const mate = portals[pairStart + (index % 2 ? 0 : 1)];
          projectile.x = mate.x + (index % 2 ? -35 : 35);
          projectile.y = mate.y;
        }
      }
      nodes.forEach(node => {
        if (node.type !== 'attractor' || node.triggered || !node.solid) return;
        const dx = node.x - projectile.x;
        const dy = node.y - projectile.y;
        const distance = Math.max(1, Math.hypot(dx, dy));
        if (distance < 220) {
          projectile.vx += dx / distance * 100 * dt;
          projectile.vy += dy / distance * 100 * dt;
        }
      });
      for (const wall of walls) {
        if (pointInWall(projectile.x, projectile.y, wall)) {
          projectile.vx *= -1;
          projectile.vy *= -1;
          projectile.x += projectile.vx * dt * 2;
          projectile.y += projectile.vy * dt * 2;
        }
      }
      for (const node of nodes) {
        if (node.triggered || !node.solid) continue;
        if (Math.hypot(node.x - projectile.x, node.y - projectile.y) < node.currentRadius + projectile.radius) {
          projectile.life = 0;
          hitNode(node, projectile);
          break;
        }
      }
      return projectile.life > 0;
    });

    const remainingBlasts = blasts.filter(blast => {
      if (round.cancelBlasts) return false;
      blast.age += dt;
      const progress = blast.age / blast.duration;
      const scale = progress < .45 ? progress / .45 : Math.max(0, (1 - progress) / .55);
      blast.radius = Math.max(2, blast.maxRadius * scale);
      if (phase.pulse && Math.abs(phaseTimeToPulse(round.phaseTime)) < .14) blast.radius *= 1.3;
      for (const node of nodes) {
        if (!node.solid || blast.hitNodes.has(node.id) || node.triggered) continue;
        if (Math.hypot(node.x - blast.x, node.y - blast.y) <= blast.radius + node.currentRadius) {
          blast.hitNodes.add(node.id);
          hitNode(node, blast);
        }
      }
      return progress < 1;
    });
    blasts = round.cancelBlasts ? [round.voidBlast] : remainingBlasts;
    round.cancelBlasts = false;

    if (round.active) {
      round.elapsed += dt;
      if (blasts.length === 0 && projectiles.length === 0 && round.elapsed > .5 && !round.outcomeShown) {
        round.outcomeShown = true;
        showOutcome();
      }
    }
  }

  function phaseTimeToPulse(time) {
    const cycle = time % 1.6;
    return Math.min(cycle, 1.6 - cycle);
  }

  function hitNode(node, source) {
    if (node.type === 'armored') {
      if (source.hitNodes) {
        if (node.hitBy.has(source.id)) return;
        node.hitBy.add(source.id);
      }
      node.hits++;
      if (node.hits < 2) return;
    }
    if (round.phase.pulse && 1 + .3 * Math.sin(round.phaseTime * Math.PI * 2 / 1.6) < 1.25) return;
    node.triggered = true;
    round.caught++;
    ui.caught.innerHTML = `${round.caught} <small>/ ${round.phase.total}</small>`;
    trigger(node.x, node.y, node);
  }

  function showOutcome() {
    round.finished = true;
    const success = round.caught >= round.phase.goal;
    if (success) {
      cleared.add(round.phase.id);
      localStorage.setItem('chain-reaction-cleared', JSON.stringify([...cleared]));
    }
    updateProgress();
    ui.resultIcon.textContent = success ? '✦' : '↻';
    ui.resultKicker.textContent = success ? 'PHASE CLEARED' : 'CHAIN COMPLETE';
    ui.resultTitle.textContent = success ? 'Beautiful chain.' : 'So close.';
    ui.resultMessage.textContent = success
      ? `You caught ${round.caught} of ${round.phase.total} nodes — target ${round.phase.goal} reached.`
      : `You caught ${round.caught} of ${round.phase.total}. Catch ${round.phase.goal} to clear this phase.`;
    ui.resultButton.innerHTML = success
      ? (phaseIndex === window.PHASES.length - 1 ? 'PLAY AGAIN' : 'NEXT PHASE') + ' <span aria-hidden="true">→</span>'
      : 'TRY AGAIN <span aria-hidden="true">↻</span>';
    ui.resultButton.onclick = success
      ? () => phaseIndex === window.PHASES.length - 1 ? setupPhase() : goTo(phaseIndex + 1)
      : setupPhase;
    ui.overlay.hidden = false;
  }

  function draw() {
    const phase = round.phase || window.PHASES[phaseIndex];
    ctx.clearRect(0, 0, W, H);
    const background = ctx.createLinearGradient(0, 0, W, H);
    background.addColorStop(0, '#0b1021');
    background.addColorStop(1, '#080d19');
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.strokeStyle = 'rgba(144, 164, 211, .055)';
    ctx.lineWidth = 1;
    for (let x = 20; x < W; x += 40) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 20; y < H; y += 40) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
    ctx.restore();

    if (phase.shrink && round.active) {
      const r = Math.max(265, 530 - round.elapsed * 16);
      ctx.save();
      ctx.setLineDash([5, 8]);
      ctx.strokeStyle = 'rgba(255, 141, 171, .3)';
      ctx.beginPath(); ctx.arc(500, 300, r, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    walls.forEach((wall, index) => {
      ctx.save();
      ctx.fillStyle = wall.moving ? 'rgba(255, 141, 171, .24)' : 'rgba(111, 130, 176, .2)';
      ctx.strokeStyle = wall.moving ? 'rgba(255, 141, 171, .62)' : 'rgba(128, 150, 203, .45)';
      ctx.lineWidth = 1;
      if (wall.angle) {
        ctx.translate(wall.x + wall.w / 2, wall.y + wall.h / 2);
        ctx.rotate(wall.angle);
        ctx.fillRect(-wall.w / 2, -wall.h / 2, wall.w, wall.h);
        ctx.strokeRect(-wall.w / 2, -wall.h / 2, wall.w, wall.h);
      } else {
        ctx.fillRect(wall.x, wall.y, wall.w, wall.h);
        ctx.strokeRect(wall.x, wall.y, wall.w, wall.h);
      }
      if (phase.walls === 'rooms' && index < 4) {
        ctx.fillStyle = 'rgba(81, 228, 208, .5)';
        ctx.fillRect(wall.x + wall.w / 2 - 12, wall.y + wall.h, 24, 2);
      }
      ctx.restore();
    });
    if (phase.rotatingCross) {
      ctx.save();
      ctx.translate(500, 300);
      ctx.rotate(round.phaseTime * .55);
      ctx.fillStyle = 'rgba(255, 141, 171, .18)';
      ctx.strokeStyle = 'rgba(255, 141, 171, .55)';
      ctx.lineWidth = 1;
      ctx.fillRect(-18, -250, 36, 500);
      ctx.strokeRect(-18, -250, 36, 500);
      ctx.fillRect(-250, -18, 500, 36);
      ctx.strokeRect(-250, -18, 500, 36);
      ctx.restore();
    }

    portals.forEach((portal, i) => {
      ctx.save();
      ctx.strokeStyle = i ? '#8b7bff' : '#50d9ea';
      ctx.shadowColor = ctx.strokeStyle;
      ctx.shadowBlur = 18;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(portal.x, portal.y, portal.r, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = .25;
      ctx.fillStyle = ctx.strokeStyle;
      ctx.beginPath(); ctx.arc(portal.x, portal.y, portal.r - 5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });

    blasts.forEach(blast => {
      const alpha = Math.max(.08, 1 - blast.age / blast.duration);
      ctx.save();
      const color = blast.source === 'void' ? '#ff607e' : blast.source === 'mega' ? '#ffe17c' : '#6ce9dc';
      ctx.globalAlpha = alpha * .2;
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(blast.x, blast.y, blast.radius, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = alpha * .75;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.shadowColor = color;
      ctx.shadowBlur = 18;
      ctx.beginPath(); ctx.arc(blast.x, blast.y, blast.radius, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    });

    projectiles.forEach(projectile => {
      ctx.save();
      ctx.fillStyle = '#ffc16b';
      ctx.shadowColor = '#ffc16b';
      ctx.shadowBlur = 13;
      ctx.beginPath(); ctx.arc(projectile.x, projectile.y, projectile.radius, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });

    nodes.forEach(node => drawNode(node, phase));
  }

  function drawNode(node, phase) {
    if (node.triggered) return;
    const r = node.currentRadius || node.radius;
    const color = COLORS[node.type] || COLORS.standard;
    ctx.save();
    if (!node.solid) ctx.globalAlpha = .25;
    if (phase.pulse && (1 + .3 * Math.sin(round.phaseTime * Math.PI * 2 / 1.6)) > 1.25) {
      ctx.shadowColor = color; ctx.shadowBlur = 14;
    }
    ctx.fillStyle = 'rgba(12, 19, 34, .9)';
    ctx.strokeStyle = color;
    ctx.lineWidth = node.type === 'armored' ? 2.5 : 1.7;
    ctx.beginPath(); ctx.arc(node.x, node.y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(node.x, node.y, Math.max(2.5, r * .34), 0, Math.PI * 2); ctx.fill();
    if (node.type === 'armored') {
      ctx.strokeStyle = 'rgba(255,255,255,.55)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(node.x, node.y, r + 4, -.7, 1.7); ctx.stroke();
      ctx.fillStyle = '#e9c5ff';
      ctx.font = '9px monospace'; ctx.textAlign = 'center';
      ctx.fillText(String(Math.max(0, 2 - node.hits)), node.x, node.y + 3);
    } else if (node.type !== 'standard') {
      const marks = { splitter: '✣', attractor: '⊕', repulsor: '⊖', dampener: '−', mega: '✦', void: '×' };
      if (marks[node.type]) {
        ctx.fillStyle = '#101525';
        ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(marks[node.type], node.x, node.y + 3);
      }
    }
    ctx.restore();
  }

  function frame(timestamp) {
    const dt = lastTime ? Math.min((timestamp - lastTime) / 1000, .04) : 0;
    lastTime = timestamp;
    update(dt);
    draw();
    requestAnimationFrame(frame);
  }

  function goTo(index) {
    phaseIndex = Math.max(0, Math.min(window.PHASES.length - 1, index));
    setupPhase();
  }

  function placeSpark(event) {
    if (round.active || round.finished) return;
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * W / rect.width;
    const y = (event.clientY - rect.top) * H / rect.height;
    trigger(x, y, null);
  }

  function init() {
    if (window.PHASES.length !== 30) {
      throw new Error(`Expected 30 phase definitions, found ${window.PHASES.length}.`);
    }
    window.PHASES.forEach((phase, index) => {
      const option = document.createElement('option');
      option.value = String(index);
      option.textContent = `${String(phase.id).padStart(2, '0')} · ${phase.name}`;
      ui.select.appendChild(option);
      const dot = document.createElement('button');
      dot.className = 'phase-dot';
      dot.type = 'button';
      dot.title = `Phase ${phase.id}: ${phase.name}`;
      dot.setAttribute('aria-label', dot.title);
      dot.addEventListener('click', () => goTo(index));
      ui.dots.appendChild(dot);
    });
    canvas.addEventListener('pointerdown', placeSpark);
    document.getElementById('restart-button').addEventListener('click', setupPhase);
    document.getElementById('next-button').addEventListener('click', () => goTo((phaseIndex + 1) % window.PHASES.length));
    ui.select.addEventListener('change', event => goTo(Number(event.target.value)));
    ui.sound.addEventListener('click', () => {
      soundOn = !soundOn;
      ui.sound.classList.toggle('muted', !soundOn);
      ui.sound.setAttribute('aria-label', soundOn ? 'Mute sound' : 'Enable sound');
      if (soundOn) playTone(660);
    });
    setupPhase();
    requestAnimationFrame(frame);
  }

  init();
})();
