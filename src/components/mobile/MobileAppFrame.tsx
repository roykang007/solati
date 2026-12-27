import type { ReactNode } from 'react';
import { Building2, CreditCard, Wifi, Zap } from 'lucide-react';
import type { MobileTab } from '../../types/solartique';

interface MobileAppFrameProps {
  activeTab: MobileTab;
  onTabChange: (tab: MobileTab) => void;
  circuitBreakerActive: boolean;
  children: ReactNode;
}

export function MobileAppFrame({
  activeTab,
  onTabChange,
  circuitBreakerActive,
  children,
}: MobileAppFrameProps) {
  const tabs: { id: MobileTab; label: string; icon: typeof CreditCard }[] = [
    { id: 'home', label: '홈/카드', icon: CreditCard },
    { id: 'market', label: 'RWA 마켓', icon: Building2 },
    { id: 'pay', label: '결제 시뮬레이터', icon: Zap },
  ];

  return (
    <div className="flex flex-col items-center w-full">
      <div className="w-full max-w-[396px] bg-[#12151C] rounded-[46px] p-[10px] shadow-[0_32px_72px_-26px_rgba(15,23,42,0.28)]">
        <div className="relative bg-white rounded-[37px] overflow-hidden flex flex-col h-[732px]">
          {/* iOS-style Minimal Status Bar */}
          <div className="shrink-0 h-11 px-7 flex items-center justify-between text-[12px] font-semibold text-slate-900 bg-white select-none">
            <span className="tabular-nums font-mono tracking-tight">09:41</span>
            <div className="w-[88px] h-[24px] bg-[#12151C] rounded-full" aria-hidden="true" />
            <div className="flex items-center gap-1.5 text-slate-800">
              <Wifi className="w-3.5 h-3.5" />
              <div className="w-5 h-2.5 rounded-[3px] border border-slate-800 p-[1.5px] flex items-center">
                <div className="w-full h-full bg-slate-900 rounded-[1px]" />
              </div>
            </div>
          </div>

          {/* Optional Circuit Breaker Banner inside Mobile */}
          {circuitBreakerActive && (
            <div className="shrink-0 mx-4 mb-2 px-3 py-2 rounded-xl bg-red-50 text-red-700 text-[11px] font-medium flex items-center justify-between gap-2">
              <span>서킷 브레이커 발동: 담보 유동화·발행 일시 정지</span>
            </div>
          )}

          {/* Scrollable Content Viewport */}
          <div className="flex-1 overflow-y-auto phone-scroll px-5 pb-6 pt-1">{children}</div>

          {/* Fixed 3-Tab Bottom Navigation Bar */}
          <nav
            aria-label="모바일 앱 하단 탭"
            className="shrink-0 bg-white/95 backdrop-blur-md border-t border-slate-100 px-3 pt-2 pb-4"
          >
            <div className="grid grid-cols-3 gap-1">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => onTabChange(tab.id)}
                    className={`min-h-[48px] flex flex-col items-center justify-center gap-1 rounded-2xl transition-colors duration-150 cursor-pointer ${
                      isActive ? 'text-indigo-600 bg-indigo-50/70' : 'text-slate-400 hover:text-slate-700'
                    }`}
                  >
                    <Icon className="w-[19px] h-[19px]" strokeWidth={isActive ? 2.2 : 1.8} />
                    <span className="text-[11px] font-semibold tracking-tight whitespace-nowrap">
                      {tab.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </nav>
        </div>
      </div>
    </div>
  );
}
