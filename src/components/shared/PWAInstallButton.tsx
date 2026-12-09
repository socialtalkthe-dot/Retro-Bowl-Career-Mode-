import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../../hooks/usePWAInstall';
import { retroAudio } from '../../audio/retroAudio';

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { canInstall, isNativePromptAvailable, isInstalled, isIOS, installApp } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled || !canInstall) return null;

  const handleClick = async () => {
    retroAudio.play('click');
    if (isNativePromptAvailable) {
      await installApp();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        title="Install Retro Bowl Career as an App"
        className={`rb-pixel-btn bg-[#16A34A] text-white inline-flex items-center gap-1.5 ${
          compact ? 'px-2.5 py-1.5 text-[8px]' : 'px-3 py-1.5 text-[8px]'
        }`}
      >
        <Download className="w-3.5 h-3.5 text-[#E8C14B]" />
        {compact ? 'APP' : 'INSTALL APP'}
      </button>

      {showIOSGuide && (
        <div className="fixed inset-0 z-[80] bg-black/80 flex items-center justify-center p-4">
          <div className="rb-wire-box bg-[#062B66] max-w-sm w-full p-5 space-y-4">
            <div className="flex items-center justify-between border-b-2 border-white pb-2">
              <span className="text-[10px] text-[#E8C14B] flex items-center gap-2">
                <Smartphone className="w-4 h-4" /> INSTALL ON IOS
              </span>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="text-white hover:text-[#E8C14B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <ol className="text-[8px] text-white/90 space-y-2.5 leading-relaxed">
              <li>1. TAP THE SHARE BUTTON IN SAFARI AT THE BOTTOM OR TOP BAR.</li>
              <li>2. SCROLL AND TAP &quot;ADD TO HOME SCREEN&quot;.</li>
              <li>3. TAP &quot;ADD&quot; TO LAUNCH RETRO BOWL CAREER FULLSCREEN OFFLINE.</li>
            </ol>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="rb-pixel-btn bg-[#E8C14B] text-black w-full py-2 text-[9px]"
            >
              GOT IT
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-[75] px-4 py-2 bg-[#7F1D1D] border-2 border-white shadow-[3px_3px_0_#000] flex items-center gap-2 text-[8px] text-white">
      <WifiOff className="w-3.5 h-3.5 text-[#E8C14B]" />
      OFFLINE MODE · CAREER SAVES CACHED LOCALLY
    </div>
  );
};
