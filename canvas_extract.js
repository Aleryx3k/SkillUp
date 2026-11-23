    /* 9. Интерактивный тематический фон SkillUp: размытие + проявка кода/UX и +XP/Figma-импульс по клику */
    var stageBackdrop = document.getElementById('studio-backdrop');
    var stageCanvas = document.getElementById('stage-canvas');
    var auroraEl = document.getElementById('cursor-aurora');
    var mistEl = document.getElementById('cursor-mist');
    var bgOrbs = stageBackdrop ? stageBackdrop.querySelectorAll('.orb') : [];

    if (stageBackdrop && stageCanvas && stageCanvas.getContext && !prefersReduced) {
      var ctx = stageCanvas.getContext('2d');
      root.classList.add('has-stage-canvas');

      var STEP = 26;
      var vw = window.innerWidth;
      var vh = window.innerHeight;
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      var dots = [];
      var ripples = [];
      var guides = [];
      var sparks = [];
      var trail = [];
      var activePts = [];

      var SKILL_TOKENS = [
        { text: 'def', kind: 'code' },
        { text: '</>', kind: 'code' },
        { text: 'px', kind: 'ux' },
        { text: '{ }', kind: 'code' },
        { text: '+XP', kind: 'xp' },
        { text: 'SQL', kind: 'code' },
        { text: '4.5:1', kind: 'ux' },
        { text: 'git', kind: 'code' },
        { text: '=>', kind: 'code' },
        { text: 'AA', kind: 'ux' },
        { text: 'QR', kind: 'xp' },
        { text: 'Hooks', kind: 'code' }
      ];
      var BURST_LABELS = ['{ }', '</>', 'def', 'AA', '✓', 'QR', 'SQL', 'px'];

      var targetX = vw * 0.5;
      var targetY = vh * 0.5;
      var aurX = targetX, aurY = targetY;
      var mistX = targetX, mistY = targetY;
      var pointerSpeed = 0;
      var pointerAng = 0;
      var auroraAlpha = 0;
      var targetAlpha = 0;
      var auroraSurge = 0;
      var hasPointer = false;
      var lastTrailX = -999;
      var lastTrailY = -999;
      var clickCount = 0;
      var touchFadeTimer = 0;
      var stageRaf = 0;
      var lastTs = 0;

      function rebuildGrid() {
        vw = window.innerWidth;
        vh = window.innerHeight;
        dpr = Math.min(2, window.devicePixelRatio || 1);
        stageCanvas.width = Math.max(1, Math.round(vw * dpr));
        stageCanvas.height = Math.max(1, Math.round(vh * dpr));
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        dots = [];
        var cols = Math.ceil(vw / STEP) + 2;
        var rows = Math.ceil(vh / STEP) + 2;
        var ox = ((vw % STEP) * 0.5);
        var oy = ((vh % STEP) * 0.5);
        for (var r = 0; r < rows; r++) {
          var by = oy + r * STEP - STEP * 0.5;
          for (var c = 0; c < cols; c++) {
            var bx = ox + c * STEP - STEP * 0.5;
            var isTokenCell = ((r % 2 === 0) && ((c + (r >> 1)) % 3 === 0));
            var token = isTokenCell ? SKILL_TOKENS[(c * 5 + r * 7) % SKILL_TOKENS.length] : null;
            var isAnchor = !isTokenCell && (r % 4 === 1) && (c % 4 === 1);
            dots.push({
              bx: bx,
              by: by,
              dx: 0,
              dy: 0,
              vx: 0,
              vy: 0,
              token: token,
              isAnchor: isAnchor
            });
          }
        }
      }

      function spawnBackdropPulse(x, y, paletteIdx) {
        if (!stageBackdrop) { return; }
        var ring = document.createElement('span');
        ring.className = 'backdrop-pulse';
        var palettes = [
          'radial-gradient(circle, rgba(47,75,255,.55) 0%, rgba(255,228,92,.36) 46%, rgba(216,27,122,.22) 68%, transparent 78%)',
          'radial-gradient(circle, rgba(255,228,92,.58) 0%, rgba(216,27,122,.34) 48%, rgba(47,75,255,.24) 68%, transparent 78%)',
          'radial-gradient(circle, rgba(216,27,122,.52) 0%, rgba(72,100,255,.38) 48%, rgba(255,228,92,.22) 68%, transparent 78%)'
        ];
        ring.style.background = palettes[paletteIdx % palettes.length];
        ring.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) scale(0.18)';
        stageBackdrop.appendChild(ring);
        if (typeof ring.animate === 'function') {
          var anim = ring.animate([
            { transform: 'translate3d(' + x + 'px,' + y + 'px,0) scale(0.18)', opacity: 0.9 },
            { transform: 'translate3d(' + x + 'px,' + y + 'px,0) scale(2.9)', opacity: 0 }
          ], { duration: 780, easing: SPRINGS.snappy.easing });
          anim.onfinish = anim.oncancel = function () { ring.remove(); };
        } else {
          window.setTimeout(function () { ring.remove(); }, 800);
        }
      }

      function triggerBackdropWave(x, y) {
        var paletteIdx = clickCount++;
        var maxR = Math.max(460, Math.min(860, Math.hypot(vw, vh) * 0.52));
        ripples.push({
          x: x,
          y: y,
          r: 8,
          maxR: maxR,
          speed: 560,
          life: 1,
          palette: paletteIdx % 3
        });

        guides.push({
          x: x,
          y: y,
          life: 1,
          palette: paletteIdx % 3
        });

        var sparkPalette = ['#FFE45C', '#6C86FF', '#F472B6', '#8FE3BE'];
        for (var i = 0; i < 10; i++) {
          var ang = (i / 10) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
          var spd = 70 + Math.random() * 175;
          sparks.push({
            label: null,
            x: x,
            y: y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            r: 2.2 + Math.random() * 4.4,
            rot: 0,
            vrot: 0,
            life: 1,
            decay: 0.95 + Math.random() * 0.5,
            color: sparkPalette[(i + paletteIdx) % sparkPalette.length]
          });
        }

        // 6 тематических мини-бейджей / глифов (+25 XP, </>, { }, def, AA, ✓) с лёгким подбросом
        for (var j = 0; j < 6; j++) {
          var bAng = -Math.PI * 0.5 + (j - 2.5) * 0.52 + (Math.random() - 0.5) * 0.25;
          var bSpd = 95 + Math.random() * 115;
          var lbl = j === 0 ? '+25 XP' : BURST_LABELS[(j + paletteIdx * 2) % BURST_LABELS.length];
          sparks.push({
            label: lbl,
            isXp: lbl.indexOf('XP') !== -1,
            x: x,
            y: y,
            vx: Math.cos(bAng) * bSpd,
            vy: Math.sin(bAng) * bSpd - 28,
            r: 0,
            rot: (Math.random() - 0.5) * 0.16,
            vrot: (Math.random() - 0.5) * 0.45,
            life: 1,
            decay: 0.78 + Math.random() * 0.25,
            color: sparkPalette[(j + paletteIdx) % sparkPalette.length]
          });
        }

        auroraSurge = Math.min(0.65, auroraSurge + 0.44);
        hasPointer = true;
        targetX = x;
        targetY = y;
        targetAlpha = 1;
        spawnBackdropPulse(x, y, paletteIdx);
        wakeStage();
      }

      function wakeStage() {
        if (!stageRaf && !document.hidden) {
          lastTs = performance.now();
          stageRaf = window.requestAnimationFrame(drawStage);
        }
      }

      function drawStage(now) {
        stageRaf = 0;
        var dt = Math.min(0.05, Math.max(0.004, (now - lastTs) / 1000));
        lastTs = now;

        var isDark = root.dataset.theme === 'dark';
        ctx.clearRect(0, 0, vw, vh);

        // 1. Update cursor blurred aurora + velocity stretch
        var lerpAur = 1 - Math.exp(-8.5 * dt);
        var lerpMist = 1 - Math.exp(-16.0 * dt);
        aurX += (targetX - aurX) * lerpAur;
        aurY += (targetY - aurY) * lerpAur;
        mistX += (targetX - mistX) * lerpMist;
        mistY += (targetY - mistY) * lerpMist;
        auroraAlpha += (targetAlpha - auroraAlpha) * (1 - Math.exp(-(targetAlpha > auroraAlpha ? 12.0 : 5.5) * dt));
        pointerSpeed *= Math.exp(-9.0 * dt);
        auroraSurge *= Math.exp(-4.5 * dt);

        var stretch = Math.min(0.32, pointerSpeed * 0.00055);
        var sX = 1 + stretch + auroraSurge;
        var sY = Math.max(0.84, 1 - stretch * 0.38 + auroraSurge * 0.72);
        if (auroraEl) {
          auroraEl.style.opacity = auroraAlpha.toFixed(3);
          auroraEl.style.transform =
            'translate3d(' + (aurX - 220).toFixed(1) + 'px,' + (aurY - 220).toFixed(1) + 'px,0) ' +
            'rotate(' + pointerAng.toFixed(2) + 'rad) scale(' + sX.toFixed(3) + ',' + sY.toFixed(3) + ')';
        }
        if (mistEl) {
          mistEl.style.opacity = (auroraAlpha * 0.88).toFixed(3);
          mistEl.style.transform =
            'translate3d(' + (mistX - 110).toFixed(1) + 'px,' + (mistY - 110).toFixed(1) + 'px,0) ' +
            'scale(' + (1 + auroraSurge * 0.85).toFixed(3) + ')';
        }
        if (hasPointer && bgOrbs.length) {
          var nx = (aurX / Math.max(1, vw) - 0.5);
          var ny = (aurY / Math.max(1, vh) - 0.5);
          for (var oi = 0; oi < bgOrbs.length; oi++) {
            var depth = (oi + 1) * 16;
            if ('translate' in bgOrbs[oi].style) {
              bgOrbs[oi].style.translate = (nx * depth).toFixed(1) + 'px ' + (ny * depth).toFixed(1) + 'px';
            } else {
              bgOrbs[oi].style.marginLeft = (nx * depth).toFixed(1) + 'px';
              bgOrbs[oi].style.marginTop = (ny * depth).toFixed(1) + 'px';
            }
          }
        }

        // 2. Soft frosted bokeh trail behind cursor sweep
        for (var ti = trail.length - 1; ti >= 0; ti--) {
          var tr = trail[ti];
          tr.life -= dt * 1.45;
          if (tr.life <= 0) {
            trail.splice(ti, 1);
            continue;
          }
          var trRad = tr.r * (1.28 - 0.35 * tr.life);
          var tg = ctx.createRadialGradient(tr.x, tr.y, 0, tr.x, tr.y, trRad);
          if (isDark) {
            tg.addColorStop(0, tr.warm ? 'rgba(255,228,92,' + (0.13 * tr.life).toFixed(3) + ')' : 'rgba(96,122,255,' + (0.16 * tr.life).toFixed(3) + ')');
            tg.addColorStop(0.55, 'rgba(216,27,122,' + (0.06 * tr.life).toFixed(3) + ')');
          } else {
            tg.addColorStop(0, tr.warm ? 'rgba(255,214,68,' + (0.18 * tr.life).toFixed(3) + ')' : 'rgba(47,75,255,' + (0.13 * tr.life).toFixed(3) + ')');
            tg.addColorStop(0.55, 'rgba(216,27,122,' + (0.05 * tr.life).toFixed(3) + ')');
          }
          tg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = tg;
          ctx.beginPath();
          ctx.arc(tr.x, tr.y, trRad, 0, Math.PI * 2);
          ctx.fill();
        }

        // 3. Advance waves & Figma alignment crosshair guides
        for (var ri = ripples.length - 1; ri >= 0; ri--) {
          var rp = ripples[ri];
          rp.r += rp.speed * dt;
          rp.life = Math.max(0, 1 - rp.r / rp.maxR);
          if (rp.r >= rp.maxR) {
            ripples.splice(ri, 1);
          }
        }

        for (var gi = guides.length - 1; gi >= 0; gi--) {
          var g = guides[gi];
          g.life -= dt * 1.45;
          if (g.life <= 0) {
            guides.splice(gi, 1);
            continue;
          }
          var gLen = 190 * (1 - g.life * 0.35);
          ctx.save();
          ctx.setLineDash([4, 4]);
          ctx.lineWidth = 1;
          ctx.strokeStyle = g.palette === 1
            ? (isDark ? 'rgba(255,228,92,' + (0.42 * g.life).toFixed(3) + ')' : 'rgba(216,27,122,' + (0.34 * g.life).toFixed(3) + ')')
            : (isDark ? 'rgba(143,163,255,' + (0.42 * g.life).toFixed(3) + ')' : 'rgba(47,75,255,' + (0.34 * g.life).toFixed(3) + ')');
          ctx.beginPath();
          ctx.moveTo(g.x - gLen, g.y);
          ctx.lineTo(g.x + gLen, g.y);
          ctx.moveTo(g.x, g.y - gLen);
          ctx.lineTo(g.x, g.y + gLen);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.strokeRect(g.x - 4, g.y - 4, 8, 8);
          ctx.restore();
        }

        // 4. Artboard / Code Grid update & render
        var centerX = vw * 0.5;
        var centerY = vh * 0.5;
        var maxVig = Math.hypot(centerX, centerY) * 1.05;
        var HOVER_R = 178;
        var WAVE_BAND = 78;
        var springK = 220;
        var dampK = Math.exp(-13 * dt);
        var maxEnergyMove = 0;
        activePts.length = 0;

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        for (var di = 0; di < dots.length; di++) {
          var d = dots[di];
          var cx = d.bx - centerX;
          var cy = d.by - centerY;
          var vig = Math.max(0.14, 1 - Math.hypot(cx, cy) / maxVig);

          var tdx = 0;
          var tdy = 0;
          var hoverGlow = 0;
          var waveGlow = 0;

          if (auroraAlpha > 0.02) {
            var mdx = d.bx - mistX;
            var mdy = d.by - mistY;
            var mdist2 = mdx * mdx + mdy * mdy;
            if (mdist2 < HOVER_R * HOVER_R) {
              var mdist = Math.sqrt(mdist2) || 1;
              var t = 1 - mdist / HOVER_R;
              hoverGlow = t * t * (3 - 2 * t) * auroraAlpha;
              var push = hoverGlow * (7 + auroraSurge * 12);
              tdx += (mdx / mdist) * push;
              tdy += (mdy / mdist) * push;
            }
          }

          for (var rj = 0; rj < ripples.length; rj++) {
            var w = ripples[rj];
            var rdx = d.bx - w.x;
            var rdy = d.by - w.y;
            var rdist = Math.sqrt(rdx * rdx + rdy * rdy) || 1;
            var diff = Math.abs(rdist - w.r);
            if (diff < WAVE_BAND) {
              var bell = Math.cos((diff / WAVE_BAND) * (Math.PI * 0.5));
              bell = bell * bell * w.life;
              waveGlow = Math.max(waveGlow, bell);
              var wpush = bell * 15;
              tdx += (rdx / rdist) * wpush;
              tdy += (rdy / rdist) * wpush;
            }
          }

          d.vx = (d.vx + (tdx - d.dx) * springK * dt) * dampK;
          d.vy = (d.vy + (tdy - d.dy) * springK * dt) * dampK;
          d.dx += d.vx * dt;
          d.dy += d.vy * dt;

          var motionMag = Math.abs(d.dx) + Math.abs(d.dy) + Math.abs(d.vx) * 0.02 + Math.abs(d.vy) * 0.02;
          if (motionMag > maxEnergyMove) { maxEnergyMove = motionMag; }

          var px = d.bx + d.dx;
          var py = d.by + d.dy;
          var energy = Math.max(hoverGlow, waveGlow);

          // Тематические IT / UI-токены проявляются в мягкой зоне размытия курсора или волны
          if (d.token && energy > 0.24) {
            var tAlpha = Math.min(0.92, (energy - 0.16) * 1.05);
            if (d.token.kind === 'xp') {
              ctx.fillStyle = isDark
                ? 'rgba(255,228,92,' + tAlpha.toFixed(3) + ')'
                : 'rgba(180,83,9,' + tAlpha.toFixed(3) + ')';
            } else if (d.token.kind === 'ux') {
              ctx.fillStyle = isDark
                ? 'rgba(244,114,182,' + tAlpha.toFixed(3) + ')'
                : 'rgba(216,27,122,' + tAlpha.toFixed(3) + ')';
            } else {
              ctx.fillStyle = isDark
                ? 'rgba(164,182,255,' + tAlpha.toFixed(3) + ')'
                : 'rgba(47,75,255,' + tAlpha.toFixed(3) + ')';
            }
            ctx.font = '700 10.5px ui-monospace, "Cascadia Mono", Consolas, monospace';
            ctx.fillText(d.token.text, px, py);
            if (hoverGlow > 0.34 && activePts.length < 36) {
              activePts.push({ x: px, y: py, g: hoverGlow, handle: true });
            }
            continue;
          }

          if (energy > 0.04) {
            var dotR = 1.2 + energy * 2.25;
            if (energy > 0.24) {
              var haloR = dotR * 3.6;
              ctx.fillStyle = waveGlow > hoverGlow
                ? (isDark ? 'rgba(255,228,92,' + (0.18 * waveGlow).toFixed(3) + ')' : 'rgba(216,27,122,' + (0.15 * waveGlow).toFixed(3) + ')')
                : (isDark ? 'rgba(116,142,255,' + (0.18 * hoverGlow).toFixed(3) + ')' : 'rgba(47,75,255,' + (0.14 * hoverGlow).toFixed(3) + ')');
              ctx.beginPath();
              ctx.arc(px, py, haloR, 0, Math.PI * 2);
              ctx.fill();
            }
            if (waveGlow > hoverGlow) {
              ctx.fillStyle = isDark
                ? 'rgba(255,228,92,' + Math.min(0.95, 0.26 + waveGlow * 0.72).toFixed(3) + ')'
                : 'rgba(216,27,122,' + Math.min(0.88, 0.22 + waveGlow * 0.68).toFixed(3) + ')';
            } else {
              ctx.fillStyle = isDark
                ? 'rgba(164,182,255,' + Math.min(0.90, 0.22 + hoverGlow * 0.68).toFixed(3) + ')'
                : 'rgba(47,75,255,' + Math.min(0.82, 0.20 + hoverGlow * 0.62).toFixed(3) + ')';
            }
            if (d.isAnchor) {
              var h = dotR + 0.6;
              ctx.fillRect(px - h, py - h, h * 2, h * 2);
            } else {
              ctx.beginPath();
              ctx.arc(px, py, dotR, 0, Math.PI * 2);
              ctx.fill();
            }

            if (hoverGlow > 0.30 && activePts.length < 36) {
              activePts.push({ x: px, y: py, g: hoverGlow, handle: d.isAnchor });
            }
          } else {
            ctx.fillStyle = isDark
              ? 'rgba(136,148,200,' + (0.22 * vig).toFixed(3) + ')'
              : 'rgba(72,90,156,' + (0.18 * vig).toFixed(3) + ')';
            if (d.isAnchor) {
              ctx.fillRect(px - 2.2, py - 0.5, 4.4, 1);
              ctx.fillRect(px - 0.5, py - 2.2, 1, 4.4);
            } else {
              ctx.beginPath();
              ctx.arc(px, py, 1.15, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }

        // 5. Figma Vector Nodes & Skill Graph Edges
        if (activePts.length > 1) {
          ctx.lineWidth = 1;
          for (var ai = 0; ai < activePts.length; ai++) {
            var p1 = activePts[ai];
            for (var aj = ai + 1; aj < activePts.length; aj++) {
              var p2 = activePts[aj];
              var lx = p2.x - p1.x;
              var ly = p2.y - p1.y;
              var ldist = Math.sqrt(lx * lx + ly * ly);
              if (ldist < 58) {
                var lalpha = (1 - ldist / 58) * Math.min(p1.g, p2.g) * (isDark ? 0.32 : 0.22);
                ctx.strokeStyle = isDark
                  ? 'rgba(152,172,255,' + lalpha.toFixed(3) + ')'
                  : 'rgba(47,75,255,' + lalpha.toFixed(3) + ')';
                ctx.beginPath();
                ctx.moveTo(p1.x, p1.y);
                ctx.lineTo(p2.x, p2.y);
                ctx.stroke();
              }
            }
          }
        }

        // 6. Render expanding click shockwaves
        for (var rk = 0; rk < ripples.length; rk++) {
          var wv = ripples[rk];
          var al = wv.life;
          ctx.save();
          ctx.lineWidth = 16;
          ctx.strokeStyle = isDark
            ? 'rgba(108,134,255,' + (0.13 * al).toFixed(3) + ')'
            : 'rgba(47,75,255,' + (0.10 * al).toFixed(3) + ')';
          ctx.beginPath();
          ctx.arc(wv.x, wv.y, wv.r, 0, Math.PI * 2);
          ctx.stroke();

          ctx.lineWidth = 1.6;
          ctx.strokeStyle = wv.palette === 1
            ? 'rgba(255,228,92,' + (0.58 * al).toFixed(3) + ')'
            : (wv.palette === 2
              ? 'rgba(244,114,182,' + (0.52 * al).toFixed(3) + ')'
              : (isDark ? 'rgba(143,163,255,' + (0.55 * al).toFixed(3) + ')' : 'rgba(47,75,255,' + (0.45 * al).toFixed(3) + ')'));
          ctx.beginPath();
          ctx.arc(wv.x, wv.y, wv.r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // 7. Render Bokeh sparks & thematic SkillUp badges (+25 XP, </>, { }, AA, ✓)
        for (var si = sparks.length - 1; si >= 0; si--) {
          var sp = sparks[si];
          sp.life -= sp.decay * dt;
          if (sp.life <= 0) {
            sparks.splice(si, 1);
            continue;
          }
          var drag = Math.exp(-3.0 * dt);
          sp.vx *= drag;
          sp.vy = sp.vy * drag + (sp.label ? 36 * dt : 0);
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          sp.rot += sp.vrot * dt;

          ctx.save();
          ctx.globalAlpha = Math.max(0, sp.life * (sp.label ? Math.min(1, sp.life * 1.4) : sp.life));
          if (sp.label) {
            ctx.translate(sp.x, sp.y);
            ctx.rotate(sp.rot);
            if (sp.isXp) {
              var pw = 48, ph = 20, pr = 10;
              ctx.fillStyle = '#14152E';
              ctx.strokeStyle = 'rgba(255,228,92,0.75)';
              ctx.lineWidth = 1;
              ctx.beginPath();
              if (typeof ctx.roundRect === 'function') {
                ctx.roundRect(-pw / 2, -ph / 2, pw, ph, pr);
              } else {
                ctx.rect(-pw / 2, -ph / 2, pw, ph);
              }
              ctx.fill();
              ctx.stroke();
              ctx.font = '800 10.5px "Golos Text", system-ui, sans-serif';
              ctx.fillStyle = '#FFE45C';
              ctx.fillText(sp.label, 0, 0.5);
            } else {
              ctx.font = '700 12.5px ui-monospace, "Cascadia Mono", Consolas, monospace';
              ctx.fillStyle = isDark
                ? sp.color
                : (sp.color === '#FFE45C'
                  ? '#B45309'
                  : (sp.color === '#8FE3BE'
                    ? '#0B5C41'
                    : (sp.color === '#F472B6' ? '#D81B7A' : '#2F4BFF')));
              ctx.fillText(sp.label, 0, 0);
            }
          } else {
            var sg = ctx.createRadialGradient(sp.x, sp.y, 0, sp.x, sp.y, sp.r * 2.2);
            sg.addColorStop(0, '#FFFFFF');
            sg.addColorStop(0.35, sp.color);
            sg.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = sg;
            ctx.beginPath();
            ctx.arc(sp.x, sp.y, sp.r * 2.2, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        var stillMoving =
          trail.length > 0 ||
          ripples.length > 0 ||
          guides.length > 0 ||
          sparks.length > 0 ||
          maxEnergyMove > 0.08 ||
          auroraSurge > 0.02 ||
          pointerSpeed > 4 ||
          Math.abs(targetX - aurX) > 0.8 ||
          Math.abs(targetY - aurY) > 0.8 ||
          Math.abs(targetAlpha - auroraAlpha) > 0.01;

        if (stillMoving && !document.hidden) {
          stageRaf = window.requestAnimationFrame(drawStage);
        }
      }

      window.addEventListener('pointermove', function (e) {
        var nx = e.clientX;
        var ny = e.clientY;
        var dx = nx - targetX;
        var dy = ny - targetY;
        var dist = Math.hypot(dx, dy);
        if (hasPointer && dist > 1) {
          pointerSpeed = Math.min(900, pointerSpeed * 0.4 + dist * 24);
          pointerAng = Math.atan2(dy, dx);
        }
        hasPointer = true;
        targetX = nx;
        targetY = ny;
        targetAlpha = e.pointerType === 'touch' ? 0.72 : 0.94;

        if (Math.hypot(nx - lastTrailX, ny - lastTrailY) > 10) {
          trail.push({
            x: nx,
            y: ny,
            r: 30 + Math.min(34, dist * 0.7),
            life: 1,
            warm: trail.length % 3 === 1
          });
          if (trail.length > 24) { trail.shift(); }
          lastTrailX = nx;
          lastTrailY = ny;
        }

        if (e.pointerType === 'touch') {
          if (touchFadeTimer) { window.clearTimeout(touchFadeTimer); }
          touchFadeTimer = window.setTimeout(function () {
            targetAlpha = 0;
            wakeStage();
          }, 950);
        }
        wakeStage();
      }, { passive: true });

      document.addEventListener('pointerdown', function (e) {
        if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') { return; }
        if (e.target && typeof e.target.closest === 'function' && e.target.closest('#ad-card')) { return; }
        triggerBackdropWave(e.clientX, e.clientY);
        if (e.pointerType === 'touch') {
          if (touchFadeTimer) { window.clearTimeout(touchFadeTimer); }
          touchFadeTimer = window.setTimeout(function () {
            targetAlpha = 0;
            wakeStage();
          }, 1150);
        }
      }, { passive: true });

      document.addEventListener('mouseleave', function () {
        targetAlpha = 0;
        wakeStage();
      });

      if (themeBtn) {
        themeBtn.addEventListener('click', function () {
          window.setTimeout(wakeStage, 20);
        });
      }

      document.addEventListener('visibilitychange', function () {
        if (document.hidden && stageRaf) {
          window.cancelAnimationFrame(stageRaf);
          stageRaf = 0;
        } else if (!document.hidden) {
          wakeStage();
        }
      });

      window.addEventListener('resize', function () {
        rebuildGrid();
        wakeStage();
      });

      rebuildGrid();
      wakeStage();
    }
  })();
</script>
</body>
</html>
