import {useEffect, useState} from 'react';
import {WifiOff} from 'lucide-react';
import type {Language} from '../types';

interface OfflineIndicatorProps {
  lang: Language;
}

export function OfflineIndicator({lang}: OfflineIndicatorProps) {
  const [isOffline, setIsOffline] = useState(!navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (!isOffline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 start-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full border border-amber-500/40 bg-[#0F1A36] px-4 py-2 text-xs font-medium text-[#F2CA7D] shadow-lg"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      <span>
        {lang === 'ar'
          ? 'أنت غير متصل بالإنترنت — الألعاب الفردية وتقدمك المحفوظ يعملان محلياً، بينما المباريات الأونلاين تحتاج لاتصال.'
          : 'You are offline — solo games and saved progress work locally, while online matches require a connection.'}
      </span>
    </div>
  );
}
