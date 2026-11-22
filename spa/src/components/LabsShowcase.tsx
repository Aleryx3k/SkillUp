import React, { useState, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';

/* ─────────────────────────────────────────────────────────────────────────────
   TYPES & INTERFACES
───────────────────────────────────────────────────────────────────────────── */
export interface LabItem {
  id: 'code-order' | 'bug-hunt' | 'wcag' | 'brackets';
  number: number;
  title: string;
  tag: string;
  subtitle: string;
  desc: string;
  xp: number;
  icon: string;
  accentColor: string;
}

export interface LabsShowcaseProps {
  /** Optional callback when user completes an interactive mini-lab (+XP) */
  onXpEarned?: (amount: number, sourceEl: HTMLElement) => void;
  /** Optional navigation override for registration button */
  onOpenRegister?: () => void;
  /** Optional navigation override for catalog button */
  onOpenCourses?: () => void;
  className?: string;
  style?: React.CSSProperties;
}

/* ─────────────────────────────────────────────────────────────────────────────
   LABS DATA
───────────────────────────────────────────────────────────────────────────── */
const LABS_DATA: LabItem[] = [
  {
    id: 'code-order',
    number: 1,
    title: 'Порядок кода',
    tag: 'Python · Алгоритмы',
    subtitle: 'Соберите алгоритм Python из перепутанных строк.',
    desc: 'Переставьте логические блоки функции фильтрации в правильном порядке вызова и возврата.',
    xp: 25,
    icon: 'def',
    accentColor: '#FFE45C',
  },
  {
    id: 'bug-hunt',
    number: 2,
    title: 'Охота на баг',
    tag: 'JS · Дебаг',
    subtitle: 'Найдите скрытую логическую ошибку в функции JS.',
    desc: 'Найдите строку, где вместо строгого сравнения происходит непреднамеренное присваивание.',
    xp: 25,
    icon: '</>',
    accentColor: '#60A5FA',
  },
  {
    id: 'wcag-contrast',
    id_alias: 'wcag',
    number: 3,
    title: 'WCAG-контраст',
    tag: 'UI/UX · Доступность',
    subtitle: 'Подберите пару цветов под стандарт AA.',
    desc: 'Проверьте цветовой контраст текста и фона. Достигните минимального коэффициента 4.5:1 для обычного текста.',
    xp: 25,
    icon: '4.5:1',
    accentColor: '#34D399',
  } as unknown as LabItem,
  {
    id: 'brackets-balance',
    id_alias: 'brackets',
    number: 4,
    title: 'Баланс скобок',
    tag: 'Стек · Синтаксис',
    subtitle: 'Проверка вложенного синтаксиса через стек.',
    desc: 'Пошаговый тренажёр валидации вложенных круглых, квадратных и фигурных скобок с LIFO-структурой.',
    xp: 25,
    icon: '{ }',
    accentColor: '#F472B6',
  } as unknown as LabItem,
];

/* Helper to check prefers-reduced-motion */
function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   COMPONENT: LabsShowcase
───────────────────────────────────────────────────────────────────────────── */
export const LabsShowcase: React.FC<LabsShowcaseProps> = ({
  onXpEarned,
  onOpenRegister,
  onOpenCourses,
  className = '',
  style = {},
}) => {
  const navigate = useNavigate();

  // Active previewed lab (null = collapsed, or 0..3)
  const [activeLabIndex, setActiveLabIndex] = useState<number | null>(0);
  const [completedLabs, setCompletedLabs] = useState<Record<number, boolean>>({});

  // Lab 1 state (Code reorder)
  const initialPythonLines = useMemo(
    () => [
      { id: 'c', text: '    return [x for x in nums if x > 0]', correctIdx: 2 },
      { id: 'a', text: 'def filter_positives(nums):', correctIdx: 0 },
      { id: 'b', text: '    """Фильтрует только положительные числа"""', correctIdx: 1 },
    ],
    []
  );
  const [pythonLines, setPythonLines] = useState(initialPythonLines);
  const isPythonCorrect = useMemo(
    () => pythonLines.every((item, idx) => item.correctIdx === idx),
    [pythonLines]
  );

  // Lab 2 state (Bug hunt)
  const [selectedBugLine, setSelectedBugLine] = useState<number | null>(null);

  // Lab 3 state (WCAG contrast)
  const contrastPairs = useMemo(
    () => [
      { id: 1, fg: '#888888', bg: '#FFFFFF', ratio: '3.5:1', pass: false, label: 'Серый на белом (Недостаточно)' },
      { id: 2, fg: '#2F4BFF', bg: '#FFFFFF', ratio: '4.6:1', pass: true, label: 'Кобальт на белом (AA Pass ✓)' },
      { id: 3, fg: '#14152E', bg: '#FFE45C', ratio: '12.6:1', pass: true, label: 'Чернила на лимоне (AAA Pass ✓)' },
    ],
    []
  );
  const [selectedContrastIdx, setSelectedContrastIdx] = useState<number>(0);

  // Lab 4 state (Bracket stack)
  const bracketSequence = useMemo(() => ['{', '[', '(', ')', ']', '}'], []);
  const [stackStep, setStackStep] = useState<number>(0);

  // Mark completion & trigger optional XP callback
  const handleCompleteLab = useCallback(
    (labIdx: number, targetEl: HTMLElement) => {
      if (completedLabs[labIdx]) return;
      setCompletedLabs((prev) => ({ ...prev, [labIdx]: true }));
      if (onXpEarned) {
        onXpEarned(25, targetEl);
      }
    },
    [completedLabs, onXpEarned]
  );

  // Actions for Lab 1
  const movePythonLine = (index: number, direction: 'up' | 'down', e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const newIdx = direction === 'up' ? index - 1 : index + 1;
    if (newIdx < 0 || newIdx >= pythonLines.length) return;
    const updated = [...pythonLines];
    const temp = updated[index];
    updated[index] = updated[newIdx];
    updated[newIdx] = temp;
    setPythonLines(updated);

    if (updated.every((it, i) => it.correctIdx === i)) {
      handleCompleteLab(0, e.currentTarget);
    }
  };

  // Actions for Lab 2
  const selectJsLine = (lineIdx: number, e: React.MouseEvent<HTMLDivElement>) => {
    setSelectedBugLine(lineIdx);
    if (lineIdx === 2) {
      handleCompleteLab(1, e.currentTarget);
    }
  };

  // Actions for Lab 3
  const selectContrastPair = (idx: number, e: React.MouseEvent<HTMLButtonElement>) => {
    setSelectedContrastIdx(idx);
    if (contrastPairs[idx].pass) {
      handleCompleteLab(2, e.currentTarget);
    }
  };

  // Actions for Lab 4
  const advanceStack = (e: React.MouseEvent<HTMLButtonElement>) => {
    const nextStep = (stackStep + 1) % (bracketSequence.length + 1);
    setStackStep(nextStep);
    if (nextStep === bracketSequence.length) {
      handleCompleteLab(3, e.currentTarget);
    }
  };

  // Stack calculation for Lab 4
  const currentStack = useMemo(() => {
    const stack: string[] = [];
    for (let i = 0; i < stackStep; i++) {
      const char = bracketSequence[i];
      if (char === '{' || char === '[' || char === '(') {
        stack.push(char);
      } else {
        stack.pop();
      }
    }
    return stack;
  }, [stackStep, bracketSequence]);

  // Navigation handlers
  const handleOpenRegister = () => {
    if (onOpenRegister) {
      onOpenRegister();
    } else {
      navigate('/apply');
    }
  };

  const handleOpenCourses = () => {
    if (onOpenCourses) {
      onOpenCourses();
    } else {
      navigate('/courses');
    }
  };

  return (
    <div
      className={`labs-showcase-card ${className}`}
      style={{
        ...cardContainerStyle,
        ...style,
      }}
      aria-label="Витрина интерактивных тренажёров"
      role="region"
    >
      {/* ── CARD HEADER ── */}
      <div style={headerStyle}>
        <div style={headerTopRowStyle}>
          <span className="pill pill-lm" style={pillLemonStyle}>
            4 встроенных тренажёра
          </span>
          <span style={xpBonusPillStyle}>
            <svg
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#FFE45C"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
            </svg>
            +25 XP за каждый
          </span>
        </div>
        <h2 className="font-display" style={titleStyle}>
          Практика вместо переписывания
        </h2>
        <p style={subtitleStyle}>
          За каждую лабораторию начисляется <strong>+25 XP</strong>, а прогресс двигает ранг от «Новичка» до «Легенды».
          Попробуйте прямо сейчас:
        </p>
      </div>

      {/* ── 4 LAB TILES GRID ── */}
      <div
        className="labs-tiles-grid"
        style={tilesGridStyle}
        role="tablist"
        aria-label="Список интерактивных тренажёров"
      >
        {LABS_DATA.map((lab, index) => {
          const isActive = activeLabIndex === index;
          const isDone = completedLabs[index];

          return (
            <div
              key={lab.title}
              tabIndex={0}
              role="tab"
              aria-selected={isActive}
              aria-controls={`lab-panel-${index}`}
              id={`lab-tab-${index}`}
              className={`lab-tile ${isActive ? 'lab-tile-active' : ''}`}
              style={{
                ...tileBaseStyle,
                ...(isActive ? tileActiveStyle : {}),
                ...(isDone ? tileDoneStyle : {}),
              }}
              onClick={() => setActiveLabIndex(isActive ? null : index)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setActiveLabIndex(isActive ? null : index);
                }
              }}
            >
              {/* Tile header: Title + XP Badge */}
              <div style={tileHeaderStyle}>
                <div style={tileTitleGroupStyle}>
                  <span style={tileIconTagStyle}>{lab.icon}</span>
                  <strong style={tileTitleStyle}>{lab.title}</strong>
                </div>
                <span
                  style={{
                    ...tileBadgeStyle,
                    ...(isDone ? tileBadgeDoneStyle : {}),
                  }}
                  title={isDone ? 'Лаборатория пройдена (+25 XP)' : 'Награда за решение'}
                >
                  {isDone ? '✓ 25 XP' : `+${lab.xp} XP`}
                </span>
              </div>

              {/* Subtitle / Task */}
              <div style={tileDescStyle}>{lab.subtitle}</div>

              {/* Footer chip with tag & interactive cue */}
              <div style={tileFooterStyle}>
                <span style={tagChipStyle}>{lab.tag}</span>
                <span style={interactiveCueStyle}>
                  {isActive ? 'Свернуть ▲' : 'Тест-драйв ▶'}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* ── INTERACTIVE PREVIEW SANDBOX (DRAWER) ── */}
      {activeLabIndex !== null && (
        <div
          id={`lab-panel-${activeLabIndex}`}
          role="tabpanel"
          aria-labelledby={`lab-tab-${activeLabIndex}`}
          className="lab-sandbox-panel"
          style={sandboxPanelStyle}
        >
          {/* Top Bar inside Sandbox */}
          <div style={sandboxHeaderStyle}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ ...pillLemonStyle, fontSize: '11px', padding: '2px 8px' }}>
                Мини-лаборатория #{activeLabIndex + 1}
              </span>
              <strong style={{ fontSize: '13px', color: '#fff' }}>
                {LABS_DATA[activeLabIndex].title}
              </strong>
            </div>
            <button
              type="button"
              onClick={() => setActiveLabIndex(null)}
              style={closePreviewBtnStyle}
              aria-label="Закрыть предпросмотр тренажёра"
            >
              ✕
            </button>
          </div>

          {/* Mini-lab 1: Порядок кода (Python) */}
          {activeLabIndex === 0 && (
            <div style={miniLabContentStyle}>
              <div style={labPromptStyle}>
                Переставьте строки кода так, чтобы функция принимала список и возвращала только положительные числа:
              </div>
              <div style={{ display: 'grid', gap: 6, margin: '8px 0' }}>
                {pythonLines.map((line, idx) => (
                  <div
                    key={line.id}
                    style={{
                      ...codeLineBoxStyle,
                      borderLeft: line.correctIdx === idx ? '3px solid #34D399' : '3px solid #F59E0B',
                    }}
                  >
                    <code style={codeSnippetStyle}>{line.text}</code>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={(e) => movePythonLine(idx, 'up', e)}
                        style={arrowBtnStyle}
                        aria-label="Переместить строку вверх"
                      >
                        ▲
                      </button>
                      <button
                        type="button"
                        disabled={idx === pythonLines.length - 1}
                        onClick={(e) => movePythonLine(idx, 'down', e)}
                        style={arrowBtnStyle}
                        aria-label="Переместить строку вниз"
                      >
                        ▼
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <div style={labFeedbackRowStyle}>
                {isPythonCorrect ? (
                  <div style={successFeedbackStyle}>
                    ✓ Алгоритм собран верно! Синтаксис Python и отступы корректны (+25 XP).
                  </div>
                ) : (
                  <div style={hintFeedbackStyle}>
                    Подсказка: сначала идёт объявление <code>def</code>, затем docstring, затем <code>return</code>.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Mini-lab 2: Охота на баг (JS) */}
          {activeLabIndex === 1 && (
            <div style={miniLabContentStyle}>
              <div style={labPromptStyle}>
                Кликните по строке с критической ошибкой, нарушающей безопасность:
              </div>
              <div style={{ display: 'grid', gap: 4, margin: '8px 0', fontFamily: 'monospace', fontSize: '12px' }}>
                <div
                  style={{
                    ...jsLineStyle,
                    ...(selectedBugLine === 1 ? jsLineWrongStyle : {}),
                  }}
                  onClick={(e) => selectJsLine(1, e)}
                >
                  <span style={lineNumStyle}>1</span>
                  <span>function verifyRole(user) &#123;</span>
                </div>
                <div
                  style={{
                    ...jsLineStyle,
                    ...(selectedBugLine === 2 ? jsLineCorrectBugStyle : {}),
                  }}
                  onClick={(e) => selectJsLine(2, e)}
                >
                  <span style={lineNumStyle}>2</span>
                  <span>&nbsp;&nbsp;if (user.role = 'admin') &#123; <span style={{ opacity: 0.6 }}>// &lt;-- Кликните для проверки</span></span>
                </div>
                <div
                  style={{
                    ...jsLineStyle,
                    ...(selectedBugLine === 3 ? jsLineWrongStyle : {}),
                  }}
                  onClick={(e) => selectJsLine(3, e)}
                >
                  <span style={lineNumStyle}>3</span>
                  <span>&nbsp;&nbsp;&nbsp;&nbsp;return 'Доступ разрешён';</span>
                </div>
                <div
                  style={{
                    ...jsLineStyle,
                    ...(selectedBugLine === 4 ? jsLineWrongStyle : {}),
                  }}
                  onClick={(e) => selectJsLine(4, e)}
                >
                  <span style={lineNumStyle}>4</span>
                  <span>&nbsp;&nbsp;&#125;</span>
                </div>
              </div>
              <div style={labFeedbackRowStyle}>
                {selectedBugLine === 2 ? (
                  <div style={successFeedbackStyle}>
                    ✓ Точно! Одинарное равно <code>=</code> перезаписывает роль, делая условие всегда истинным. Нужно <code>===</code> (+25 XP).
                  </div>
                ) : selectedBugLine !== null ? (
                  <div style={hintFeedbackStyle}>
                    В этой строке ошибки нет. Обратите внимание на оператор сравнения внутри условия.
                  </div>
                ) : (
                  <div style={hintFeedbackStyle}>
                    Нажмите на строку, в которой допущена логическая ошибка.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Mini-lab 3: WCAG-контраст */}
          {activeLabIndex === 2 && (
            <div style={miniLabContentStyle}>
              <div style={labPromptStyle}>
                Выберите цветовую пару, проходящую международный критерий WCAG AA (контраст ≥ 4.5:1):
              </div>
              <div style={{ display: 'grid', gap: 6, margin: '8px 0' }}>
                {contrastPairs.map((pair, idx) => (
                  <button
                    key={pair.id}
                    type="button"
                    onClick={(e) => selectContrastPair(idx, e)}
                    style={{
                      ...contrastOptionBtnStyle,
                      border: selectedContrastIdx === idx ? '2px solid #FFE45C' : '1px solid rgba(255,255,255,0.15)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span
                        style={{
                          display: 'inline-block',
                          width: 48,
                          height: 24,
                          borderRadius: 6,
                          background: pair.bg,
                          color: pair.fg,
                          fontWeight: 700,
                          fontSize: '11px',
                          lineHeight: '24px',
                          textAlign: 'center',
                          border: '1px solid rgba(255,255,255,0.2)',
                        }}
                      >
                        Aa
                      </span>
                      <span style={{ fontSize: '12px', color: '#fff' }}>{pair.label}</span>
                    </div>
                    <span
                      style={{
                        padding: '2px 8px',
                        borderRadius: 999,
                        fontSize: '11px',
                        fontWeight: 700,
                        background: pair.pass ? 'rgba(52, 211, 153, 0.2)' : 'rgba(239, 68, 68, 0.2)',
                        color: pair.pass ? '#34D399' : '#F87171',
                        border: `1px solid ${pair.pass ? 'rgba(52,211,153,0.4)' : 'rgba(239,68,68,0.4)'}`,
                      }}
                    >
                      {pair.ratio}
                    </span>
                  </button>
                ))}
              </div>
              <div style={labFeedbackRowStyle}>
                {contrastPairs[selectedContrastIdx].pass ? (
                  <div style={successFeedbackStyle}>
                    ✓ Отличный выбор! Коэффициент {contrastPairs[selectedContrastIdx].ratio} гарантирует читаемость для людей с ослабленным зрением (+25 XP).
                  </div>
                ) : (
                  <div style={hintFeedbackStyle}>
                    Контраст {contrastPairs[selectedContrastIdx].ratio} ниже нормы 4.5:1. Текст будет трудно разобрать при солнечном свете.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Mini-lab 4: Баланс скобок (Стек) */}
          {activeLabIndex === 3 && (
            <div style={miniLabContentStyle}>
              <div style={labPromptStyle}>
                Трассировка скобочной структуры <code>&#123; [ ( ) ] &#125;</code>:
              </div>
              <div style={bracketTraceWrapStyle}>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <span style={{ fontSize: '12px', opacity: 0.8 }}>Символы:</span>
                  {bracketSequence.map((char, i) => (
                    <span
                      key={i}
                      style={{
                        padding: '3px 8px',
                        borderRadius: 6,
                        fontFamily: 'monospace',
                        fontSize: '13px',
                        fontWeight: 700,
                        background:
                          i === stackStep - 1
                            ? '#FFE45C'
                            : i < stackStep
                            ? 'rgba(255,255,255,0.2)'
                            : 'rgba(255,255,255,0.06)',
                        color: i === stackStep - 1 ? '#14152E' : '#fff',
                        transition: 'all 0.2s ease',
                      }}
                    >
                      {char}
                    </span>
                  ))}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: '12px', opacity: 0.8 }}>Состояние стека:</span>
                    <span style={stackBoxStyle}>
                      {currentStack.length === 0 ? '∅ (пуст)' : currentStack.join(' ')}
                    </span>
                  </div>
                  <button type="button" onClick={advanceStack} style={stepBtnStyle}>
                    {stackStep === bracketSequence.length ? 'Сбросить ↺' : 'Шаг проверки ▶'}
                  </button>
                </div>
              </div>
              <div style={labFeedbackRowStyle}>
                {stackStep === bracketSequence.length ? (
                  <div style={successFeedbackStyle}>
                    ✓ Проверка завершена! Стек пуст, скобки идеально сбалансированы. Сложность алгоритма O(N) (+25 XP).
                  </div>
                ) : (
                  <div style={hintFeedbackStyle}>
                    Нажимайте «Шаг проверки», чтобы проследить заталкивание (Push) открывающих и снятие (Pop) закрывающих скобок.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── CTA BUTTONS ROW ── */}
      <div style={ctaRowStyle}>
        <button
          type="button"
          onClick={handleOpenRegister}
          className="btn btn-lemon"
          style={ctaLemonBtnStyle}
          data-magnetic
        >
          <span>Открыть тренажёры</span>
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <line x1="5" y1="12" x2="19" y2="12" />
            <polyline points="12 5 19 12 12 19" />
          </svg>
        </button>

        <button
          type="button"
          onClick={handleOpenCourses}
          className="btn btn-outline"
          style={ctaOutlineBtnStyle}
          data-magnetic
        >
          Смотреть курсы
        </button>
      </div>

      {/* ── INLINE STYLES FOR HOVER, SPRING & ACCESSIBILITY ── */}
      <style>{`
        .labs-showcase-card {
          position: relative;
          overflow: hidden;
        }

        .labs-showcase-card::before {
          content: '';
          position: absolute;
          inset: 0;
          background: radial-gradient(circle at 85% 15%, rgba(255, 228, 92, 0.08) 0%, transparent 55%),
                      radial-gradient(circle at 10% 90%, rgba(47, 75, 255, 0.15) 0%, transparent 60%);
          pointer-events: none;
        }

        .lab-tile {
          cursor: pointer;
          user-select: none;
          transition: transform 0.32s cubic-bezier(0.34, 1.56, 0.64, 1),
                      background-color 0.2s ease,
                      border-color 0.2s ease,
                      box-shadow 0.25s ease;
          outline: none;
        }

        .lab-tile:hover {
          transform: translateY(-4px) scale(1.02);
          background: rgba(255, 255, 255, 0.15) !important;
          border-color: rgba(255, 228, 92, 0.45) !important;
          box-shadow: 0 12px 28px rgba(0, 0, 0, 0.28), 0 0 18px rgba(255, 228, 92, 0.12);
        }

        .lab-tile:focus-visible {
          border-color: #FFE45C !important;
          box-shadow: 0 0 0 3px rgba(255, 228, 92, 0.35);
        }

        .lab-tile:active {
          transform: translateY(-1px) scale(0.99);
        }

        .btn-lemon:hover {
          filter: brightness(0.96);
          box-shadow: 0 12px 26px rgba(255, 228, 92, 0.32);
        }

        @media (max-width: 640px) {
          .labs-tiles-grid {
            grid-template-columns: 1fr !important;
          }
          .labs-showcase-card {
            padding: 18px 16px !important;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .lab-tile {
            transition: none !important;
            transform: none !important;
          }
          .lab-tile:hover {
            transform: none !important;
          }
        }
      `}</style>
    </div>
  );
};

/* ─────────────────────────────────────────────────────────────────────────────
   STYLES OBJECTS
───────────────────────────────────────────────────────────────────────────── */
const cardContainerStyle: React.CSSProperties = {
  background: 'linear-gradient(155deg, #14152E 0%, #1A2268 45%, #2434A6 100%)',
  color: '#FFFFFF',
  borderRadius: 24,
  border: '1px solid rgba(255, 255, 255, 0.16)',
  padding: '24px 26px',
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'space-between',
  gap: 18,
  boxShadow: '0 24px 60px rgba(20, 21, 46, 0.24), 0 4px 16px rgba(47, 75, 255, 0.12)',
  minHeight: 480,
  position: 'relative',
};

const headerStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 6,
};

const headerTopRowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  flexWrap: 'wrap',
  gap: 8,
};

const pillLemonStyle: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  padding: '4px 11px',
  borderRadius: 999,
  fontSize: '11.5px',
  fontWeight: 700,
  background: '#FFE45C',
  color: '#14152E',
  letterSpacing: '0.01em',
};

const xpBonusPillStyle: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 5,
  padding: '3px 9px',
  borderRadius: 999,
  fontSize: '11.5px',
  fontWeight: 700,
  background: 'rgba(255, 228, 92, 0.16)',
  color: '#FFE45C',
  border: '1px solid rgba(255, 228, 92, 0.3)',
};

const titleStyle: React.CSSProperties = {
  margin: '6px 0 0',
  fontSize: 'clamp(1.15rem, 2vw, 1.35rem)',
  fontWeight: 800,
  lineHeight: 1.25,
  color: '#FFFFFF',
};

const subtitleStyle: React.CSSProperties = {
  margin: '2px 0 0',
  fontSize: '13px',
  opacity: 0.88,
  lineHeight: 1.45,
};

const tilesGridStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
  gap: 10,
};

const tileBaseStyle: React.CSSProperties = {
  minWidth: 0,
  padding: '12px 14px',
  borderRadius: 14,
  background: 'rgba(255, 255, 255, 0.08)',
  border: '1px solid rgba(255, 255, 255, 0.11)',
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'space-between',
  gap: 8,
};

const tileActiveStyle: React.CSSProperties = {
  background: 'rgba(255, 255, 255, 0.14)',
  borderColor: 'rgba(255, 228, 92, 0.65)',
  boxShadow: '0 0 16px rgba(255, 228, 92, 0.18)',
};

const tileDoneStyle: React.CSSProperties = {
  borderColor: 'rgba(52, 211, 153, 0.55)',
};

const tileHeaderStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 6,
};

const tileTitleGroupStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 6,
};

const tileIconTagStyle: React.CSSProperties = {
  fontFamily: 'monospace',
  fontSize: '10.5px',
  fontWeight: 700,
  background: 'rgba(255, 255, 255, 0.14)',
  color: '#FFE45C',
  padding: '2px 5px',
  borderRadius: 5,
};

const tileTitleStyle: React.CSSProperties = {
  color: '#FFE45C',
  fontSize: '13px',
  fontWeight: 700,
  letterSpacing: '-0.01em',
};

const tileBadgeStyle: React.CSSProperties = {
  fontSize: '11px',
  fontWeight: 700,
  color: '#FFE45C',
  background: 'rgba(255, 228, 92, 0.14)',
  border: '1px solid rgba(255, 228, 92, 0.28)',
  borderRadius: 999,
  padding: '2px 7px',
  whiteSpace: 'nowrap',
};

const tileBadgeDoneStyle: React.CSSProperties = {
  color: '#34D399',
  background: 'rgba(52, 211, 153, 0.18)',
  borderColor: 'rgba(52, 211, 153, 0.4)',
};

const tileDescStyle: React.CSSProperties = {
  fontSize: '11.5px',
  opacity: 0.86,
  lineHeight: 1.38,
};

const tileFooterStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  marginTop: 2,
};

const tagChipStyle: React.CSSProperties = {
  fontSize: '10.5px',
  color: 'rgba(255, 255, 255, 0.65)',
};

const interactiveCueStyle: React.CSSProperties = {
  fontSize: '11px',
  fontWeight: 600,
  color: '#FFE45C',
  opacity: 0.9,
};

const sandboxPanelStyle: React.CSSProperties = {
  background: 'rgba(10, 12, 32, 0.75)',
  border: '1px solid rgba(255, 228, 92, 0.35)',
  borderRadius: 16,
  padding: '14px 16px',
  display: 'flex',
  flexDirection: 'column',
  gap: 10,
  backdropFilter: 'blur(10px)',
};

const sandboxHeaderStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  paddingBottom: 6,
  borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
};

const closePreviewBtnStyle: React.CSSProperties = {
  background: 'transparent',
  border: 'none',
  color: 'rgba(255, 255, 255, 0.6)',
  fontSize: '13px',
  cursor: 'pointer',
  padding: '2px 6px',
};

const miniLabContentStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 8,
};

const labPromptStyle: React.CSSProperties = {
  fontSize: '12.5px',
  color: '#FFFFFF',
  opacity: 0.92,
};

const codeLineBoxStyle: React.CSSProperties = {
  background: 'rgba(255, 255, 255, 0.08)',
  padding: '7px 10px',
  borderRadius: 8,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 8,
};

const codeSnippetStyle: React.CSSProperties = {
  fontFamily: 'monospace',
  fontSize: '11.5px',
  color: '#FFE45C',
};

const arrowBtnStyle: React.CSSProperties = {
  background: 'rgba(255, 255, 255, 0.14)',
  border: '1px solid rgba(255, 255, 255, 0.2)',
  color: '#fff',
  borderRadius: 4,
  width: 22,
  height: 22,
  fontSize: '9px',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
};

const jsLineStyle: React.CSSProperties = {
  padding: '5px 8px',
  borderRadius: 6,
  background: 'rgba(255, 255, 255, 0.05)',
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  transition: 'background 0.15s ease',
};

const jsLineWrongStyle: React.CSSProperties = {
  background: 'rgba(239, 68, 68, 0.2)',
  border: '1px solid rgba(239, 68, 68, 0.5)',
};

const jsLineCorrectBugStyle: React.CSSProperties = {
  background: 'rgba(52, 211, 153, 0.22)',
  border: '1px solid #34D399',
};

const lineNumStyle: React.CSSProperties = {
  color: 'rgba(255, 255, 255, 0.35)',
  width: 14,
  fontSize: '11px',
};

const contrastOptionBtnStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: '7px 10px',
  borderRadius: 8,
  background: 'rgba(255, 255, 255, 0.06)',
  cursor: 'pointer',
  textAlign: 'left',
};

const bracketTraceWrapStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 10,
  background: 'rgba(255, 255, 255, 0.05)',
  padding: '10px 12px',
  borderRadius: 10,
};

const stackBoxStyle: React.CSSProperties = {
  fontFamily: 'monospace',
  fontSize: '12px',
  fontWeight: 700,
  color: '#FFE45C',
  background: 'rgba(255, 255, 255, 0.12)',
  padding: '2px 8px',
  borderRadius: 6,
};

const stepBtnStyle: React.CSSProperties = {
  background: '#FFE45C',
  color: '#14152E',
  border: 'none',
  borderRadius: 8,
  padding: '5px 11px',
  fontSize: '11.5px',
  fontWeight: 700,
  cursor: 'pointer',
};

const labFeedbackRowStyle: React.CSSProperties = {
  minHeight: 22,
  marginTop: 2,
};

const successFeedbackStyle: React.CSSProperties = {
  fontSize: '11.5px',
  color: '#34D399',
  fontWeight: 600,
};

const hintFeedbackStyle: React.CSSProperties = {
  fontSize: '11.5px',
  color: 'rgba(255, 255, 255, 0.75)',
};

const ctaRowStyle: React.CSSProperties = {
  display: 'flex',
  gap: 10,
  flexWrap: 'wrap',
  marginTop: 4,
};

const ctaLemonBtnStyle: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 8,
  background: '#FFE45C',
  color: '#14152E',
  borderRadius: 13,
  padding: '11px 18px',
  fontSize: '13.5px',
  fontWeight: 700,
  cursor: 'pointer',
  border: 'none',
  transition: 'transform 0.15s ease, box-shadow 0.15s ease',
};

const ctaOutlineBtnStyle: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  background: 'rgba(255, 255, 255, 0.12)',
  color: '#FFFFFF',
  border: '1px solid rgba(255, 255, 255, 0.28)',
  borderRadius: 13,
  padding: '11px 18px',
  fontSize: '13.5px',
  fontWeight: 600,
  cursor: 'pointer',
  transition: 'background 0.15s ease, border-color 0.15s ease',
};

export default LabsShowcase;
