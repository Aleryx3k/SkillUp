import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import type { Course, Review } from '../types/api';
import { fetchCourseById } from '../api/publicApi';
import { FALLBACK_COURSES, FALLBACK_REVIEWS, pickCover } from '../data/fallback';
import { InlineCourseCover } from '../components/CourseCard';
import { motionAnimate } from '../utils/springs';

export default function CourseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [imgFailed, setImgFailed] = useState<boolean>(false);

  // Load course details
  useEffect(() => {
    let isMounted = true;
    setLoading(true);

    if (!id) {
      setCourse(FALLBACK_COURSES[0]);
      setLoading(false);
      return;
    }

    fetchCourseById(id)
      .then((data) => {
        if (!isMounted) return;
        if (data) {
          setCourse(data);
        } else {
          // Fallback search
          const found = FALLBACK_COURSES.find(
            (c) =>
              c.id.toLowerCase() === id.toLowerCase() ||
              c.id.includes(id) ||
              id.includes(c.id.replace('demo-', ''))
          );
          setCourse(found || null);
        }
      })
      .catch(() => {
        if (!isMounted) return;
        const found = FALLBACK_COURSES.find(
          (c) =>
            c.id.toLowerCase() === id.toLowerCase() ||
            c.id.includes(id) ||
            id.includes(c.id.replace('demo-', ''))
        );
        setCourse(found || null);
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [id]);

  // Tactile bounce helper
  const handleTactileClick = useCallback(
    (e: React.MouseEvent<HTMLElement>, callback: () => void) => {
      const target = e.currentTarget;
      motionAnimate(
        target,
        [
          { transform: 'scale(1)' },
          { transform: 'scale(0.93)' },
          { transform: 'scale(1.05)' },
          { transform: 'scale(1)' },
        ],
        { duration: 280, spring: 'bouncy' }
      );
      callback();
    },
    []
  );

  const handleApplyClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!course) return;
    handleTactileClick(e, () => {
      navigate(`/apply?course=${encodeURIComponent(course.id)}`);
    });
  };

  const handleBackClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    handleTactileClick(e, () => {
      navigate('/courses');
    });
  };

  if (loading) {
    return (
      <div className="course-detail-page">
        <div className="detail-loading-box">
          <div className="detail-skeleton-top" />
          <div className="detail-skeleton-hero" />
          <div className="detail-skeleton-grid">
            <div className="detail-skeleton-col-main" />
            <div className="detail-skeleton-col-side" />
          </div>
        </div>
        <style>{`
          .course-detail-page {
            width: 100%;
            padding-bottom: 30px;
          }
          .detail-loading-box {
            display: flex;
            flex-direction: column;
            gap: 20px;
          }
          .detail-skeleton-top {
            width: 140px;
            height: 24px;
            border-radius: 6px;
            background: rgba(20,21,46,0.08);
          }
          .detail-skeleton-hero {
            height: 240px;
            border-radius: 28px;
            background: linear-gradient(90deg, rgba(20,21,46,0.06) 25%, rgba(20,21,46,0.12) 50%, rgba(20,21,46,0.06) 75%);
            background-size: 200% 100%;
            animation: detail-pulse 1.5s infinite;
          }
          .detail-skeleton-grid {
            display: grid;
            grid-template-columns: 2fr 1fr;
            gap: 20px;
          }
          .detail-skeleton-col-main {
            height: 380px;
            border-radius: 24px;
            background: rgba(20,21,46,0.06);
          }
          .detail-skeleton-col-side {
            height: 380px;
            border-radius: 24px;
            background: rgba(20,21,46,0.06);
          }
          @keyframes detail-pulse {
            0% { background-position: 200% 0; }
            100% { background-position: -200% 0; }
          }
        `}</style>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="course-detail-page">
        <div className="course-not-found-card">
          <div className="not-found-emoji">📂</div>
          <h2 className="not-found-title">Курс не найден</h2>
          <p className="not-found-desc">
            Курс с идентификатором «{id}» не существует или был перемещён в архив.
          </p>
          <Link to="/courses" className="btn btn-primary btn-md">
            ← Вернуться ко всем курсам
          </Link>
        </div>
        <style>{`
          .course-not-found-card {
            border-radius: var(--radius-card, 28px);
            background: rgb(var(--surface));
            border: 1px solid rgb(var(--border));
            padding: 60px 24px;
            text-align: center;
            display: flex;
            flex-direction: column;
            align-items: center;
          }
          .not-found-emoji {
            font-size: 48px;
            margin-bottom: 16px;
          }
          .not-found-title {
            font-family: var(--font-brand, 'Unbounded', sans-serif);
            font-size: 1.5rem;
            margin: 0 0 10px;
            color: rgb(var(--ink));
          }
          .not-found-desc {
            color: rgb(var(--muted));
            font-size: 15px;
            margin: 0 0 24px;
            max-width: 480px;
          }
        `}</style>
      </div>
    );
  }

  const isDesign = Number(course.track) === 1;
  const coverSrc = pickCover(course);

  // Relevant reviews
  const relevantReviews: Review[] =
    course.reviews && course.reviews.length > 0
      ? course.reviews
      : FALLBACK_REVIEWS.filter(
          (r) =>
            !r.course?.title ||
            r.course.title.toLowerCase().includes(course.title.toLowerCase()) ||
            course.title.toLowerCase().includes(r.course.title.toLowerCase())
        );

  return (
    <div className="course-detail-page">
      {/* Top Breadcrumb Navigation */}
      <div className="detail-top-nav">
        <a href="#/courses" onClick={handleBackClick} className="back-link">
          <span className="back-arrow">←</span> Все курсы каталога
        </a>
      </div>

      {/* Hero Banner Section */}
      <section className="detail-hero-card" aria-label="Информация о программе">
        <div className="detail-hero-cover-wrap">
          {!imgFailed ? (
            <img
              src={coverSrc}
              alt={course.title}
              className="detail-hero-cover-img"
              onError={() => setImgFailed(true)}
            />
          ) : (
            <InlineCourseCover course={course} />
          )}
          <span className={`pill ${isDesign ? 'pill-pk' : 'pill-lm'} detail-hero-badge`}>
            {isDesign ? 'Дизайн & Прототипирование' : 'Разработка & Код'}
          </span>
        </div>

        <div className="detail-hero-info">
          <div className="hero-tags-strip">
            <span className="pill pill-soft">
              {course.modulesCount || course.modules?.length || 2} модуля
            </span>
            <span className="pill pill-soft">
              {course.lessonsCount ?? 4} уроков
            </span>
            {course.rating?.average && (
              <span className="pill pill-soft rating-pill">
                ★ {course.rating.average.toFixed(1)} ({course.rating.count} отзывов)
              </span>
            )}
            {course.studentsCount ? (
              <span className="pill pill-soft">
                {course.studentsCount} студентов
              </span>
            ) : null}
          </div>

          <h1 className="detail-hero-title">{course.title}</h1>

          <p className="detail-hero-description">
            {course.description ||
              'Полный практический курс: теория в сжатом виде, интерактивные браузерные тренажёры, домашние задания с проверкой наставником и официальный диплом.'}
          </p>

          <div className="detail-hero-actions">
            <button
              type="button"
              className="btn btn-primary btn-md hero-apply-btn"
              onClick={handleApplyClick}
              aria-label={`Записаться на курс ${course.title}`}
            >
              Записаться на курс →
            </button>
            <a
              href="#/demo"
              className="btn btn-outline btn-md"
              aria-label="Попробовать демо тренажёра"
            >
              Попробовать тренажёр
            </a>
          </div>
        </div>
      </section>

      {/* Main Content Grid: Curriculum on left, Mentor & Assurance on right */}
      <div className="detail-content-grid">
        {/* Left Column: Syllabus & Modules */}
        <div className="detail-main-column">
          <section className="detail-section-card" aria-label="Программа обучения">
            <h2 className="section-heading">Программа курса</h2>
            <p className="section-subheading">
              Пошаговый план от первых строк до самостоятельного проекта в портфолио.
            </p>

            <div className="modules-list">
              {course.modules && course.modules.length > 0 ? (
                course.modules.map((m, mIdx) => (
                  <div key={m.id || mIdx} className="module-item">
                    <div className="module-header">
                      <span className="module-number">0{mIdx + 1}</span>
                      <h3 className="module-title">{m.title}</h3>
                    </div>

                    {m.lessons && m.lessons.length > 0 && (
                      <ul className="lessons-list">
                        {m.lessons.map((lesson, lIdx) => (
                          <li key={lesson.id || lIdx} className="lesson-item">
                            <span className="lesson-check">✓</span>
                            <span className="lesson-name">{lesson.title}</span>
                            {lesson.duration && (
                              <span className="lesson-duration">{lesson.duration}</span>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))
              ) : (
                // Realistic fallback curriculum modules
                <>
                  <div className="module-item">
                    <div className="module-header">
                      <span className="module-number">01</span>
                      <h3 className="module-title">Основы и архитектура темы</h3>
                    </div>
                    <ul className="lessons-list">
                      <li className="lesson-item">
                        <span className="lesson-check">✓</span>
                        <span className="lesson-name">Введение в инструмент и настройка рабочего окружения</span>
                        <span className="lesson-duration">24:10</span>
                      </li>
                      <li className="lesson-item">
                        <span className="lesson-check">✓</span>
                        <span className="lesson-name">Базовые концепции, переменные и структуры данных</span>
                        <span className="lesson-duration">31:45</span>
                      </li>
                    </ul>
                  </div>

                  <div className="module-item">
                    <div className="module-header">
                      <span className="module-number">02</span>
                      <h3 className="module-title">Практика и выпускной проект</h3>
                    </div>
                    <ul className="lessons-list">
                      <li className="lesson-item">
                        <span className="lesson-check">✓</span>
                        <span className="lesson-name">Решение реальных кейсов в браузерном тренажёре</span>
                        <span className="lesson-duration">28:20</span>
                      </li>
                      <li className="lesson-item">
                        <span className="lesson-check">✓</span>
                        <span className="lesson-name">Финальная сборка проекта и подготовка к QR-сертификации</span>
                        <span className="lesson-duration">35:00</span>
                      </li>
                    </ul>
                  </div>
                </>
              )}
            </div>
          </section>

          {/* Practical features strip */}
          <section className="detail-section-card features-banner">
            <h3 className="features-title">Что входит в стоимость обучения</h3>
            <div className="features-grid">
              <div className="feature-tile">
                <span className="feature-icon">⚡</span>
                <span className="feature-text">4 браузерных тренажёра с мгновенной проверкой кода</span>
              </div>
              <div className="feature-tile">
                <span className="feature-icon">💬</span>
                <span className="feature-text">Живые вебинары и персональный чат с ментором</span>
              </div>
              <div className="feature-tile">
                <span className="feature-icon">🛡️</span>
                <span className="feature-text">Именной диплом с QR-верификацией подлинности</span>
              </div>
              <div className="feature-tile">
                <span className="feature-icon">📁</span>
                <span className="feature-text">Готовый проект в портфолио на GitHub или Figma</span>
              </div>
            </div>
          </section>

          {/* Reviews section */}
          {relevantReviews.length > 0 && (
            <section className="detail-section-card" aria-label="Отзывы студентов">
              <h2 className="section-heading">Отзывы выпускников</h2>
              <div className="reviews-list">
                {relevantReviews.map((rev, idx) => (
                  <div key={rev.id || idx} className="review-card">
                    <div className="review-header">
                      <span className="review-author">{rev.author}</span>
                      <span className="review-stars">★★★★★</span>
                    </div>
                    <p className="review-text">{rev.text}</p>
                    {rev.createdAt && (
                      <span className="review-date">
                        Выпуск {rev.createdAt.split('T')[0]}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Right Sidebar: Mentor & Actions */}
        <aside className="detail-sidebar-column">
          {/* Teacher Profile Card */}
          <div className="sidebar-card teacher-card">
            <span className="sidebar-card-label">Преподаватель курса</span>
            <div className="teacher-info-block">
              <div className="teacher-avatar">
                {course.teacher?.fullName
                  ? course.teacher.fullName
                      .split(' ')
                      .map((n) => n[0])
                      .join('')
                      .slice(0, 2)
                  : 'SU'}
              </div>
              <div>
                <h4 className="teacher-name">
                  {course.teacher?.fullName || 'Иван Преподаватель'}
                </h4>
                <p className="teacher-bio">
                  {course.teacher?.bio ||
                    'Эксперт с 8-летним стажем в IT-индустрии, автор практических программ обучения.'}
                </p>
              </div>
            </div>
          </div>

          {/* Certificate Assurance Card */}
          <div className="sidebar-card diploma-assurance-card">
            <div className="diploma-icon-row">
              <span className="diploma-icon">🎓</span>
              <span className="pill pill-ok">QR-верификация</span>
            </div>
            <h4 className="diploma-card-title">Именной сертификат</h4>
            <p className="diploma-card-desc">
              После сдачи финального задания вы получаете диплом с уникальным QR-кодом,
              подлинность которого работодатель может подтвердить онлайн за 2 секунды.
            </p>
            <a href="#/apply" className="diploma-verify-link">
              Проверить образец диплома →
            </a>
          </div>

          {/* Sticky CTA Card */}
          <div className="sidebar-card cta-sidebar-card">
            <h4 className="cta-card-title">Готовы приступить?</h4>
            <p className="cta-card-text">
              Заполните короткую заявку: подберём удобный темп, откроем личный кабинет и тестовые задания.
            </p>
            <button
              type="button"
              className="btn btn-primary btn-md cta-submit-btn"
              onClick={handleApplyClick}
            >
              Подать заявку на курс
            </button>
          </div>
        </aside>
      </div>

      <style>{`
        .course-detail-page {
          width: 100%;
          animation: slide-up 0.4s var(--spring-snappy, ease-out);
          display: flex;
          flex-direction: column;
          gap: 24px;
        }
        .detail-top-nav {
          display: flex;
          align-items: center;
        }
        .back-link {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          color: rgb(var(--link));
          font-weight: 700;
          font-size: 14px;
          text-decoration: none;
          transition: transform 0.2s ease;
        }
        .back-link:hover {
          transform: translateX(-3px);
        }
        .back-arrow {
          font-size: 16px;
        }
        /* Hero Card */
        .detail-hero-card {
          border-radius: var(--radius-card, 28px);
          background: rgb(var(--surface));
          border: 1px solid rgb(var(--border));
          box-shadow: var(--shadow-poster, 0 28px 70px rgba(20, 21, 46, 0.1));
          overflow: hidden;
          display: grid;
          grid-template-columns: minmax(0, 1fr) minmax(0, 1.25fr);
        }
        .detail-hero-cover-wrap {
          position: relative;
          background: #14152E;
          aspect-ratio: 16 / 10;
          overflow: hidden;
        }
        .detail-hero-cover-img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }
        .detail-hero-badge {
          position: absolute;
          left: 18px;
          top: 18px;
          z-index: 2;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
        }
        .detail-hero-info {
          padding: 32px 36px;
          display: flex;
          flex-direction: column;
          justify-content: center;
          gap: 14px;
        }
        .hero-tags-strip {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }
        .rating-pill {
          color: #E6A700;
          font-weight: 700;
        }
        .detail-hero-title {
          font-family: var(--font-brand, 'Unbounded', sans-serif);
          font-size: clamp(1.4rem, 2.6vw, 2rem);
          font-weight: 800;
          line-height: 1.2;
          margin: 0;
          color: rgb(var(--ink));
        }
        .detail-hero-description {
          font-size: 14.5px;
          color: rgb(var(--muted));
          line-height: 1.5;
          margin: 0;
        }
        .detail-hero-actions {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-top: 6px;
          flex-wrap: wrap;
        }
        .hero-apply-btn {
          min-width: 180px;
        }
        /* Content Grid */
        .detail-content-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.8fr) minmax(0, 1fr);
          gap: 24px;
        }
        .detail-main-column {
          display: flex;
          flex-direction: column;
          gap: 24px;
        }
        .detail-sidebar-column {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }
        .detail-section-card {
          border-radius: var(--radius-card, 28px);
          background: rgb(var(--surface));
          border: 1px solid rgb(var(--border));
          padding: 28px 32px;
        }
        .section-heading {
          font-family: var(--font-brand, 'Unbounded', sans-serif);
          font-size: 1.3rem;
          font-weight: 700;
          margin: 0 0 6px;
          color: rgb(var(--ink));
        }
        .section-subheading {
          margin: 0 0 20px;
          font-size: 14px;
          color: rgb(var(--muted));
        }
        /* Modules */
        .modules-list {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }
        .module-item {
          border: 1px solid rgb(var(--border));
          background: rgb(var(--surface-soft));
          border-radius: 18px;
          padding: 20px 22px;
        }
        .module-header {
          display: flex;
          align-items: center;
          gap: 14px;
          margin-bottom: 14px;
        }
        .module-number {
          font-family: var(--font-brand, 'Unbounded', sans-serif);
          font-size: 13px;
          font-weight: 800;
          color: rgb(var(--link));
          background: rgb(var(--cobalt-soft, 232 237 255));
          padding: 4px 10px;
          border-radius: 8px;
        }
        .module-title {
          font-family: var(--font-brand, 'Unbounded', sans-serif);
          font-size: 1.05rem;
          font-weight: 700;
          margin: 0;
          color: rgb(var(--ink));
        }
        .lessons-list {
          list-style: none;
          margin: 0;
          padding: 0;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .lesson-item {
          display: flex;
          align-items: center;
          gap: 10px;
          font-size: 13.5px;
          color: rgb(var(--ink));
          padding: 6px 0;
          border-bottom: 1px solid rgba(0, 0, 0, 0.04);
        }
        .lesson-check {
          color: rgb(var(--ok-fg, 11 92 65));
          font-weight: 800;
        }
        .lesson-name {
          flex: 1;
        }
        .lesson-duration {
          color: rgb(var(--subtle));
          font-size: 12px;
          font-variant-numeric: tabular-nums;
        }
        /* Features Banner */
        .features-banner {
          background: rgb(var(--surface-soft));
        }
        .features-title {
          font-family: var(--font-brand, 'Unbounded', sans-serif);
          font-size: 1.1rem;
          margin: 0 0 16px;
        }
        .features-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 14px;
        }
        .feature-tile {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          background: rgb(var(--surface));
          padding: 14px 16px;
          border-radius: 14px;
          border: 1px solid rgb(var(--border));
        }
        .feature-icon {
          font-size: 20px;
          flex-shrink: 0;
        }
        .feature-text {
          font-size: 13px;
          line-height: 1.4;
          color: rgb(var(--ink));
        }
        /* Reviews */
        .reviews-list {
          display: flex;
          flex-direction: column;
          gap: 14px;
        }
        .review-card {
          border: 1px solid rgb(var(--border));
          background: rgb(var(--surface-soft));
          border-radius: 16px;
          padding: 16px 18px;
        }
        .review-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 8px;
        }
        .review-author {
          font-weight: 700;
          font-size: 13.5px;
          color: rgb(var(--ink));
        }
        .review-stars {
          color: #E6A700;
          letter-spacing: 2px;
          font-size: 12px;
        }
        .review-text {
          margin: 0 0 6px;
          font-size: 13px;
          color: rgb(var(--muted));
          line-height: 1.45;
        }
        .review-date {
          font-size: 11.5px;
          color: rgb(var(--subtle));
        }
        /* Sidebar Cards */
        .sidebar-card {
          border-radius: 20px;
          background: rgb(var(--surface));
          border: 1px solid rgb(var(--border));
          padding: 22px 24px;
        }
        .sidebar-card-label {
          font-size: 11.5px;
          text-transform: uppercase;
          font-weight: 800;
          letter-spacing: 0.6px;
          color: rgb(var(--subtle));
          display: block;
          margin-bottom: 12px;
        }
        .teacher-info-block {
          display: flex;
          gap: 14px;
          align-items: flex-start;
        }
        .teacher-avatar {
          width: 48px;
          height: 48px;
          border-radius: 14px;
          background: rgb(var(--cobalt));
          color: #ffffff;
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: var(--font-brand, 'Unbounded', sans-serif);
          font-weight: 800;
          font-size: 15px;
          flex-shrink: 0;
        }
        .teacher-name {
          margin: 0 0 4px;
          font-size: 14.5px;
          font-weight: 700;
          color: rgb(var(--ink));
        }
        .teacher-bio {
          margin: 0;
          font-size: 12.5px;
          color: rgb(var(--muted));
          line-height: 1.4;
        }
        .diploma-assurance-card {
          background: rgb(var(--surface-soft));
        }
        .diploma-icon-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 10px;
        }
        .diploma-icon {
          font-size: 26px;
        }
        .diploma-card-title {
          font-family: var(--font-brand, 'Unbounded', sans-serif);
          font-size: 1rem;
          margin: 0 0 6px;
          color: rgb(var(--ink));
        }
        .diploma-card-desc {
          margin: 0 0 12px;
          font-size: 12.5px;
          color: rgb(var(--muted));
          line-height: 1.45;
        }
        .diploma-verify-link {
          font-size: 12.5px;
          color: rgb(var(--link));
          font-weight: 700;
          text-decoration: none;
        }
        .cta-sidebar-card {
          background: linear-gradient(145deg, #14152E 0%, #1E2554 100%);
          border-color: rgba(47, 75, 255, 0.35);
          color: #ffffff;
        }
        .cta-card-title {
          font-family: var(--font-brand, 'Unbounded', sans-serif);
          font-size: 1.1rem;
          margin: 0 0 8px;
          color: #ffffff;
        }
        .cta-card-text {
          margin: 0 0 16px;
          font-size: 13px;
          color: rgba(255, 255, 255, 0.75);
          line-height: 1.45;
        }
        .cta-submit-btn {
          width: 100%;
          background: var(--lemon, #FFE45C);
          color: var(--lemon-ink, #14152E);
          box-shadow: 0 6px 20px rgba(255, 228, 92, 0.28);
        }
        .cta-submit-btn:hover {
          filter: brightness(0.95);
        }
        @media (max-width: 900px) {
          .detail-hero-card {
            grid-template-columns: 1fr;
          }
          .detail-content-grid {
            grid-template-columns: 1fr;
          }
          .features-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
}
