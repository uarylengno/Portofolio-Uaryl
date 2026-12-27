import { useEffect, useState } from 'react';

// ===== Layout =====
import { Navbar, Footer } from './components/layout';

// ===== Sections: Home =====
import { Hero, About, SelectedWorks, Designs, Skills } from './components/home-sections';

// ===== Sections: Experience =====
import { Experience, Education } from './components/experience-sections';

// ===== Sections: Portfolio =====
import { Services, Certificates, ContactSection } from './components/portfolio-sections';

// ===== Context =====
import { LanguageProvider } from './contexts/LanguageContext';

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
        <Experience />

        {/* 7. Education / Pendidikan */}
        <Education />

        {/* 8. Certificates / Sertifikat */}
        <Certificates />

        {/* 9. Services / Layanan */}
        <Services />

        {/* 10. Contact / Kontak */}
        <ContactSection />

        {/* 11. Footer */}
        <Footer />

      </main>
    </LanguageProvider>
  );
}

export default App;