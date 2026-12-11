import React, { useState } from 'react';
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
        className="rb-pixel-btn bg-[#39B44A] text-white inline-flex items-center gap-1.5 px-3 py-1.5 text-[8px]"
      >
        {compact ? 'APP' : 'INSTALL APP'}
      </button>

      {showIOSGuide && (
        <div className="fixed inset-0 z-[80] bg-black/80 flex items-center justify-center p-4">
          <div className="bg-[#2C68FF] border-2 border-white shadow-[-4px_4px_0_#000] max-w-sm w-full p-5 space-y-4">
            <div className="flex items-center justify-between border-b-2 border-white pb-2">
              <span className="text-[10px] text-[#D2D20A]">INSTALL ON IOS</span>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="rb-pixel-btn bg-[#C82323] text-white px-2 py-0.5 text-[8px]"
              >
                X
              </button>
            </div>
            <ol className="text-[8px] text-white/95 space-y-2.5 leading-relaxed">
              <li>1. TAP THE SHARE BUTTON IN SAFARI AT THE BOTTOM OR TOP BAR.</li>
              <li>2. SCROLL AND TAP &quot;ADD TO HOME SCREEN&quot;.</li>
              <li>3. TAP &quot;ADD&quot; TO LAUNCH RETRO BOWL CAREER FULLSCREEN OFFLINE.</li>
            </ol>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="rb-pixel-btn bg-[#D2D20A] text-black w-full py-2 text-[9px]"
              style={{ textShadow: 'none' }}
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
    <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-[75] px-4 py-2 bg-[#C82323] border-2 border-white shadow-[-3px_3px_0_#000] text-[8px] text-white">
      OFFLINE MODE · CAREER SAVES CACHED LOCALLY
    </div>
  );
};
