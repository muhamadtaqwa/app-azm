import { useEffect, useState } from 'react';
import { Share, Smartphone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
};

let deferredPrompt: BeforeInstallPromptEvent | null = null;
const subscribers = new Set<() => void>();
let initialized = false;

function notify() {
  subscribers.forEach((fn) => fn());
}

function isStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isIosSafari(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent;
  const ios = /iphone|ipad|ipod/i.test(ua);
  const nonSafari = /CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua);
  return ios && !nonSafari && !isStandaloneMode();
}

function initListeners() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event as BeforeInstallPromptEvent;
    notify();
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    notify();
  });
}

export function InstallButton({
  className,
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  const [standalone, setStandalone] = useState(true);
  const [canPrompt, setCanPrompt] = useState(false);
  const [iosGuide, setIosGuide] = useState(false);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    initListeners();
    const sync = () => {
      const installed = isStandaloneMode();
      setStandalone(installed);
      setCanPrompt(!installed && deferredPrompt !== null);
      setIos(!installed && isIosSafari());
    };
    sync();
    subscribers.add(sync);

    const media = window.matchMedia('(display-mode: standalone)');
    media.addEventListener?.('change', sync);
    return () => {
      subscribers.delete(sync);
      media.removeEventListener?.('change', sync);
    };
  }, []);

  if (standalone || (!canPrompt && !ios)) {
    return null;
  }

  const handleClick = async () => {
    if (deferredPrompt) {
      const promptEvent = deferredPrompt;
      deferredPrompt = null;
      notify();
      await promptEvent.prompt();
      await promptEvent.userChoice.catch(() => null);
      return;
    }
    if (ios) {
      setIosGuide(true);
    }
  };

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size={compact ? 'icon' : 'default'}
        onClick={handleClick}
        aria-label="Install aplikasi"
        title="Install aplikasi"
        className={cn(!compact && 'w-full justify-start text-muted-foreground hover:text-foreground', compact && 'size-9 text-muted-foreground', className)}
      >
        <Smartphone aria-hidden="true" />
        {!compact && <span>Install</span>}
      </Button>

      {iosGuide && (
        <Modal open onOpenChange={(open) => !open && setIosGuide(false)} title="Install Aplikasi">
          <ol className="space-y-3 text-sm leading-relaxed text-foreground">
            <li className="flex items-start gap-2.5">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[#e2eddf] text-xs font-semibold text-primary">
                1
              </span>
              <span>
                Ketuk tombol <strong>Bagikan</strong> <Share className="inline size-4 align-text-bottom text-primary" /> di bagian bawah Safari.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[#e2eddf] text-xs font-semibold text-primary">
                2
              </span>
              <span>
                Pilih <strong>Tambah ke Layar Utama</strong>, lalu ketuk <strong>Tambah</strong>.
              </span>
            </li>
          </ol>
          <Button type="button" className="mt-5 w-full" onClick={() => setIosGuide(false)}>
            Mengerti
          </Button>
        </Modal>
      )}
    </>
  );
}
