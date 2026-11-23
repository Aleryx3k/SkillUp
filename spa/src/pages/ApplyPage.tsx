import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  fetchCourses,
  fetchFeaturedReview,
  fetchContacts,
  fetchCaptcha,
  submitApplication,
  verifyCertificate,
} from '../api/publicApi';
import type {
  Course,
  Review,
  Contacts,
  CaptchaData,
  CertificateVerification,
} from '../types/api';
import { shakeElement, motionAnimate } from '../utils/springs';

/* ─────────────────────────────────────────────────────────────────────────────
   SCOPED STYLES
   Exact design tokens, high contrast, responsive 2-column split, dark/light parity
───────────────────────────────────────────────────────────────────────────── */
const APPLY_PAGE_CSS = `
.apply-page-container {
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
  padding: 18px 24px 36px;
  animation: slide-up 0.4s var(--spring-glide) both;
}

.apply-split {
  display: grid;
  grid-template-columns: minmax(0, 0.95fr) minmax(0, 1.05fr);
  gap: 22px;
  align-items: stretch;
}

@media (max-width: 920px) {
  .apply-split {
    grid-template-columns: minmax(0, 1fr);
    gap: 18px;
  }
  .apply-page-container {
    padding: 12px 14px 28px;
  }
}

/* ─── Left Promo & Trust Card ────────────────────────────────────────────── */
.apply-trust-card {
  background: linear-gradient(155deg, #14152E 0%, #20339E 55%, #2436B8 100%);
  color: #FFFFFF;
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 20px;
  padding: 26px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 20px;
  box-shadow: 0 16px 40px rgba(20, 21, 46, 0.22);
  position: relative;
  overflow: hidden;
}

.apply-trust-card::before {
  content: '';
  position: absolute;
  top: -50px;
  right: -50px;
  width: 180px;
  height: 180px;
  background: radial-gradient(circle, rgba(255, 228, 92, 0.12) 0%, transparent 70%);
  pointer-events: none;
}

.trust-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.trust-badge-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.pill-trust {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 11px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 700;
  letter-spacing: 0.02em;
  background: rgba(143, 227, 190, 0.18);
  color: #8FE3BE;
  border: 1px solid rgba(143, 227, 190, 0.35);
}

.trust-title {
  font-family: var(--font-brand, 'Unbounded', sans-serif);
  font-size: clamp(1.2rem, 2.2vw, 1.45rem);
  font-weight: 700;
  line-height: 1.25;
  margin: 0;
  color: #FFFFFF;
}

.trust-subtitle {
  font-size: 13px;
  color: rgba(255, 255, 255, 0.82);
  margin: 0;
  line-height: 1.45;
}

/* ─── QR Verification Block ─────────────────────────────────────────────── */
.verify-box {
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 14px;
  padding: 14px;
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
}

.verify-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}

.verify-label {
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--lemon, #FFE45C);
  display: flex;
  align-items: center;
  gap: 6px;
}

.verify-input-group {
  display: flex;
  gap: 8px;
  align-items: center;
}

@media (max-width: 480px) {
  .verify-input-group {
    flex-direction: column;
    align-items: stretch;
  }
}

.input-verify {
  flex: 1;
  min-width: 0;
  background: #FFFFFF !important;
  color: #14152E !important;
  border: 1px solid rgba(255, 255, 255, 0.3) !important;
  border-radius: 9px;
  padding: 8.5px 12px;
  font-size: 13px;
  font-weight: 500;
  outline: none;
  transition: box-shadow 0.18s ease;
}

.input-verify::placeholder {
  color: #7B819E;
}

.input-verify:focus {
  box-shadow: 0 0 0 3px rgba(255, 228, 92, 0.45);
}

.btn-verify {
  background: var(--lemon, #FFE45C);
  color: var(--lemon-ink, #14152E);
  font-weight: 700;
  font-size: 12.5px;
  padding: 8.5px 14px;
  border-radius: 9px;
  border: none;
  cursor: pointer;
  white-space: nowrap;
  transition: transform 0.14s ease, filter 0.14s ease;
  flex-shrink: 0;
}

.btn-verify:hover:not(:disabled) {
  filter: brightness(1.06);
  transform: translateY(-1px);
}

.btn-verify:active:not(:disabled) {
  transform: translateY(0);
}

.btn-verify:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.verify-status {
  margin: 8px 0 0;
  font-size: 12px;
  line-height: 1.4;
  min-height: 18px;
  word-break: break-word;
}

.badge-valid {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border-radius: 8px;
  background: rgba(143, 227, 190, 0.2);
  border: 1px solid rgba(143, 227, 190, 0.45);
  color: #8FE3BE;
  font-weight: 600;
  font-size: 12px;
  width: 100%;
}

.badge-valid svg {
  flex-shrink: 0;
}

.badge-invalid {
  color: #FDA4AF;
  font-weight: 500;
  display: flex;
  align-items: center;
  gap: 5px;
}

/* ─── Quote & Review Box ─────────────────────────────────────────────────── */
.quote-box {
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 14px;
  padding: 13px 15px;
  font-size: 12.5px;
  line-height: 1.45;
  color: rgba(255, 255, 255, 0.94);
}

.quote-stars {
  color: var(--lemon, #FFE45C);
  font-weight: 700;
  margin-bottom: 4px;
  display: flex;
  align-items: center;
  gap: 6px;
}

.quote-author {
  color: rgba(255, 255, 255, 0.75);
  font-weight: 500;
}

.quote-text {
  font-style: italic;
  margin: 0;
}

/* ─── Contacts Block ─────────────────────────────────────────────────────── */
.contacts-block {
  background: rgba(0, 0, 0, 0.15);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 14px;
  padding: 13px 15px;
  font-size: 12.5px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  color: rgba(255, 255, 255, 0.9);
}

.contact-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.contact-key {
  color: var(--lemon, #FFE45C);
  font-weight: 700;
  min-width: 62px;
}

.contact-link {
  color: #FFFFFF;
  text-decoration: underline;
  text-underline-offset: 3px;
  transition: opacity 0.15s ease;
}

.contact-link:hover {
  opacity: 0.82;
}

.contacts-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 4px;
}

.btn-pill-ghost {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  background: rgba(255, 255, 255, 0.12);
  color: #FFFFFF;
  font-size: 11.5px;
  font-weight: 600;
  padding: 5px 11px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  cursor: pointer;
  text-decoration: none;
  transition: background 0.15s ease, transform 0.14s ease;
}

.btn-pill-ghost:hover {
  background: rgba(255, 255, 255, 0.2);
  transform: translateY(-1px);
}

/* ─── Right Application Form Card ────────────────────────────────────────── */
.apply-form-card {
  background: rgb(var(--card-bg, 255 255 255));
  border: 1px solid rgb(var(--border, 214 221 240));
  border-radius: 20px;
  padding: 28px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  box-shadow: 0 16px 40px rgba(20, 21, 46, 0.08);
}

@media (max-width: 640px) {
  .apply-form-card {
    padding: 20px 16px;
  }
}

.form-header {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.form-title {
  font-family: var(--font-brand, 'Unbounded', sans-serif);
  font-size: clamp(1.15rem, 2vw, 1.35rem);
  font-weight: 700;
  color: rgb(var(--ink, 20 21 46));
  margin: 0;
}

.form-subtitle {
  font-size: 12.5px;
  color: rgb(var(--muted, 84 89 118));
  margin: 0;
}

.form-row-2 {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 10px;
}

@media (max-width: 640px) {
  .form-row-2 {
    grid-template-columns: minmax(0, 1fr);
    gap: 10px;
  }
}

.app-input {
  width: 100%;
  min-width: 0;
  border-radius: 10px;
  border: 1px solid rgb(var(--border-strong, 184 194 224));
  background: rgb(var(--card-bg, 255 255 255));
  color: rgb(var(--ink, 20 21 46));
  padding: 9.5px 12px;
  font-size: 13.5px;
  transition: border-color 0.18s ease, box-shadow 0.18s ease;
  font-family: inherit;
}

.app-input::placeholder {
  color: rgb(var(--subtle, 132 138 168));
}

.app-input:focus {
  outline: none;
  border-color: rgb(var(--link, 47 75 255));
  box-shadow: 0 0 0 3px rgba(47, 75, 255, 0.18);
}

select.app-input {
  cursor: pointer;
  appearance: auto;
}

textarea.app-input {
  resize: vertical;
  min-height: 64px;
}

/* ─── Captcha Box ────────────────────────────────────────────────────────── */
.captcha-container {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  padding: 9px 12px;
  border-radius: 12px;
  background: rgb(var(--surface-soft, 245 247 253));
  border: 1px solid rgb(var(--border, 214 221 240));
}

.captcha-question {
  font-size: 13px;
  font-weight: 700;
  color: rgb(var(--ink, 20 21 46));
  min-width: 130px;
}

.captcha-input {
  width: 90px;
  padding: 7px 10px;
  font-size: 13px;
  text-align: center;
  font-weight: 700;
}

.btn-captcha-refresh {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 8px;
  background: transparent;
  border: 1px solid rgb(var(--border-strong, 184 194 224));
  color: rgb(var(--muted, 84 89 118));
  cursor: pointer;
  transition: all 0.16s ease;
}

.btn-captcha-refresh:hover {
  background: rgb(var(--card-bg, 255 255 255));
  color: rgb(var(--ink, 20 21 46));
  border-color: rgb(var(--link, 47 75 255));
  transform: rotate(35deg);
}

.btn-captcha-refresh:active {
  transform: rotate(180deg);
}

/* ─── Submit Button ──────────────────────────────────────────────────────── */
.btn-submit-app {
  background: rgb(var(--cobalt, 47 75 255));
  color: #FFFFFF;
  font-family: var(--font-brand, 'Unbounded', sans-serif);
  font-size: 13.5px;
  font-weight: 700;
  letter-spacing: 0.02em;
  padding: 12px 20px;
  border-radius: 12px;
  border: none;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  transition: background 0.18s ease, transform 0.14s ease, box-shadow 0.18s ease;
  box-shadow: 0 4px 14px rgba(47, 75, 255, 0.28);
}

.btn-submit-app:hover:not(:disabled) {
  background: rgb(var(--cobalt-hover, 32 54 214));
  transform: translateY(-1.5px);
  box-shadow: 0 6px 20px rgba(47, 75, 255, 0.38);
}

.btn-submit-app:active:not(:disabled) {
  transform: translateY(0);
}

.btn-submit-app:disabled {
  opacity: 0.65;
  cursor: not-allowed;
  transform: none;
  box-shadow: none;
}

/* ─── Submission Status ──────────────────────────────────────────────────── */
.form-status-msg {
  margin: 0;
  font-size: 13px;
  line-height: 1.45;
  min-height: 19px;
  font-weight: 500;
  transition: opacity 0.2s ease;
}

.form-status-msg.is-ok {
  color: rgb(var(--ok-fg, 11 92 65));
}

.form-status-msg.is-err {
  color: rgb(var(--err-fg, 194 38 75));
}
`;

/* ─────────────────────────────────────────────────────────────────────────────
   COMPONENT: QrVerifyForm
   Code input, verify button, ?code= query param support, error shake, success badge
───────────────────────────────────────────────────────────────────────────── */
export interface QrVerifyFormProps {
  initialCode?: string;
  onVerified?: (res: CertificateVerification) => void;
}

export function QrVerifyForm({ initialCode = '', onVerified }: QrVerifyFormProps) {
  const [code, setCode] = useState(initialCode);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationResult, setVerificationResult] = useState<CertificateVerification | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>('');

  const inputRef = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLParagraphElement>(null);
  const lastVerifiedCode = useRef<string>('');

  const handleVerify = useCallback(
    async (codeToVerify?: string) => {
      const targetCode = String(codeToVerify ?? code).trim();

      if (!targetCode) {
        setErrorMessage('Введите код проверки с диплома.');
        setVerificationResult(null);
        shakeElement(inputRef.current);
        return;
      }

      setIsVerifying(true);
      setErrorMessage('');
      setVerificationResult(null);

      try {
        const res = await verifyCertificate(targetCode);

        if (res.valid) {
          setVerificationResult(res);
          setErrorMessage('');
          onVerified?.(res);

          // Animate confirmation badge pop
          if (resultRef.current) {
            motionAnimate(
              resultRef.current,
              [
                { opacity: 0, transform: 'scale(0.94) translateY(4px)' },
                { opacity: 1, transform: 'scale(1) translateY(0)' },
              ],
              { spring: 'bouncy' }
            );
          }
        } else {
          setVerificationResult(null);
          setErrorMessage(res.error || 'Сертификат с таким кодом не найден.');
          shakeElement(inputRef.current);
        }
      } catch (err) {
        setVerificationResult(null);
        setErrorMessage('Ошибка проверки: нет связи с сервером.');
        shakeElement(inputRef.current);
      } finally {
        setIsVerifying(false);
      }
    },
    [code, onVerified]
  );

  // Auto-verify if initialCode was supplied via ?code= query param or updated
  useEffect(() => {
    if (initialCode && initialCode !== lastVerifiedCode.current) {
      lastVerifiedCode.current = initialCode;
      setCode(initialCode);
      handleVerify(initialCode);
    }
  }, [initialCode, handleVerify]);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleVerify();
  };

  return (
    <div className="verify-box">
      <div className="verify-header">
        <span className="verify-label">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="3" y="3" width="7" height="7" />
            <rect x="14" y="3" width="7" height="7" />
            <rect x="14" y="14" width="7" height="7" />
            <rect x="3" y="14" width="7" height="7" />
          </svg>
          Проверка QR-диплома
        </span>
      </div>

      <form id="verify-form" onSubmit={onSubmit} noValidate>
        <div className="verify-input-group">
          <input
            ref={inputRef}
            type="text"
            id="verify-code"
            className="input-verify"
            placeholder="Код сертификата (напр. SKILLUP-DEMO)"
            maxLength={32}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            disabled={isVerifying}
            aria-label="Код проверки сертификата"
            autoComplete="off"
            spellCheck="false"
          />
          <button
            type="submit"
            id="verify-btn"
            className="btn-verify"
            disabled={isVerifying}
          >
            {isVerifying ? 'Проверяем…' : 'Проверить'}
          </button>
        </div>

        <div
          ref={resultRef}
          id="verify-result"
          className="verify-status"
          role="status"
          aria-live="polite"
        >
          {errorMessage && (
            <span className="badge-invalid">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              {errorMessage}
            </span>
          )}

          {verificationResult?.valid && (
            <div className="badge-valid">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
              <span>
                <strong>✓ Подлинный диплом:</strong> {verificationResult.student || 'Студент'} — «{verificationResult.course || 'Курс'}»
                {verificationResult.issuedAt ? ` (${new Date(verificationResult.issuedAt).toLocaleDateString('ru-RU')})` : ''}
              </span>
            </div>
          )}
        </div>
      </form>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   COMPONENT: ContactsQuoteCard
   Displays review quote and official contacts from API / offline fallback
───────────────────────────────────────────────────────────────────────────── */
export function ContactsQuoteCard({ initialCode }: { initialCode?: string }) {
  const [review, setReview] = useState<Review | null>(null);
  const [contacts, setContacts] = useState<Contacts | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    let mounted = true;

    fetchFeaturedReview().then((rev) => {
      if (mounted && rev) setReview(rev);
    });

    fetchContacts().then((cnt) => {
      if (mounted && cnt) setContacts(cnt);
    });

    return () => {
      mounted = false;
    };
  }, []);

  return (
    <div className="apply-trust-card">
      <div className="trust-section">
        <div className="trust-badge-row">
          <span className="pill-trust">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="20 6 9 17 4 12" />
            </svg>
            Прозрачность и доверие
          </span>
        </div>

        <h2 className="trust-title">Проверьте диплом и контакты центра</h2>
        <p className="trust-subtitle">
          Каждый выпускник получает сертификат с уникальным QR-кодом и защитой от подделки. Любой работодатель может мгновенно подтвердить квалификацию.
        </p>

        {/* Embedded QR Verification Widget */}
        <QrVerifyForm initialCode={initialCode} />
      </div>

      {/* Featured Quote Box */}
      {review && (
        <div id="quote-box" className="quote-box">
          <div className="quote-stars">
            {'★'.repeat(Math.max(1, Math.min(5, review.rating || 5)))}
            <span className="quote-author">· {review.author}</span>
            {review.course?.title && <span style={{ opacity: 0.8 }}>({review.course.title})</span>}
          </div>
          <p className="quote-text">«{review.text}»</p>
        </div>
      )}

      {/* Contacts Block */}
      <div className="contacts-block">
        <div className="contact-row">
          <span className="contact-key">Email:</span>
          <a
            id="contact-email"
            className="contact-link"
            href={`mailto:${contacts?.email || 'info@skillup.ru'}`}
          >
            {contacts?.email || 'info@skillup.ru'}
          </a>
        </div>

        <div className="contact-row">
          <span className="contact-key">Телефон:</span>
          <a
            id="contact-phone"
            className="contact-link"
            href={`tel:${(contacts?.phone || '+70000000000').replace(/[^+\d]/g, '')}`}
          >
            {contacts?.phone || '+7 (000) 000-00-00'}
          </a>
        </div>

        <div id="contact-hours" className="contact-row" style={{ opacity: 0.85 }}>
          <span className="contact-key">Режим:</span>
          <span>{contacts?.hours || 'Пн–Пт, 10:00–19:00 (МСК)'}</span>
        </div>

        {contacts?.address && contacts.address !== 'Адрес уточняется' && (
          <div id="contact-address" className="contact-row" style={{ opacity: 0.85 }}>
            <span className="contact-key">Адрес:</span>
            <span>{contacts.address}</span>
          </div>
        )}

        <div className="contacts-actions">
          <button
            type="button"
            className="btn-pill-ghost"
            onClick={() => navigate('/courses')}
            aria-label="Перейти к списку курсов"
          >
            Каталог программ →
          </button>
          <button
            type="button"
            className="btn-pill-ghost"
            onClick={() => navigate('/demo')}
            aria-label="Перейти к тест-драйву"
          >
            Тест-драйв с XP →
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   COMPONENT: ApplicationForm
   Name, email, phone, course dropdown, goal text, arithmetic captcha with reload button,
   error shake on missing fields, submission status message.
───────────────────────────────────────────────────────────────────────────── */
export interface ApplicationFormProps {
  initialCourseId?: string;
}

export function ApplicationForm({ initialCourseId = '' }: ApplicationFormProps) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<string>(initialCourseId);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');

  const [captchaData, setCaptchaData] = useState<CaptchaData>({ token: '', question: 'Загрузка…' });
  const [captchaAnswer, setCaptchaAnswer] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ text: string; ok: boolean } | null>(null);

  // Element refs for error shake feedback
  const formRef = useRef<HTMLFormElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const captchaInputRef = useRef<HTMLInputElement>(null);
  const statusMsgRef = useRef<HTMLParagraphElement>(null);

  // Load courses for dropdown
  useEffect(() => {
    let mounted = true;
    fetchCourses().then((list) => {
      if (mounted && list) {
        setCourses(list);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Update selected course if initialCourseId changes (e.g. from ?course= query param)
  useEffect(() => {
    if (initialCourseId && courses.length > 0) {
      const match = courses.find(
        (c) =>
          c.id.toLowerCase() === initialCourseId.toLowerCase() ||
          c.id.replace('demo-', '').toLowerCase() === initialCourseId.toLowerCase() ||
          c.title.toLowerCase().includes(initialCourseId.toLowerCase())
      );
      if (match) {
        setSelectedCourse(match.id);
      } else {
        setSelectedCourse(initialCourseId);
      }
    } else if (initialCourseId) {
      setSelectedCourse(initialCourseId);
    }
  }, [initialCourseId, courses]);

  // Load Captcha challenge
  const loadCaptchaChallenge = useCallback(async () => {
    setCaptchaData((prev) => ({ ...prev, question: 'Загрузка…' }));
    setCaptchaAnswer('');

    try {
      const data = await fetchCaptcha();
      setCaptchaData(data);
    } catch {
      setCaptchaData({ token: 'demo', question: 'Сколько будет 3 + 5? (демо)' });
    }
  }, []);

  useEffect(() => {
    loadCaptchaChallenge();
  }, [loadCaptchaChallenge]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedAnswer = captchaAnswer.trim();

    // 1. Validation: Name
    if (!trimmedName) {
      setStatusMessage({ text: 'Укажите ваше имя.', ok: false });
      shakeElement(nameRef.current);
      nameRef.current?.focus();
      return;
    }

    // 2. Validation: Email
    if (!trimmedEmail || !trimmedEmail.includes('@') || trimmedEmail.length < 5) {
      setStatusMessage({ text: 'Укажите корректный email адрес.', ok: false });
      shakeElement(emailRef.current);
      emailRef.current?.focus();
      return;
    }

    // 3. Validation: Captcha Answer
    if (!trimmedAnswer) {
      setStatusMessage({ text: 'Решите проверочный пример.', ok: false });
      shakeElement(captchaInputRef.current);
      captchaInputRef.current?.focus();
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await submitApplication({
        name: trimmedName,
        email: trimmedEmail,
        phone: phone.trim() || undefined,
        message: message.trim() || undefined,
        courseId: selectedCourse || null,
        captchaToken: captchaData.token,
        captchaAnswer: trimmedAnswer,
      });

      if (res.ok) {
        setStatusMessage({
          text: res.message || 'Заявка принята! Подберём курс и свяжемся с вами в течение рабочего дня.',
          ok: true,
        });

        // Reset form inputs
        setName('');
        setEmail('');
        setPhone('');
        setMessage('');
        setCaptchaAnswer('');

        // Animate success status message
        if (statusMsgRef.current) {
          motionAnimate(
            statusMsgRef.current,
            [
              { opacity: 0, transform: 'translateY(6px)' },
              { opacity: 1, transform: 'translateY(0)' },
            ],
            { spring: 'bouncy' }
          );
        }

        // Load new captcha
        loadCaptchaChallenge();
      } else {
        setStatusMessage({ text: res.error || 'Не удалось отправить заявку.', ok: false });
        shakeElement(formRef.current);
        loadCaptchaChallenge();
      }
    } catch (err) {
      setStatusMessage({ text: 'Ошибка отправки: проверьте подключение к сети.', ok: false });
      shakeElement(formRef.current);
      loadCaptchaChallenge();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form
      ref={formRef}
      id="apply-form"
      className="apply-form-card"
      onSubmit={handleSubmit}
      noValidate
    >
      <div className="form-header">
        <h2 className="form-title">Быстрая заявка на консультацию</h2>
        <p className="form-subtitle">
          Без обязательств и спама · ответим в течение рабочего дня
        </p>
      </div>

      {/* Row 1: Name & Email */}
      <div className="form-row-2">
        <div>
          <input
            ref={nameRef}
            type="text"
            name="name"
            className="app-input"
            placeholder="Ваше имя *"
            required
            maxLength={255}
            autoComplete="name"
            aria-label="Имя"
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={isSubmitting}
          />
        </div>
        <div>
          <input
            ref={emailRef}
            type="email"
            name="email"
            className="app-input"
            placeholder="Email *"
            required
            maxLength={255}
            autoComplete="email"
            aria-label="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={isSubmitting}
          />
        </div>
      </div>

      {/* Row 2: Phone & Course Selection */}
      <div className="form-row-2">
        <div>
          <input
            type="tel"
            name="phone"
            className="app-input"
            placeholder="Телефон (по желанию)"
            maxLength={40}
            autoComplete="tel"
            inputMode="tel"
            aria-label="Телефон"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            disabled={isSubmitting}
          />
        </div>
        <div>
          <select
            name="courseId"
            id="course-select"
            className="app-input"
            aria-label="Курс"
            value={selectedCourse}
            onChange={(e) => setSelectedCourse(e.target.value)}
            disabled={isSubmitting}
          >
            <option value="">Любой курс (поможем выбрать)</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Row 3: Goal Message */}
      <div>
        <textarea
          name="message"
          className="app-input"
          rows={2}
          placeholder="Цель обучения: например, «Хочу освоить Python с нуля» или «UI/UX в Figma»"
          maxLength={1000}
          aria-label="Комментарий к заявке"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          disabled={isSubmitting}
        />
      </div>

      {/* Row 4: Arithmetic Captcha */}
      <div className="captcha-container">
        <span
          id="captcha-q"
          className="captcha-question"
          data-testid="captcha-question"
        >
          {captchaData.question}
        </span>
        <input
          ref={captchaInputRef}
          type="text"
          name="captchaAnswer"
          className="app-input captcha-input"
          placeholder="Ответ"
          inputMode="numeric"
          autoComplete="off"
          required
          aria-label="Ответ на проверочный вопрос"
          value={captchaAnswer}
          onChange={(e) => setCaptchaAnswer(e.target.value)}
          disabled={isSubmitting}
        />
        <button
          type="button"
          id="captcha-refresh"
          className="btn-captcha-refresh"
          onClick={loadCaptchaChallenge}
          aria-label="Обновить проверочный вопрос"
          disabled={isSubmitting}
          title="Сменить пример"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polyline points="23 4 23 10 17 10" />
            <polyline points="1 20 1 14 7 14" />
            <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
          </svg>
        </button>
      </div>

      {/* Row 5: Submit Button */}
      <button
        type="submit"
        id="apply-submit"
        className="btn-submit-app"
        disabled={isSubmitting}
      >
        {isSubmitting ? (
          <>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="spin" aria-hidden="true">
              <path d="M21 12a9 9 0 1 1-6.219-8.56" />
            </svg>
            Отправляем заявку…
          </>
        ) : (
          <>
            Отправить заявку
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="5" y1="12" x2="19" y2="12" />
              <polyline points="12 5 19 12 12 19" />
            </svg>
          </>
        )}
      </button>

      {/* Row 6: Submission status message */}
      <p
        ref={statusMsgRef}
        id="apply-msg"
        className={`form-status-msg ${statusMessage?.ok ? 'is-ok' : statusMessage ? 'is-err' : ''}`}
        role="status"
        aria-live="polite"
      >
        {statusMessage?.text || ''}
      </p>
    </form>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   MAIN PAGE: ApplyPage
   Integrates QR verification, Contacts/Quote, and Application form.
   Supports ?code= and ?course= URL query parameters.
───────────────────────────────────────────────────────────────────────────── */
export default function ApplyPage() {
  const [searchParams] = useSearchParams();

  const codeParam = searchParams.get('code') || '';
  const courseParam = searchParams.get('course') || '';

  return (
    <>
      <style>{APPLY_PAGE_CSS}</style>
      <div className="apply-page-container">
        <div className="apply-split">
          {/* Left Column: QR Verification + Quote + Contacts */}
          <ContactsQuoteCard initialCode={codeParam} />

          {/* Right Column: Application Form with Captcha & Course Dropdown */}
          <ApplicationForm initialCourseId={courseParam} />
        </div>
      </div>
    </>
  );
}
