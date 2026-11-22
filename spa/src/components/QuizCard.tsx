/**
 * QuizCard.tsx
 * Interactive question engine for SkillUp Demo Page.
 *
 * Implements:
 *   - Question 1: Python len([1, 2, 3, 4]) -> correct is '4 - общее число элементов списка'
 *   - Question 2: UI/UX contrast WCAG AA -> correct is '4.5:1 - стандарт читаемости'
 *   - Option buttons with tactile click, is-ok / is-no states
 *   - Error shake via `shakeElement` on incorrect selections
 *   - Status message with aria-live="polite"
 *   - 'Сбросить' button to reset answers
 *   - Web Animations API XP flight via `flyXpBadge` on correct answers
 *   - Fully accessible, WCAG AA compliant, prefers-reduced-motion safe
 */

import React, { useState, useCallback, useRef } from 'react';
import './QuizCard.css';
import { shakeElement } from '../utils/springs';
import { flyXpBadge } from '../utils/xpFly';

export interface QuizOption {
  id: string;
  label: string;
  letter: string;
  isCorrect: boolean;
}

export interface QuizQuestion {
  id: string;
  titlePrefix: string;
  code?: string;
  titleSuffix?: string;
  options: QuizOption[];
}

export interface QuizCardProps {
  /** Optional custom questions (defaults to Python len and WCAG AA contrast) */
  questions?: QuizQuestion[];
  /** Callback invoked on correct answer: (buttonEl: HTMLElement, points: number) => void */
  onCorrect?: (buttonEl: HTMLElement, points: number) => void;
  /** Callback invoked on incorrect answer: (buttonEl: HTMLElement) => void */
  onIncorrect?: (buttonEl: HTMLElement) => void;
  /** Callback invoked when the user resets quiz answers */
  onReset?: () => void;
  /** XP destination target element or CSS selector (defaults to '#td-xp') */
  xpTarget?: HTMLElement | string | null;
  /** Points awarded per correct answer (default 50) */
  pointsPerQuestion?: number;
  /** Optional container class name */
  className?: string;
  /** Optional inline styles */
  style?: React.CSSProperties;
}

export const DEFAULT_QUESTIONS: QuizQuestion[] = [
  {
    id: '1',
    titlePrefix: '1. Python: что вернёт ',
    code: 'len([1, 2, 3, 4])',
    titleSuffix: '?',
    options: [
      {
        id: '1-a',
        label: '3 — индексы начинаются с нуля',
        letter: 'A',
        isCorrect: false,
      },
      {
        id: '1-b',
        label: '4 - общее число элементов списка',
        letter: 'B',
        isCorrect: true,
      },
    ],
  },
  {
    id: '2',
    titlePrefix: '2. UI/UX: минимальный контраст обычного текста по ',
    code: 'WCAG AA',
    titleSuffix: '?',
    options: [
      {
        id: '2-a',
        label: '4.5:1 - стандарт читаемости',
        letter: 'A',
        isCorrect: true,
      },
      {
        id: '2-b',
        label: '1.5:1 — достаточно на белом фоне',
        letter: 'B',
        isCorrect: false,
      },
    ],
  },
];

const INITIAL_STATUS_MESSAGE =
  'Выберите варианты — сервер на платформе проверяет тесты так же, не раскрывая эталон клиенту.';

export const QuizCard: React.FC<QuizCardProps> = ({
  questions = DEFAULT_QUESTIONS,
  onCorrect,
  onIncorrect,
  onReset,
  xpTarget = '#td-xp',
  pointsPerQuestion = 50,
  className = '',
  style,
}) => {
  // Map of questionId -> selectedOptionId
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  // Map of questionId -> boolean (was it solved correctly)
  const [solvedMap, setSolvedMap] = useState<Record<string, boolean>>({});
  // Status message text
  const [statusMessage, setStatusMessage] = useState<string>(INITIAL_STATUS_MESSAGE);
  // Status message mood: 'normal' | 'ok' | 'error'
  const [statusMood, setStatusMood] = useState<'normal' | 'ok' | 'error'>('normal');

  const containerRef = useRef<HTMLDivElement>(null);

  // Determine if at least one question has been touched
  const hasAnswers = Object.keys(selectedAnswers).length > 0;

  // Handle option click
  const handleOptionClick = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>, question: QuizQuestion, option: QuizOption) => {
      const buttonEl = e.currentTarget;
      const questionId = question.id;
      const wasAlreadySolved = !!solvedMap[questionId];

      // Update selected answer
      setSelectedAnswers((prev) => ({
        ...prev,
        [questionId]: option.id,
      }));

      if (option.isCorrect) {
        // Correct answer selected
        setSolvedMap((prev) => {
          const nextSolved = { ...prev, [questionId]: true };
          const totalSolved = Object.values(nextSolved).filter(Boolean).length;
          const allQuestionsCount = questions.length;

          if (totalSolved >= allQuestionsCount) {
            setStatusMessage('Отлично! Все вопросы решены правильно — 100 XP набрано!');
          } else {
            setStatusMessage(`Верно! +${pointsPerQuestion} XP начислено — ответьте на второй вопрос.`);
          }
          return nextSolved;
        });

        setStatusMood('ok');

        // Only trigger XP animation and callback if this question was not previously solved
        if (!wasAlreadySolved) {
          // Trigger onCorrect callback
          if (onCorrect) {
            onCorrect(buttonEl, pointsPerQuestion);
          }

          // Trigger XP badge flight
          try {
            let targetEl: Element | null = null;
            if (typeof xpTarget === 'string') {
              targetEl = document.querySelector(xpTarget);
            } else if (xpTarget instanceof Element) {
              targetEl = xpTarget;
            }
            if (!targetEl && typeof document !== 'undefined') {
              targetEl = document.getElementById('td-xp');
            }

            if (targetEl) {
              flyXpBadge(buttonEl, targetEl, `+${pointsPerQuestion} XP`);
            }
          } catch {
            // Best effort animation
          }
        }
      } else {
        // Incorrect answer selected
        setSolvedMap((prev) => ({
          ...prev,
          [questionId]: false,
        }));

        setStatusMessage('Неверно — попробуйте другой вариант.');
        setStatusMood('error');

        // Tactile error shake
        shakeElement(buttonEl);

        if (onIncorrect) {
          onIncorrect(buttonEl);
        }
      }
    },
    [solvedMap, questions.length, pointsPerQuestion, onCorrect, onIncorrect, xpTarget],
  );

  // Handle reset
  const handleReset = useCallback(() => {
    setSelectedAnswers({});
    setSolvedMap({});
    setStatusMessage(INITIAL_STATUS_MESSAGE);
    setStatusMood('normal');

    if (onReset) {
      onReset();
    }
  }, [onReset]);

  return (
    <div
      ref={containerRef}
      className={`quiz-card ${className}`.trim()}
      style={style}
      id="td-questions-container"
    >
      <div className="quiz-questions-list" id="td-questions">
        {questions.map((question) => {
          const selectedOptionId = selectedAnswers[question.id];

          return (
            <div key={question.id} className="quiz-question-block" data-question-id={question.id}>
              <h3 className="quiz-question-title">
                {question.titlePrefix}
                {question.code && <code className="quiz-question-code">{question.code}</code>}
                {question.titleSuffix}
              </h3>

              <div className="quiz-options-group" role="group" aria-label={question.titlePrefix}>
                {question.options.map((option) => {
                  const isSelected = selectedOptionId === option.id;
                  let stateClass = '';
                  let badgeContent = option.letter;

                  if (isSelected) {
                    if (option.isCorrect) {
                      stateClass = 'is-ok';
                      badgeContent = '✓';
                    } else {
                      stateClass = 'is-no';
                      badgeContent = '✕';
                    }
                  }

                  return (
                    <button
                      key={option.id}
                      type="button"
                      className={`quiz-choice ${stateClass}`.trim()}
                      data-q={question.id}
                      data-ok={option.isCorrect ? '1' : '0'}
                      aria-pressed={isSelected}
                      onClick={(e) => handleOptionClick(e, question, option)}
                    >
                      <span className="quiz-choice-text">{option.label}</span>
                      <span className="quiz-choice-badge" aria-hidden="true">
                        {badgeContent}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <div className="quiz-footer">
        <div
          id="td-status"
          className={`quiz-status ${
            statusMood === 'ok' ? 'is-ok-msg' : statusMood === 'error' ? 'is-no-msg' : ''
          }`.trim()}
          aria-live="polite"
        >
          {statusMessage}
        </div>

        {hasAnswers && (
          <button
            type="button"
            id="td-reset"
            className="quiz-reset-btn"
            onClick={handleReset}
            aria-label="Сбросить ответы квиза"
          >
            <svg
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
              <path d="M3 3v5h5" />
            </svg>
            Сбросить
          </button>
        )}
      </div>
    </div>
  );
};

export default QuizCard;
