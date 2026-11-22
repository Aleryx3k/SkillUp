/**
 * SkillUp Cinema Motion Engine (Track A)
 * presentation_cinema/build/cinema_motion.js
 *
 * Runtime orchestration for:
 * 1. Kinetic Typography Auto-Splitter (lines & words with cascade delays)
 * 2. 3D Card Tilt with Pointer Physics (--mouse-x, --mouse-y, glare)
 * 3. Spring Physics Counter with Overshoot
 * 4. Portal Wipe Controller (Circular & Diagonal transitions)
 * 5. Track A Contract: listening to 'cinema:slidechange' and supporting instant mode
 */

(function (root, factory) {
  if (typeof define === 'function' && define.amd) {
    define([], factory);
  } else if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.CinemaMotion = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var CinemaMotion = {
    initialized: false,

    /**
     * Initialize all motion systems
     */
    init: function (options) {
      options = options || {};
      var container = options.container || document.getElementById('deck') || document.body;

      this.splitKineticTitles(container);
      this.init3DTilt(container);
      this.initSpringCounters(container);
      this.initPortalWipe(container);
      this.bindCinemaEvents();

      this.initialized = true;
      return this;
    },

    /**
     * Track A Global Event Binding: 'cinema:slidechange'
     */
    bindCinemaEvents: function () {
      var self = this;
      window.addEventListener('cinema:slidechange', function (e) {
        var detail = e.detail || {};
        var toSlideIdx = detail.to;
        var isInstant = detail.instant || false;

        // Find current active slide
        var activeSlide = null;
        if (typeof toSlideIdx === 'number') {
          var slides = document.querySelectorAll('.slide');
          activeSlide = slides[toSlideIdx] || document.querySelector('.slide[data-slide="' + (toSlideIdx + 1) + '"]');
        } else {
          activeSlide = document.querySelector('.slide.active');
        }

        if (activeSlide) {
          self.splitKineticTitles(activeSlide);
          self.triggerSlideCounters(activeSlide, isInstant);
        }
      });
    },

    /**
     * 1. Kinetic Typography: Automatically split lines and wrap with overflow:hidden masks
     */
    splitKineticTitles: function (root) {
      root = root || document;
      var titles = root.querySelectorAll('.kinetic-title, [data-kinetic="lines"]');

      titles.forEach(function (title) {
        if (title.getAttribute('data-kinetic-split') === 'true') return;

        var rawHtml = title.innerHTML;
        // Check if manual lines exist (.masked-line, .kinetic-line)
        if (title.querySelector('.masked-line, .kinetic-line')) {
          var lines = title.querySelectorAll('.masked-line, .kinetic-line');
          lines.forEach(function (line, idx) {
            line.style.setProperty('--line-idx', idx);
            if (!line.querySelector('.line-inner')) {
              var inner = document.createElement('span');
              inner.className = 'line-inner';
              inner.innerHTML = line.innerHTML;
              line.innerHTML = '';
              line.appendChild(inner);
            }
          });
          title.setAttribute('data-kinetic-split', 'true');
          return;
        }

        // Split text content by explicit <br> or wrap entire text
        var parts = rawHtml.split(/<br\s*[\/]?>/gi);
        var frag = document.createDocumentFragment();

        parts.forEach(function (partText, idx) {
          var lineSpan = document.createElement('span');
          lineSpan.className = 'masked-line';
          lineSpan.style.setProperty('--line-idx', idx);

          var innerSpan = document.createElement('span');
          innerSpan.className = 'line-inner';
          innerSpan.innerHTML = partText.trim();

          lineSpan.appendChild(innerSpan);
          frag.appendChild(lineSpan);
        });

        title.innerHTML = '';
        title.appendChild(frag);
        title.setAttribute('data-kinetic-split', 'true');
      });

      // Word-level splitting support
      var wordContainers = root.querySelectorAll('[data-kinetic="words"]');
      wordContainers.forEach(function (container) {
        if (container.getAttribute('data-words-split') === 'true') return;
        var words = container.textContent.trim().split(/\s+/);
        var frag = document.createDocumentFragment();
        words.forEach(function (word, idx) {
          var wordSpan = document.createElement('span');
          wordSpan.className = 'kinetic-word';
          wordSpan.style.setProperty('--word-idx', idx);
          var inner = document.createElement('span');
          inner.className = 'word-inner';
          inner.textContent = word;
          wordSpan.appendChild(inner);
          frag.appendChild(wordSpan);
          frag.appendChild(document.createTextNode(' '));
        });
        container.innerHTML = '';
        container.appendChild(frag);
        container.setAttribute('data-words-split', 'true');
      });
    },

    /**
     * 2. 3D Card Tilt with Pointer Physics
     * Updates CSS variables --mouse-x, --mouse-y smoothly via requestAnimationFrame
     */
    init3DTilt: function (root) {
      root = root || document;
      var cards = root.querySelectorAll('.tilt-card, .card-3d, .card-3d-tilt');

      cards.forEach(function (card) {
        if (card.getAttribute('data-tilt-init') === 'true') return;
        card.setAttribute('data-tilt-init', 'true');

        var rect = null;

        function updateBounds() {
          rect = card.getBoundingClientRect();
        }

        function onPointerEnter() {
          updateBounds();
          card.classList.remove('tilt-rest');
          card.style.setProperty('--glare-opacity', '1');
        }

        function onPointerMove(e) {
          if (!rect) updateBounds();
          var clientX = e.clientX;
          var clientY = e.clientY;

          // Normalized mouse coordinates [0..1]
          var x = (clientX - rect.left) / rect.width;
          var y = (clientY - rect.top) / rect.height;

          // Clamp
          x = Math.max(0, Math.min(1, x));
          y = Math.max(0, Math.min(1, y));

          // Immediate CSS update for 60fps responsiveness
          card.style.setProperty('--mouse-x', x.toFixed(3));
          card.style.setProperty('--mouse-y', y.toFixed(3));
        }

        function onPointerLeave() {
          card.classList.add('tilt-rest');
          card.style.setProperty('--mouse-x', '0.5');
          card.style.setProperty('--mouse-y', '0.5');
          card.style.setProperty('--glare-opacity', '0');
        }

        card.addEventListener('pointerenter', onPointerEnter, { passive: true });
        card.addEventListener('pointermove', onPointerMove, { passive: true });
        card.addEventListener('pointerleave', onPointerLeave, { passive: true });
        window.addEventListener('resize', updateBounds, { passive: true });
      });
    },

    /**
     * 3. Spring Physics Counter with Overshoot
     */
    animateCounter: function (el, startVal, endVal, duration, suffix, prefix) {
      if (!el) return;
      suffix = suffix || '';
      prefix = prefix || '';
      duration = duration || 1100;

      var startTime = null;
      var diff = endVal - startVal;

      function easeOutBack(t) {
        var c1 = 1.70158;
        var c3 = c1 + 1;
        return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
      }

      function step(timestamp) {
        if (!startTime) startTime = timestamp;
        var progress = Math.min((timestamp - startTime) / duration, 1);
        var eased = progress >= 1 ? 1 : easeOutBack(progress);
        var rawCurrent = startVal + diff * Math.min(eased, 1.085);
        if (startVal >= 0 && endVal >= 0) rawCurrent = Math.max(0, rawCurrent);
        var current = Math.round(rawCurrent);

        el.textContent = prefix + current + suffix;

        if (progress < 1) {
          requestAnimationFrame(step);
        } else {
          el.textContent = prefix + endVal + suffix;
          el.style.animation = 'springCountPulse 0.45s cubic-bezier(0.16, 1, 0.3, 1)';
        }
      }

      requestAnimationFrame(step);
    },

    triggerSlideCounters: function (slideEl, isInstant) {
      if (!slideEl) return;
      var self = this;
      var nums = slideEl.querySelectorAll('[data-spring-count], [data-count]');

      nums.forEach(function (numEl) {
        var from = parseFloat(numEl.getAttribute('data-from') || '0');
        var to = parseFloat(numEl.getAttribute('data-spring-count') || numEl.getAttribute('data-count') || numEl.textContent || '0');
        var suffix = numEl.getAttribute('data-suffix') || '';
        var prefix = numEl.getAttribute('data-prefix') || '';
        var delay = isInstant ? 0 : parseInt(numEl.getAttribute('data-delay') || '120', 10);

        if (isInstant) {
          numEl.textContent = prefix + to + suffix;
          return;
        }

        setTimeout(function () {
          self.animateCounter(numEl, from, to, 1050, suffix, prefix);
        }, delay);
      });
    },

    initSpringCounters: function (root) {
      root = root || document;
      var self = this;

      // MutationObserver fallback if cinema:slidechange is not yet hooked
      var observer = new MutationObserver(function (mutations) {
        mutations.forEach(function (mutation) {
          if (mutation.type === 'attributes' && mutation.attributeName === 'class') {
            var target = mutation.target;
            if (target.classList && target.classList.contains('active')) {
              self.triggerSlideCounters(target, false);
            }
          }
        });
      });

      var slides = root.querySelectorAll('.slide');
      slides.forEach(function (slide) {
        observer.observe(slide, { attributes: true });
      });
    },

    /**
     * 4. Portal Wipe Transition (Circular / Diagonal Mask)
     */
    initPortalWipe: function (root) {
      root = root || document.body;
      var wipeEl = document.getElementById('portalWipe');
      if (!wipeEl) {
        wipeEl = document.createElement('div');
        wipeEl.id = 'portalWipe';
        wipeEl.className = 'portal-wipe';
        var ring = document.createElement('div');
        ring.className = 'portal-wipe-ring';
        wipeEl.appendChild(ring);
        root.appendChild(wipeEl);
      }
    },

    triggerPortalWipe: function (originX, originY, onMidpoint, duration) {
      duration = duration || 850;
      var wipeEl = document.getElementById('portalWipe') || document.querySelector('.portal-wipe, .portal-wipe-overlay');
      if (!wipeEl) return;

      var x = originX !== undefined ? originX : '50%';
      var y = originY !== undefined ? originY : '50%';
      if (typeof x === 'number') x = x + 'px';
      if (typeof y === 'number') y = y + 'px';

      wipeEl.style.setProperty('--wipe-x', x);
      wipeEl.style.setProperty('--wipe-y', y);

      wipeEl.classList.remove('portal-active-expand', 'portal-active-contract');
      void wipeEl.offsetWidth; // Force reflow
      wipeEl.classList.add('portal-active-expand');

      setTimeout(function () {
        if (typeof onMidpoint === 'function') onMidpoint();
      }, duration * 0.45);

      setTimeout(function () {
        wipeEl.classList.remove('portal-active-expand');
      }, duration);
    }
  };

  // Auto-init on DOMContentLoaded if not deferred
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () {
        CinemaMotion.init();
      });
    } else {
      CinemaMotion.init();
    }
  }

  return CinemaMotion;
});
