import { useEffect, useState } from 'react';
import { ChaosSimulator } from './components/ChaosSimulator';
import { DesignDecisionsSection } from './components/DesignDecisionsSection';
import { GoldAnalytics } from './components/GoldAnalytics';
import { Hero } from './components/Hero';
import { LambdaExplorer } from './components/LambdaExplorer';
import { Navbar } from './components/Navbar';
import { ProofGallerySection } from './components/ProofGallerySection';
import { ProofLightboxModal } from './components/ProofLightboxModal';
import { TechStackFooter } from './components/TechStackFooter';

export default function App() {
  const [isDark, setIsDark] = useState(true);
  const [proofOpen, setProofOpen] = useState(false);
  const [proofIndex, setProofIndex] = useState(0);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  const openProofAt = (index = 0) => {
    setProofIndex(index);
    setProofOpen(true);
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <Navbar
        isDark={isDark}
        onToggleTheme={() => setIsDark((d) => !d)}
        onOpenProof={() => openProofAt(0)}
      />

      <main>
        <Hero onOpenProof={() => openProofAt(0)} />
        <LambdaExplorer />
        <ChaosSimulator />
        <GoldAnalytics />
        <DesignDecisionsSection />
        <ProofGallerySection onSelectProof={openProofAt} />
      </main>

      <TechStackFooter />

      <ProofLightboxModal
        open={proofOpen}
        initialIndex={proofIndex}
        onClose={() => setProofOpen(false)}
      />
    </div>
  );
}
