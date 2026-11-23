import React, { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Course } from '../types/api';
import { pickCover } from '../data/fallback';
import { motionAnimate } from '../utils/springs';

export interface CourseCardProps {
  course: Course;
  onSelect?: (course: Course) => void;
  className?: string;
}

/**
 * Inline fallback vector SVG generator for course covers.
 * Provides crisp, themed graphics if external SVG images fail to load.
 */
export function InlineCourseCover({ course }: { course: Partial<Course> }) {
  const isDesign = Number(course.track) === 1;
  const title = course.title || 'Курс SkillUp';
  const gradId = `grad-${course.id || (isDesign ? 'design' : 'code')}-${Math.random().toString(36).slice(2, 6)}`;

  return (
    <svg
      viewBox="0 0 800 450"
      className="ad-course-cover-svg"
      role="img"
      aria-label={title}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          {isDesign ? (
            <>
              <stop offset="0%" stopColor="#1A1238" />
              <stop offset="45%" stopColor="#2E165B" />
              <stop offset="100%" stopColor="#D81B7B" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#0E1126" />
              <stop offset="45%" stopColor="#172266" />
              <stop offset="100%" stopColor="#2F4BFF" />
            </>
          )}
        </linearGradient>
        <pattern id={`grid-${gradId}`} width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
        </pattern>
      </defs>

      {/* Background Gradient & Grid */}
      <rect width="800" height="450" fill={`url(#${gradId})`} />
      <rect width="800" height="450" fill={`url(#grid-${gradId})`} />

      {/* Ambient glowing orbs */}
      <circle cx={isDesign ? 710 : 120} cy={isDesign ? 90 : 380} r="160" fill={isDesign ? '#D81B7B' : '#2F4BFF'} opacity="0.35" filter="blur(40px)" />
      <circle cx={isDesign ? 620 : 660} cy={isDesign ? 130 : 110} r="95" fill="#FFE45C" opacity="0.45" />

      {/* Decorative track icon / graphic */}
      {isDesign ? (
        <g transform="translate(560, 220)">
          {/* Design / Figma vector pen & canvas nodes */}
          <rect x="-80" y="-80" width="160" height="160" rx="36" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.2)" strokeWidth="2" />
          <circle cx="0" cy="0" r="44" fill="#D81B7B" opacity="0.8" />
          <path d="M -22 -14 L 22 -14 L 0 24 Z" fill="#FFE45C" />
          <circle cx="-42" cy="-42" r="6" fill="#FFF" />
          <circle cx="42" cy="-42" r="6" fill="#FFF" />
          <circle cx="42" cy="42" r="6" fill="#FFF" />
          <circle cx="-42" cy="42" r="6" fill="#FFF" />
        </g>
      ) : (
        <g transform="translate(560, 220)">
          {/* Code brackets & terminal symbol */}
          <rect x="-90" y="-70" width="180" height="140" rx="20" fill="rgba(20,21,46,0.85)" stroke="rgba(47,75,255,0.5)" strokeWidth="2" />
          <circle cx="-60" cy="-45" r="5" fill="#FF5F56" />
          <circle cx="-45" cy="-45" r="5" fill="#FFBD2E" />
          <circle cx="-30" cy="-45" r="5" fill="#27C93F" />
          <path d="M -45 -5 L -20 15 L -45 35" fill="none" stroke="#FFE45C" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="-10" y1="35" x2="25" y2="35" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" opacity="0.8" />
        </g>
      )}

      {/* Content preview tags on left side */}
      <g transform="translate(70, 160)">
        <rect x="0" y="0" width="140" height="26" rx="13" fill="rgba(255,255,255,0.14)" />
        <text x="14" y="17" fill="#FFFFFF" fontSize="12" fontWeight="700" fontFamily="sans-serif" letterSpacing="0.8">
          {isDesign ? '✦ UI/UX LAB' : '</> DEV LAB'}
        </text>

        {/* Title preview in cover */}
        <text x="0" y="70" fill="#FFFFFF" fontSize="26" fontWeight="800" fontFamily="sans-serif">
          {title.length > 28 ? title.slice(0, 26) + '…' : title}
        </text>

        {/* Highlight pill line */}
        <rect x="0" y="98" width="190" height="6" rx="3" fill="#FFE45C" />
      </g>
    </svg>
  );
}

export default function CourseCard({ course, onSelect, className = '' }: CourseCardProps) {
  const navigate = useNavigate();
  const [imgFailed, setImgFailed] = useState(false);

  const isDesign = Number(course.track) === 1;
  const coverSrc = pickCover(course);

  // Tactile bounce click helper
  const handleTactileClick = useCallback(
    (e: React.MouseEvent<HTMLElement>, callback: () => void) => {
      const target = e.currentTarget;
      motionAnimate(
        target,
        [
          { transform: 'scale(1)' },
          { transform: 'scale(0.94)' },
          { transform: 'scale(1.04)' },
          { transform: 'scale(1)' },
        ],
        { duration: 280, spring: 'bouncy' }
      );
      // Execute navigation / selection
      callback();
    },
    []
  );

  const handleCardClick = (e: React.MouseEvent) => {
    // Avoid double navigation if clicking on inner action buttons
    if ((e.target as HTMLElement).closest('button, a')) return;
    navigate(`/courses/${encodeURIComponent(course.id)}`);
  };

  const handleDetailsClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    handleTactileClick(e, () => {
      navigate(`/courses/${encodeURIComponent(course.id)}`);
    });
  };

  const handleApplyClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    handleTactileClick(e, () => {
      if (onSelect) {
        onSelect(course);
      }
      navigate(`/apply?course=${encodeURIComponent(course.id)}`);
    });
  };

  // Format rating display
  const ratingAvg =
    course.rating?.average !== null && course.rating?.average !== undefined
      ? course.rating.average.toFixed(1)
      : null;
  const ratingCount = course.rating?.count ?? 0;

  return (
    <article
      className={`ad-course ${className}`}
      onClick={handleCardClick}
      tabIndex={0}
      role="region"
      aria-label={`Курс ${course.title}`}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          navigate(`/courses/${encodeURIComponent(course.id)}`);
        }
      }}
    >
      {/* Cover Image / Inline Fallback SVG */}
      <div className="ad-course-cover">
        {!imgFailed ? (
          <img
            src={coverSrc}
            alt={course.title}
            loading="lazy"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <InlineCourseCover course={course} />
        )}

        {/* Track Pill Badge */}
        <span
          className={`pill ${isDesign ? 'pill-pk' : 'pill-lm'} ad-course-badge`}
          aria-label={`Направление: ${isDesign ? 'Дизайн' : 'Разработка'}`}
        >
          <span className="badge-indicator-dot" />
          {isDesign ? 'Дизайн' : 'Разработка'}
        </span>
      </div>

      {/* Card Body */}
      <div className="ad-course-body">
        <h3 className="ad-course-title" title={course.title}>
          {course.title}
        </h3>

        <p className="ad-course-desc" title={course.description}>
          {course.description || 'Уроки, интерактивные практические задания и диплом.'}
        </p>

        {/* Metadata Strip */}
        <div className="ad-course-meta">
          <span>{course.lessonsCount ?? 0} ур.</span>
          <span className="meta-sep">·</span>
          <span>{course.teacher?.fullName || 'Преподаватель SkillUp'}</span>
          {ratingAvg && (
            <>
              <span className="meta-sep">·</span>
              <span className="rating-span" aria-label={`Рейтинг ${ratingAvg}`}>
                ★ {ratingAvg}
                {ratingCount > 0 && <span className="rating-count"> ({ratingCount})</span>}
              </span>
            </>
          )}
          {course.studentsCount ? (
            <>
              <span className="meta-sep">·</span>
              <span>{course.studentsCount} уч.</span>
            </>
          ) : null}
        </div>

        {/* Action Buttons */}
        <div className="ad-course-btns">
          <button
            type="button"
            className="btn btn-outline btn-sm ad-btn-details"
            onClick={handleDetailsClick}
            aria-label={`Подробнее о курсе ${course.title}`}
          >
            Подробнее
          </button>

          <button
            type="button"
            className="btn btn-primary btn-sm ad-btn-apply"
            onClick={handleApplyClick}
            aria-label={`Выбрать курс ${course.title} и перейти к заявке`}
          >
            Выбрать →
          </button>
        </div>
      </div>

      <style>{`
        .ad-course {
          border: 1px solid rgb(var(--border));
          border-radius: 20px;
          background: rgb(var(--surface-soft));
          overflow: hidden;
          display: flex;
          flex-direction: column;
          cursor: pointer;
          position: relative;
          transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1),
                      border-color 0.2s ease,
                      box-shadow 0.24s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .ad-course:hover {
          transform: translateY(-4px);
          border-color: rgb(var(--link));
          box-shadow: var(--shadow-tile, 0 12px 32px rgba(20, 21, 46, 0.08));
        }
        .ad-course:focus-visible {
          outline: 3px solid rgb(var(--link));
          outline-offset: 2px;
        }
        .ad-course-cover {
          position: relative;
          aspect-ratio: 16 / 8.5;
          overflow: hidden;
          background: #14152E;
        }
        .ad-course-cover img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
          transition: transform 0.4s ease;
        }
        .ad-course:hover .ad-course-cover img {
          transform: scale(1.03);
        }
        .ad-course-cover-svg {
          width: 100%;
          height: 100%;
          display: block;
          object-fit: cover;
        }
        .ad-course-badge {
          position: absolute;
          left: 12px;
          top: 12px;
          z-index: 2;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        }
        .badge-indicator-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: currentColor;
          display: inline-block;
          margin-right: 4px;
        }
        .ad-course-body {
          padding: 16px 18px 18px;
          display: flex;
          flex-direction: column;
          gap: 8px;
          flex: 1;
        }
        .ad-course-title {
          margin: 0;
          font-family: var(--font-brand, 'Unbounded', sans-serif);
          font-size: 0.98rem;
          font-weight: 700;
          line-height: 1.3;
          color: rgb(var(--ink));
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
        .ad-course-desc {
          margin: 0;
          font-size: 13.5px;
          line-height: 1.45;
          color: rgb(var(--muted));
          flex: 1;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
        .ad-course-meta {
          font-size: 12.5px;
          color: rgb(var(--muted));
          padding-top: 10px;
          border-top: 1px solid rgb(var(--border));
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 4px;
        }
        .meta-sep {
          opacity: 0.5;
        }
        .rating-span {
          color: #E6A700;
          font-weight: 700;
        }
        .rating-count {
          color: rgb(var(--muted));
          font-weight: 400;
        }
        .ad-course-btns {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 8px;
          margin-top: 6px;
        }
        .btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          border-radius: 12px;
          border: 1px solid transparent;
          font-weight: 700;
          cursor: pointer;
          white-space: nowrap;
          text-decoration: none;
          user-select: none;
          transition: transform 0.15s ease, background-color 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease;
        }
        .btn-sm {
          padding: 8px 12px;
          font-size: 13px;
          border-radius: 10px;
        }
        .btn-outline {
          background: rgb(var(--surface));
          color: rgb(var(--ink));
          border-color: rgb(var(--border-strong));
        }
        .btn-outline:hover {
          border-color: rgb(var(--link));
          color: rgb(var(--link));
        }
        .btn-primary {
          background: rgb(var(--cobalt));
          color: #ffffff;
          box-shadow: 0 6px 18px rgba(47, 75, 255, 0.28);
        }
        .btn-primary:hover {
          background: rgb(var(--cobalt-hover));
        }
        .pill {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 4px 10px;
          border-radius: var(--radius-pill, 999px);
          font-size: 11.5px;
          font-weight: 700;
          white-space: nowrap;
        }
        .pill-lm {
          background: var(--lemon, #FFE45C);
          color: var(--lemon-ink, #14152E);
        }
        .pill-pk {
          background: rgb(var(--pink-soft, 253 231 242));
          color: rgb(var(--pink, 216 27 122));
        }
        @media (max-width: 480px) {
          .ad-course-btns {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </article>
  );
}
