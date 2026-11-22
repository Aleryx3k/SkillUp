import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import type { Course } from '../types/api';
import { fetchCourses } from '../api/publicApi';
import { FALLBACK_COURSES } from '../data/fallback';
import CourseCard from '../components/CourseCard';
import CourseDetailPage from './CourseDetailPage';
import { motionAnimate } from '../utils/springs';

const ITEMS_PER_PAGE = 3;

type TrackFilter = 'all' | 0 | 1;

export default function CoursesPage() {
  const { id } = useParams<{ id?: string }>();

  // If route is /courses/:id, render CourseDetailPage directly
  if (id) {
    return <CourseDetailPage />;
  }

  const [courses, setCourses] = useState<Course[]>(FALLBACK_COURSES);
  const [loading, setLoading] = useState<boolean>(true);
  const [trackFilter, setTrackFilter] = useState<TrackFilter>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Load courses from API with robust offline fallback
  useEffect(() => {
    let isMounted = true;
    setLoading(true);

    fetchCourses()
      .then((data) => {
        if (!isMounted) return;
        if (Array.isArray(data) && data.length > 0) {
          setCourses(data);
        } else {
          setCourses(FALLBACK_COURSES);
        }
      })
      .catch(() => {
        if (isMounted) setCourses(FALLBACK_COURSES);
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Filter courses by track and search keyword
  const filteredCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return courses.filter((c) => {
      const matchesTrack =
        trackFilter === 'all' || Number(c.track) === Number(trackFilter);

      const matchesSearch =
        !q ||
        (c.title || '').toLowerCase().includes(q) ||
        (c.description || '').toLowerCase().includes(q) ||
        (c.teacher?.fullName || '').toLowerCase().includes(q);

      return matchesTrack && matchesSearch;
    });
  }, [courses, trackFilter, searchQuery]);

  // Reset to page 1 whenever filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [trackFilter, searchQuery]);

  // Calculate pagination
  const totalPages = Math.max(1, Math.ceil(filteredCourses.length / ITEMS_PER_PAGE));
  const validPage = Math.min(currentPage, totalPages);

  const displayedCourses = useMemo(() => {
    const startIndex = (validPage - 1) * ITEMS_PER_PAGE;
    return filteredCourses.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [filteredCourses, validPage]);

  // Tactile bounce animation on click
  const triggerBounce = useCallback((el: HTMLElement) => {
    motionAnimate(
      el,
      [
        { transform: 'scale(1)' },
        { transform: 'scale(0.92)' },
        { transform: 'scale(1.06)' },
        { transform: 'scale(1)' },
      ],
      { duration: 280, spring: 'bouncy' }
    );
  }, []);

  const handleTrackChange = (newTrack: TrackFilter, e: React.MouseEvent<HTMLButtonElement>) => {
    triggerBounce(e.currentTarget);
    setTrackFilter(newTrack);
  };

  const handlePageChange = (newPage: number, e: React.MouseEvent<HTMLButtonElement>) => {
    triggerBounce(e.currentTarget);
    setCurrentPage(newPage);

    // Smoothly scroll to the showcase header
    const headEl = document.getElementById('catalog-showcase-head');
    if (headEl) {
      headEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleResetFilters = () => {
    setTrackFilter('all');
    setSearchQuery('');
    setCurrentPage(1);
  };

  return (
    <div className="courses-page-container">
      {/* Catalog Header */}
      <section id="catalog-showcase-head" className="showcase-card" aria-label="Карточки программ обучения">
        <div className="showcase-head">
          <div className="showcase-title-block">
            <span className="pill pill-catalog-badge">Живой каталог SkillUp</span>
            <h2 className="showcase-title">Выберите курс со старта</h2>
            <p className="showcase-subtitle">
              Интерактивная практика в тренажёрах, автотесты в браузере и именной диплом с QR-верификацией.
            </p>
          </div>

          {/* Filter Bar: Track Pills & Live Search */}
          <div className="filter-bar" role="toolbar" aria-label="Фильтры курсов">
            <div className="track-pills-group" role="group" aria-label="Фильтрация по направлению">
              <button
                type="button"
                className={`filter-pill ${trackFilter === 'all' ? 'is-active' : ''}`}
                onClick={(e) => handleTrackChange('all', e)}
                aria-pressed={trackFilter === 'all'}
              >
                Все
              </button>

              <button
                type="button"
                className={`filter-pill ${trackFilter === 0 ? 'is-active' : ''}`}
                onClick={(e) => handleTrackChange(0, e)}
                aria-pressed={trackFilter === 0}
              >
                Разработка
              </button>

              <button
                type="button"
                className={`filter-pill ${trackFilter === 1 ? 'is-active' : ''}`}
                onClick={(e) => handleTrackChange(1, e)}
                aria-pressed={trackFilter === 1}
              >
                Дизайн
              </button>
            </div>

            {/* Live Search Input */}
            <div className="search-wrap">
              <svg
                className="search-icon"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="8.5" cy="8.5" r="5.5" />
                <line x1="12.5" y1="12.5" x2="17" y2="17" />
              </svg>
              <input
                type="search"
                id="course-search"
                className="input course-search-input"
                placeholder="Поиск курса…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Поиск курса по названию или описанию"
              />
              {searchQuery && (
                <button
                  type="button"
                  className="search-clear-btn"
                  onClick={() => setSearchQuery('')}
                  aria-label="Очистить поиск"
                >
                  ✕
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Courses Grid */}
        <div
          id="course-cards"
          className="courses-grid"
          aria-busy={loading}
          aria-live="polite"
        >
          {loading ? (
            // Skeleton cards
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="course-card-skeleton" aria-hidden="true">
                <div className="skeleton-cover" />
                <div className="skeleton-body">
                  <div className="skeleton-line skeleton-title" />
                  <div className="skeleton-line skeleton-desc" />
                  <div className="skeleton-line skeleton-meta" />
                  <div className="skeleton-btns">
                    <div className="skeleton-btn" />
                    <div className="skeleton-btn" />
                  </div>
                </div>
              </div>
            ))
          ) : displayedCourses.length > 0 ? (
            displayedCourses.map((course) => (
              <CourseCard key={course.id} course={course} />
            ))
          ) : (
            <div className="courses-empty-state">
              <div className="empty-icon-box">🔍</div>
              <h3 className="empty-title">Курсов не найдено</h3>
              <p className="empty-desc">
                По текущему запросу «{searchQuery || (trackFilter === 0 ? 'Разработка' : 'Дизайн')}» ничего не найдено.
                Попробуйте изменить поисковые слова или сбросить фильтры.
              </p>
              <button
                type="button"
                className="btn btn-outline btn-sm empty-reset-btn"
                onClick={handleResetFilters}
              >
                Сбросить фильтры
              </button>
            </div>
          )}
        </div>

        {/* Pagination Section (3 items per page) */}
        {!loading && filteredCourses.length > 0 && (
          <div className="pagination-bar" role="navigation" aria-label="Постраничная навигация по каталогу">
            <div className="pagination-info">
              Показано {(validPage - 1) * ITEMS_PER_PAGE + 1}–
              {Math.min(validPage * ITEMS_PER_PAGE, filteredCourses.length)} из{' '}
              {filteredCourses.length} курсов
            </div>

            <div className="pagination-controls">
              {/* Previous page button */}
              <button
                type="button"
                className="btn btn-outline btn-sm page-nav-btn"
                disabled={validPage <= 1}
                onClick={(e) => handlePageChange(validPage - 1, e)}
                aria-label="Предыдущая страница каталога"
              >
                ← Назад
              </button>

              {/* Page number buttons */}
              <div className="page-numbers-list">
                {Array.from({ length: totalPages }, (_, idx) => {
                  const pNum = idx + 1;
                  const isActive = pNum === validPage;
                  return (
                    <button
                      key={pNum}
                      type="button"
                      className={`page-num-btn ${isActive ? 'is-active' : ''}`}
                      onClick={(e) => handlePageChange(pNum, e)}
                      aria-label={`Страница ${pNum}`}
                      aria-current={isActive ? 'page' : undefined}
                    >
                      {pNum}
                    </button>
                  );
                })}
              </div>

              {/* Next page button */}
              <button
                type="button"
                className="btn btn-outline btn-sm page-nav-btn"
                disabled={validPage >= totalPages}
                onClick={(e) => handlePageChange(validPage + 1, e)}
                aria-label="Следующая страница каталога"
              >
                Вперёд →
              </button>
            </div>
          </div>
        )}
      </section>

      <style>{`
        .courses-page-container {
          width: 100%;
          animation: slide-up 0.4s var(--spring-snappy, ease-out);
        }
        .showcase-card {
          border-radius: var(--radius-card, 28px);
          background: rgb(var(--surface));
          border: 1px solid rgb(var(--border));
          box-shadow: var(--shadow-poster, 0 28px 70px rgba(20, 21, 46, 0.1));
          padding: 32px 36px 40px;
          display: flex;
          flex-direction: column;
          gap: 28px;
        }
        .showcase-head {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 20px;
          padding-bottom: 20px;
          border-bottom: 1px solid rgb(var(--border));
        }
        .showcase-title-block {
          max-width: 580px;
        }
        .pill-catalog-badge {
          background: rgb(var(--cobalt-soft, 232 237 255));
          color: rgb(var(--link, 47 75 255));
          font-weight: 700;
          font-size: 12px;
          padding: 5px 12px;
        }
        .showcase-title {
          font-family: var(--font-brand, 'Unbounded', sans-serif);
          font-size: clamp(1.35rem, 2.5vw, 1.85rem);
          font-weight: 800;
          line-height: 1.25;
          margin: 10px 0 6px;
          color: rgb(var(--ink));
        }
        .showcase-subtitle {
          margin: 0;
          font-size: 14.5px;
          color: rgb(var(--muted));
          line-height: 1.45;
        }
        .filter-bar {
          display: flex;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
        }
        .track-pills-group {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          background: rgb(var(--surface-soft));
          padding: 4px;
          border-radius: var(--radius-pill, 999px);
          border: 1px solid rgb(var(--border));
        }
        .filter-pill {
          padding: 7px 16px;
          border-radius: var(--radius-pill, 999px);
          border: 1px solid transparent;
          background: transparent;
          color: rgb(var(--muted));
          font-size: 13.5px;
          font-weight: 700;
          cursor: pointer;
          white-space: nowrap;
          transition: background-color 0.2s ease, color 0.2s ease, border-color 0.2s ease;
        }
        .filter-pill:hover {
          color: rgb(var(--ink));
        }
        .filter-pill.is-active {
          background: rgb(var(--cobalt));
          color: #ffffff;
          box-shadow: 0 4px 12px rgba(47, 75, 255, 0.3);
        }
        .search-wrap {
          position: relative;
          display: flex;
          align-items: center;
        }
        .search-icon {
          position: absolute;
          left: 12px;
          width: 16px;
          height: 16px;
          color: rgb(var(--subtle));
          pointer-events: none;
        }
        .course-search-input {
          width: 240px;
          padding: 8px 32px 8px 34px;
          border-radius: 12px;
          border: 1px solid rgb(var(--border));
          background: rgb(var(--surface-soft));
          font-size: 13.5px;
          color: rgb(var(--ink));
          transition: border-color 0.2s ease, box-shadow 0.2s ease, width 0.2s ease;
        }
        .course-search-input:focus {
          outline: none;
          border-color: rgb(var(--link));
          background: rgb(var(--surface));
          box-shadow: 0 0 0 3px rgb(var(--cobalt-soft, 232 237 255));
          width: 270px;
        }
        .course-search-input::placeholder {
          color: rgb(var(--subtle));
        }
        .search-clear-btn {
          position: absolute;
          right: 10px;
          background: none;
          border: none;
          color: rgb(var(--subtle));
          font-size: 13px;
          cursor: pointer;
          padding: 2px 4px;
        }
        .search-clear-btn:hover {
          color: rgb(var(--ink));
        }
        .courses-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 20px;
        }
        .courses-empty-state {
          grid-column: 1 / -1;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 56px 20px;
          text-align: center;
          background: rgb(var(--surface-soft));
          border-radius: 20px;
          border: 1px dashed rgb(var(--border-strong));
        }
        .empty-icon-box {
          font-size: 32px;
          margin-bottom: 12px;
          opacity: 0.8;
        }
        .empty-title {
          font-family: var(--font-brand, 'Unbounded', sans-serif);
          font-size: 1.15rem;
          margin: 0 0 8px;
          color: rgb(var(--ink));
        }
        .empty-desc {
          margin: 0 0 20px;
          max-width: 440px;
          font-size: 14px;
          color: rgb(var(--muted));
          line-height: 1.5;
        }
        .empty-reset-btn {
          min-width: 160px;
        }
        .pagination-bar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 16px;
          padding-top: 16px;
          border-top: 1px solid rgb(var(--border));
        }
        .pagination-info {
          font-size: 13.5px;
          color: rgb(var(--muted));
          font-weight: 500;
        }
        .pagination-controls {
          display: inline-flex;
          align-items: center;
          gap: 8px;
        }
        .page-numbers-list {
          display: inline-flex;
          align-items: center;
          gap: 6px;
        }
        .page-num-btn {
          width: 36px;
          height: 36px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border-radius: 10px;
          border: 1px solid rgb(var(--border));
          background: rgb(var(--surface-soft));
          color: rgb(var(--ink));
          font-size: 13.5px;
          font-weight: 700;
          cursor: pointer;
          transition: background-color 0.2s ease, border-color 0.2s ease, color 0.2s ease;
        }
        .page-num-btn:hover {
          border-color: rgb(var(--link));
          color: rgb(var(--link));
        }
        .page-num-btn.is-active {
          background: rgb(var(--cobalt));
          border-color: rgb(var(--cobalt));
          color: #ffffff;
          box-shadow: 0 4px 12px rgba(47, 75, 255, 0.28);
        }
        .page-nav-btn {
          padding: 8px 14px;
        }
        /* Skeletons */
        .course-card-skeleton {
          border-radius: 20px;
          border: 1px solid rgb(var(--border));
          background: rgb(var(--surface-soft));
          overflow: hidden;
          display: flex;
          flex-direction: column;
        }
        .skeleton-cover {
          aspect-ratio: 16 / 8.5;
          background: linear-gradient(90deg, rgba(20,21,46,0.06) 25%, rgba(20,21,46,0.12) 50%, rgba(20,21,46,0.06) 75%);
          background-size: 200% 100%;
          animation: skeleton-pulse 1.5s infinite;
        }
        .skeleton-body {
          padding: 16px 18px 18px;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .skeleton-line {
          border-radius: 6px;
          background: linear-gradient(90deg, rgba(20,21,46,0.05) 25%, rgba(20,21,46,0.1) 50%, rgba(20,21,46,0.05) 75%);
          background-size: 200% 100%;
          animation: skeleton-pulse 1.5s infinite;
        }
        .skeleton-title {
          width: 75%;
          height: 20px;
        }
        .skeleton-desc {
          width: 95%;
          height: 38px;
        }
        .skeleton-meta {
          width: 60%;
          height: 14px;
          margin-top: 4px;
        }
        .skeleton-btns {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 8px;
          margin-top: 4px;
        }
        .skeleton-btn {
          height: 34px;
          border-radius: 10px;
          background: linear-gradient(90deg, rgba(20,21,46,0.05) 25%, rgba(20,21,46,0.1) 50%, rgba(20,21,46,0.05) 75%);
          background-size: 200% 100%;
          animation: skeleton-pulse 1.5s infinite;
        }
        @keyframes skeleton-pulse {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
        @media (max-width: 1024px) {
          .courses-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }
        @media (max-width: 680px) {
          .showcase-card {
            padding: 20px 18px 24px;
          }
          .courses-grid {
            grid-template-columns: 1fr;
          }
          .showcase-head {
            flex-direction: column;
            align-items: stretch;
          }
          .filter-bar {
            flex-direction: column;
            align-items: stretch;
          }
          .track-pills-group {
            display: flex;
            justify-content: space-between;
          }
          .filter-pill {
            flex: 1;
            text-align: center;
          }
          .search-wrap {
            width: 100%;
          }
          .course-search-input {
            width: 100% !important;
          }
          .pagination-bar {
            flex-direction: column;
            align-items: center;
          }
        }
      `}</style>
    </div>
  );
}
