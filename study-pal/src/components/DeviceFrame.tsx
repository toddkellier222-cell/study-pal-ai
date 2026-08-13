import React from 'react';
import { DeviceView } from '../types';
import { Smartphone, Monitor, ShieldCheck, Wifi, WifiOff } from 'lucide-react';

interface Props {
  device: DeviceView;
  onDeviceChange: (device: DeviceView) => void;
  isOffline: boolean;
  children: React.ReactNode;
}

export const DeviceFrame: React.FC<Props> = ({
  device,
  onDeviceChange,
  isOffline,
  children,
}) => {
  if (device === 'desktop') {
    return <div className="w-full min-h-screen bg-[#0F110F] text-[#E8EAE8]">{children}</div>;
  }

  return (
    <div className="min-h-screen bg-[#0F110F] py-6 px-4 flex flex-col items-center justify-start overflow-x-hidden">
      {/* Device frame header control */}
      <div className="mb-4 flex items-center gap-3 bg-[#161916] border border-[#2D322D] rounded-full px-4 py-2 shadow-lg backdrop-blur-md">
        <span className="text-xs text-[#A8AAA8] font-medium">Device Preview:</span>
        <button
          onClick={() => onDeviceChange('desktop')}
          className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium text-[#A8AAA8] hover:text-[#E8EAE8] hover:bg-[#232823] transition-colors"
        >
          <Monitor className="w-3.5 h-3.5" />
          Desktop
        </button>
        <button
          onClick={() => onDeviceChange('iphone')}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
            device === 'iphone' ? 'bg-[#8BA888] text-[#0F110F] shadow-sm' : 'text-[#A8AAA8] hover:bg-[#232823]'
          }`}
        >
          <Smartphone className="w-3.5 h-3.5" />
          iPhone 16 Pro
        </button>
        <button
          onClick={() => onDeviceChange('android')}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
            device === 'android' ? 'bg-[#C0A080] text-[#0F110F] shadow-sm' : 'text-[#A8AAA8] hover:bg-[#232823]'
          }`}
        >
          <Smartphone className="w-3.5 h-3.5" />
          Android Pixel
        </button>
      </div>

      {/* Phone Mockup Wrapper */}
      <div
        className={`relative w-[390px] h-[830px] rounded-[50px] bg-[#161916] border-[10px] ${
          device === 'iphone' ? 'border-[#2D322D] shadow-[0_0_50px_rgba(139,168,136,0.15)]' : 'border-[#38332D] shadow-[0_0_50px_rgba(192,160,128,0.15)]'
        } overflow-hidden flex flex-col`}
      >
        {/* Dynamic Notch / Island */}
        <div className="relative w-full h-8 bg-[#161916] flex items-center justify-between px-7 shrink-0 z-50 text-[11px] font-semibold text-[#A8AAA8]">
          <span>9:41</span>
          <div className="absolute left-1/2 -translate-x-1/2 top-2 w-28 h-4 bg-[#0F110F] rounded-full flex items-center justify-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-[#161916] border border-[#2D322D]" />
            <div className="w-1.5 h-1.5 rounded-full bg-[#8BA888]" />
          </div>
          <div className="flex items-center gap-1.5 text-[#A8AAA8]">
            {isOffline ? <WifiOff className="w-3 h-3 text-[#C0A080]" /> : <Wifi className="w-3 h-3 text-[#8BA888]" />}
            <span className="text-[9px] uppercase font-bold text-[#A8AAA8]">5G</span>
          </div>
        </div>

        {/* Scrollable Device Content Screen */}
        <div className="flex-1 overflow-y-auto bg-[#0F110F] text-[#E8EAE8] flex flex-col custom-scrollbar">
          {children}
        </div>

        {/* Bottom Touch Indicator */}
        <div className="w-full h-5 bg-[#161916] flex items-center justify-center shrink-0">
          <div className="w-32 h-1 bg-[#2D322D] rounded-full" />
        </div>
      </div>
    </div>
  );
};
