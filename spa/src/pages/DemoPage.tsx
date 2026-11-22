/**
 * DemoPage.tsx
 * Test-Drive page for SkillUp SPA.
 *
 * Implements:
 * - 2-column split layout:
 *   Left: Interactive Skill Test (Q1 Python len, Q2 WCAG AA contrast) + live XP meter
 *   Right: 4 Interactive Labs Showcase (dark gradient card with code order, bug hunt, WCAG contrast, bracket stack)
 * - Coordinated XP system: answers trigger Web Animations API XP badge flight,
 *   spark bursts, and bouncing counter progress up to 100 XP with 'is-full' sheen effect.
 * - Interactive labs in right column also reward +25 XP with badge flight to the meter.
 * - Fully accessible (ARIA roles, live regions, WCAG AA contrast) and responsive.
 */

import React, { useState, useCallback, useRef } from 'react';
import './DemoPage.css';
import XpMeter from '../components/XpMeter';
import QuizCard from '../components/QuizCard';
import LabsShowcase from '../components/LabsShowcase';
import { bumpXpCounter, flyXpBadge } from '../utils/xpFly';

export const DemoPage: React.FC = () => {
  // Live XP score (0 to 100)
  const [xp, setXp] = useState<number>(0);
  const meterPillRef = useRef<HTMLSpanElement>(null);
  const meterBarRef = useRef<HTMLDivElement>(null);

  // Handle correct quiz answer: trigger counter bump and state update
  const handleQuizCorrect = useCallback(
    (_buttonEl: HTMLElement, points: number) => {
      setXp((prevXp) => {
        const nextXp = Math.min(100, prevXp + points);
        bumpXpCounter(nextXp, {
          pillEl: meterPillRef.current ?? document.getElementById('td-xp'),
          barEl: meterBarRef.current ?? document.getElementById('td-bar'),
        });
        return nextXp;
      });
    },
    [],
  );

  // Handle quiz reset
  const handleQuizReset = useCallback(() => {
    setXp(0);
    bumpXpCounter(0, {
      pillEl: meterPillRef.current ?? document.getElementById('td-xp'),
      barEl: meterBarRef.current ?? document.getElementById('td-bar'),
    });
  }, []);

  // Handle XP earned from right-column labs showcase
  const handleLabXpEarned = useCallback(
    (amount: number, sourceEl: HTMLElement) => {
      const targetEl =
        meterPillRef.current ?? document.getElementById('td-xp');

      if (targetEl && sourceEl) {
        try {
          flyXpBadge(sourceEl, targetEl, `+${amount} XP`);
        } catch {
          // Graceful fallback
        }
      }

      setXp((prevXp) => {
        const nextXp = Math.min(100, prevXp + amount);
        bumpXpCounter(nextXp, {
          pillEl: meterPillRef.current ?? document.getElementById('td-xp'),
          barEl: meterBarRef.current ?? document.getElementById('td-bar'),
        });
        return nextXp;
      });
    },
    [],
  );

  return (
    <div className="demo-page-root" aria-label="Интерактивный тест-драйв SkillUp">
      <div className="demo-grid">
        {/* Left Column: Interactive Skill Test & XP Meter */}
        <section
          className="demo-left-card"
          aria-label="Интерактивная проверка знаний и счётчик XP"
        >
          {/* Header & Tagline */}
          <div className="demo-left-header">
            <div className="demo-left-tagline">
              <span className="pill pill-lm">Интерактив прямо сейчас</span>
              <span
                style={{
                  fontSize: '12px',
                  fontWeight: 600,
                  color: 'rgb(var(--muted, 91 94 120))',
                }}
              >
                2 вопроса · до +100 XP
              </span>
            </div>

            <h1 className="demo-title font-display">
              Умные тесты и тренажёры вместо скучного зубрежа
            </h1>

            <p className="demo-subtitle">
              Проверьте свои знания в боевых задачах. Опыт начисляется в реальном времени,
              а эталон хранится на сервере платформы без раскрытия клиенту.
            </p>
          </div>

          {/* XP Progress Meter */}
          <XpMeter
            xp={xp}
            maxXp={100}
            showInfo={false}
            pillRef={meterPillRef}
            barRef={meterBarRef}
          />

          <hr className="demo-divider" />

          {/* Quiz Question Engine */}
          <QuizCard
            onCorrect={handleQuizCorrect}
            onReset={handleQuizReset}
            pointsPerQuestion={50}
            xpTarget={meterPillRef.current ?? '#td-xp'}
          />

          {/* Value propositions strip */}
          <div className="demo-features-strip" aria-label="Преимущества тренажёров">
            <div className="demo-feature-chip">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polyline points="20 6 9 17 4 12" />
              </svg>
              <span>Мгновенная проверка</span>
            </div>
            <div className="demo-feature-chip">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polyline points="20 6 9 17 4 12" />
              </svg>
              <span>4 формата задач</span>
            </div>
            <div className="demo-feature-chip">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polyline points="20 6 9 17 4 12" />
              </svg>
              <span>Без списываний</span>
            </div>
          </div>
        </section>

        {/* Right Column: 4 Interactive Labs Showcase */}
        <section
          className="demo-right-col"
          aria-label="Витрина браузерных тренажёров"
        >
          <LabsShowcase onXpEarned={handleLabXpEarned} />
        </section>
      </div>
    </div>
  );
};

export default DemoPage;
