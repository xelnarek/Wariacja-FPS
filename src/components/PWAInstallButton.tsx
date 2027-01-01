import { useEffect, useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import type { Lang } from '../game/types';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function PWAInstallButton({ lang }: { lang: Lang }) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      window.matchMedia('(display-mode: fullscreen)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  if (isInstalled) return null;

  const handleInstall = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setIsInstalled(true);
        setDeferredPrompt(null);
      }
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleInstall}
        className="pointer-events-auto flex cursor-pointer items-center gap-1.5 border border-[#c9964e]/45 bg-[#0c0910]/88 px-3 py-1.5 text-[11px] font-semibold tracking-[0.14em] text-[#f0d6a8] transition-colors hover:border-[#e3a858] hover:text-white"
      >
        {deferredPrompt ? <Download className="h-3.5 w-3.5 text-[#e3a858]" /> : <Smartphone className="h-3.5 w-3.5 text-[#e3a858]" />}
        <span>{lang === 'pl' ? 'NA TELEFON' : 'INSTALL APP'}</span>
      </button>

      {showGuide && (
        <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/78 p-4">
          <div className="w-[min(440px,94vw)] border border-[#c9964e]/55 bg-[#0e0a12] p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#c9964e]/25 pb-3">
              <div className="flex items-center gap-2">
                <Smartphone className="h-4 w-4 text-[#e3a858]" />
                <h3 className="font-display text-base font-bold tracking-[0.16em] text-[#f5ebd8]">
                  {lang === 'pl' ? 'INSTALACJA NA TELEFONIE' : 'PHONE INSTALLATION'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="flex h-7 w-7 cursor-pointer items-center justify-center border border-[#c9964e]/35 text-[#cbbca7] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 space-y-2.5 text-xs leading-relaxed text-[#d4c8b8]">
              {isIOS ? (
                <p>
                  {lang === 'pl'
                    ? 'Na iPhonie / iPadzie otwórz grę w Safari, dotknij ikony Udostępnij na pasku i wybierz „Dodaj do ekranu głównego”.'
                    : 'On iPhone / iPad, open in Safari, tap Share, and select "Add to Home Screen".'}
                </p>
              ) : (
                <p>
                  {lang === 'pl'
                    ? 'Na Androidzie otwórz link gry w Google Chrome, otwórz menu przeglądarki (⋮) i wybierz „Zainstaluj aplikację” / „Dodaj do ekranu głównego” — gra zainstaluje się pełnoekranowo jak natywna aplikacja z trybem offline.'
                    : 'On Android, open the game in Chrome, open the browser menu (⋮), and tap "Install app" / "Add to Home screen" for a full-screen offline mobile experience.'}
                </p>
              )}
              <p className="border border-[#c9964e]/25 bg-[#15101b] p-2.5 text-[11px] text-[#b9aa99]">
                {lang === 'pl'
                  ? 'Jeśli potrzebujesz pliku instalacyjnego .apk, możesz wyeksportować tę gotową aplikację PWA do Android APK za pomocą narzędzia Bubblewrap lub Capacitor po pobraniu kodu.'
                  : 'If you need a standalone .apk file, you can package this PWA into an Android APK using Bubblewrap or Capacitor after exporting the project.'}
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
