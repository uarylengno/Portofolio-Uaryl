import { lazy, Suspense, useEffect, useState } from 'react';

// ===== Layout =====
import { Navbar, Footer } from './components/layout';

// ===== Sections: Home =====
import { Hero, About, SelectedWorks, Designs, Skills } from './components/home-sections';

// ===== Context =====
import { LanguageProvider } from './contexts/LanguageContext';

const Experience = lazy(() => import('./components/experience-sections').then((module) => ({ default: module.Experience })));
const Education = lazy(() => import('./components/experience-sections').then((module) => ({ default: module.Education })));
const Certificates = lazy(() => import('./components/portfolio-sections').then((module) => ({ default: module.Certificates })));
const Services = lazy(() => import('./components/portfolio-sections').then((module) => ({ default: module.Services })));
const ContactSection = lazy(() => import('./components/portfolio-sections').then((module) => ({ default: module.ContactSection })));

type PortfolioTheme = 'light' | 'night';
const THEME_STORAGE_KEY = 'portfolio-theme';

function App() {
  const [theme, setTheme] = useState<PortfolioTheme>(() => {
    if (typeof window === 'undefined') return 'light';
    return window.localStorage.getItem(THEME_STORAGE_KEY) === 'night' ? 'night' : 'light';
  });

  useEffect(() => {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  const toggleTheme = () => setTheme((current) => (current === 'light' ? 'night' : 'light'));

  return (
    // Provider bahasa membungkus seluruh aplikasi (ID/EN)
    <LanguageProvider>
      <main
        data-theme={theme}
        className="portfolio-app min-h-screen font-sans antialiased text-dark bg-background selection:bg-accent selection:text-dark"
      >
        {/* Navigasi atas */}
        <Navbar theme={theme} onToggleTheme={toggleTheme} />

        {/* 1. Hero / Beranda */}
        <Hero />

        {/* 2. About Me / Tentang Saya */}
        <About />

        {/* 3. Skills / Keahlian */}
        <Skills />

        {/* 4. Projects / Portfolio */}
        <SelectedWorks />

        {/* 5. Designs / Karya Desain */}
        <Designs />

        {/* 6. Experience / Pengalaman */}
        <Suspense fallback={null}><Experience /></Suspense>

        {/* 7. Education / Pendidikan */}
        <Suspense fallback={null}><Education /></Suspense>

        {/* 8. Certificates / Sertifikat */}
        <Suspense fallback={null}><Certificates /></Suspense>

        {/* 9. Services / Layanan */}
        <Suspense fallback={null}><Services /></Suspense>

        {/* 10. Contact / Kontak */}
        <Suspense fallback={null}><ContactSection /></Suspense>

        {/* 11. Footer */}
        <Footer />

      </main>
    </LanguageProvider>
  );
}

export default App;