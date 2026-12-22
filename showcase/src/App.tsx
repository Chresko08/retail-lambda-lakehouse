import { useEffect, useState } from 'react';
import { ChaosSimulator } from './components/ChaosSimulator';
import { GoldAnalytics } from './components/GoldAnalytics';
import { Hero } from './components/Hero';
import { InterviewModeDrawer } from './components/InterviewModeDrawer';
import { LambdaExplorer } from './components/LambdaExplorer';
import { Navbar } from './components/Navbar';
import { ProofGallerySection } from './components/ProofGallerySection';
import { ProofLightboxModal } from './components/ProofLightboxModal';
import { TechStackFooter } from './components/TechStackFooter';

export default function App() {
  const [isDark, setIsDark] = useState(true);
  const [proofOpen, setProofOpen] = useState(false);
  const [proofIndex, setProofIndex] = useState(0);
  const [interviewOpen, setInterviewOpen] = useState(false);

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
        onOpenInterview={() => setInterviewOpen(true)}
      />

      <main>
        <Hero
          onOpenProof={() => openProofAt(0)}
          onOpenInterview={() => setInterviewOpen(true)}
        />
        <LambdaExplorer />
        <ChaosSimulator />
        <GoldAnalytics />
        <ProofGallerySection onSelectProof={openProofAt} />
      </main>

      <TechStackFooter />

      <ProofLightboxModal
        open={proofOpen}
        initialIndex={proofIndex}
        onClose={() => setProofOpen(false)}
      />

      <InterviewModeDrawer
        open={interviewOpen}
        onClose={() => setInterviewOpen(false)}
      />
    </div>
  );
}
