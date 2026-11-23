import React, { useMemo } from 'react';
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import StudioBackdrop from './components/StudioBackdrop';
import { AppShell } from './components/AppShell';
import { Tab } from './components/SpringTabs';

import PromoPage from './pages/PromoPage';
import DemoPage from './pages/DemoPage';
import CoursesPage from './pages/CoursesPage';
import CourseDetailPage from './pages/CourseDetailPage';
import ApplyPage from './pages/ApplyPage';

const TABS: Tab[] = [
  { id: 'promo', label: 'Промо' },
  { id: 'demo', label: 'Тест-драйв' },
  { id: 'courses', label: 'Курсы' },
  { id: 'apply', label: 'Заявка · QR' },
];

export function App() {
  const location = useLocation();
  const navigate = useNavigate();

  const activeTab = useMemo(() => {
    const path = location.pathname;
    if (path === '/demo') return 'demo';
    if (path.startsWith('/courses')) return 'courses';
    if (path === '/apply') return 'apply';
    return 'promo';
  }, [location.pathname]);

  const handleTabChange = (tabId: string) => {
    switch (tabId) {
      case 'promo':
        navigate('/');
        break;
      case 'demo':
        navigate('/demo');
        break;
      case 'courses':
        navigate('/courses');
        break;
      case 'apply':
        navigate('/apply');
        break;
      default:
        navigate('/');
    }
  };

  return (
    <>
      <StudioBackdrop />
      <AppShell
        tabs={TABS}
        activeTab={activeTab}
        onTabChange={handleTabChange}
      >
        <Routes>
          <Route path="/" element={<PromoPage />} />
          <Route path="/demo" element={<DemoPage />} />
          <Route path="/courses" element={<CoursesPage />} />
          <Route path="/courses/:id" element={<CourseDetailPage />} />
          <Route path="/apply" element={<ApplyPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppShell>
    </>
  );
}

export default App;
