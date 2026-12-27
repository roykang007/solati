import { useState } from 'react';
import {
  Activity,
  ArrowRight,
  Bell,
  BookOpen,
  Compass,
  FileBarChart2,
  Home,
  Languages,
  Monitor,
  RotateCcw,
  Smartphone,
  Users,
} from 'lucide-react';
import { UI_TEXT, type AppLang } from '../i18n/translations';
import type { AppMode } from '../types/solartique';
import { SolartiqueLogo } from './SolartiqueLogo';

interface HeaderProps {
  lang: AppLang;
  onToggleLang: () => void;
  mode: AppMode;
  onModeChange: (mode: AppMode) => void;
  onJumpTo3dNoc: () => void;
  tourActive: boolean;
  tourStep: number;
  tourTotalSteps: number;
  onStartTour: () => void;
  unreadNotifications: number;
  onOpenNotifications: () => void;
  onOpenWhitepaper: () => void;
  onOpenIrReport: () => void;
  onResetDemo: () => void;
}

export function Header({
  lang,
  onToggleLang,
  mode,
  onModeChange,
  onJumpTo3dNoc,
  tourActive,
  tourStep,
  tourTotalSteps,
  onStartTour,
  unreadNotifications,
  onOpenNotifications,
  onOpenWhitepaper,
  onOpenIrReport,
  onResetDemo,
}: HeaderProps) {
  const [confirmingReset, setConfirmingReset] = useState(false);
  const t = UI_TEXT[lang];
  const isKo = lang === 'ko';

  const handleResetClick = () => {
    if (!confirmingReset) {
      setConfirmingReset(true);
      window.setTimeout(() => setConfirmingReset(false), 3200);
      return;
    }
    setConfirmingReset(false);
    onResetDemo();
  };

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // =========================================================================
  // 1. 공식 서비스 홈페이지 모드: Celestia × Wormhole 3-Zone Top Bar Contract
  //    [Brand Emblem + Wordmark] — [5 single-line nav links] — [1 Primary CTA]
  // =========================================================================
  if (mode === 'home') {
    return (
      <header className="sticky top-0 z-40 bg-[#060714]/92 backdrop-blur-md border-b border-white/10 print:hidden">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand wordmark + orbital emblem */}
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 rounded-lg py-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <SolartiqueLogo theme="dark" size="md" />
          </button>

          {/* Zone 2: 5 concise single-line text navigation links */}
          <nav
            aria-label={isKo ? '홈페이지 내비게이션' : 'Homepage Navigation'}
            className="hidden md:flex items-center gap-7 text-[14px] font-medium text-slate-300"
          >
            <button
              type="button"
              onClick={() => scrollToSection('platform')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isKo ? '플랫폼' : 'Platform'}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('architecture')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isKo ? '아키텍처' : 'Architecture'}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('solti')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isKo ? '솔티' : 'SOLTI'}
            </button>
            <button
              type="button"
              onClick={onJumpTo3dNoc}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isKo ? '3D 관제실' : '3D NOC'}
            </button>
            <button
              type="button"
              onClick={onOpenWhitepaper}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isKo ? '백서' : 'Whitepaper'}
            </button>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => onModeChange('b2c')}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-white text-slate-950 hover:bg-indigo-50 text-[13px] font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>{isKo ? '라이브 플랫폼' : 'Launch App'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>
    );
  }

  // =========================================================================
  // 2. 라이브 플랫폼 워크스페이스 모드 (B2C / B2B·관제 / 모니터링 / 고객 DB)
  // =========================================================================
  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-100 print:hidden">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* 좌측: Global Solartique 오비탈 심볼 로고 (클릭 시 공식 홈페이지로 이동) */}
        <button
          type="button"
          onClick={() => onModeChange('home')}
          title={isKo ? '공식 서비스 홈으로 이동' : 'Back to Official Homepage'}
          className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-lg py-1 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <SolartiqueLogo theme="light" size="sm" />
        </button>

        {/* 중앙: 홈 + 4단 라이브 워크스페이스 스위치 */}
        <nav
          aria-label="플랫폼 모드 전환"
          className="flex items-center p-1 bg-[#F4F5F7] rounded-xl shrink-0 overflow-x-auto max-w-full"
        >
          <button
            type="button"
            onClick={() => onModeChange('home')}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-[9px] text-xs sm:text-[12.5px] font-semibold transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer text-slate-500 hover:text-slate-800"
          >
            <Home className="w-3.5 h-3.5 shrink-0" />
            <span>{t.tabs.home}</span>
          </button>
          <button
            type="button"
            onClick={() => onModeChange('b2c')}
            className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-[9px] text-xs sm:text-[12.5px] font-semibold transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'b2c'
                ? 'bg-white text-slate-950 shadow-[0_1px_3px_rgba(15,23,42,0.08)]'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5 shrink-0" />
            <span>{t.tabs.b2c}</span>
          </button>
          <button
            type="button"
            onClick={() => onModeChange('admin')}
            className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-[9px] text-xs sm:text-[12.5px] font-semibold transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'admin'
                ? 'bg-white text-slate-950 shadow-[0_1px_3px_rgba(15,23,42,0.08)]'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Monitor className="w-3.5 h-3.5 shrink-0" />
            <span>{t.tabs.admin}</span>
          </button>
          <button
            type="button"
            onClick={() => onModeChange('monitor')}
            className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-[9px] text-xs sm:text-[12.5px] font-semibold transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'monitor'
                ? 'bg-white text-slate-950 shadow-[0_1px_3px_rgba(15,23,42,0.08)]'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Activity className="w-3.5 h-3.5 shrink-0" />
            <span>{t.tabs.monitor}</span>
          </button>
          <button
            type="button"
            onClick={() => onModeChange('customers')}
            className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-[9px] text-xs sm:text-[12.5px] font-semibold transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'customers'
                ? 'bg-white text-slate-950 shadow-[0_1px_3px_rgba(15,23,42,0.08)]'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Users className="w-3.5 h-3.5 shrink-0" />
            <span>{t.tabs.customers}</span>
          </button>
        </nav>

        {/* 우측: KO/EN 전환 · 백서 · IR 리포트 · 알림 · 데모 초기화 · 투자자 투어 */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleLang}
            title="한국어 / English 전환"
            className="h-9 px-2.5 rounded-xl bg-[#F4F5F7] hover:bg-slate-200/75 text-[11.5px] font-mono font-bold text-slate-700 flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Languages className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
            <span>{lang === 'ko' ? 'KO' : 'EN'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenWhitepaper}
            className="h-9 px-2.5 sm:px-3 rounded-xl bg-indigo-50 hover:bg-indigo-100/90 text-[12px] font-semibold text-indigo-700 flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
            <span>{t.header.whitepaper}</span>
          </button>

          <button
            type="button"
            onClick={onOpenIrReport}
            className="hidden lg:flex h-9 px-3 rounded-xl bg-[#F4F5F7] hover:bg-slate-200/75 text-[12px] font-semibold text-slate-800 items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileBarChart2 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
            <span>{t.header.irReport}</span>
          </button>

          <button
            type="button"
            onClick={onOpenNotifications}
            aria-label={t.header.notifications}
            className="relative h-9 w-9 rounded-xl bg-[#F4F5F7] hover:bg-slate-200/75 text-slate-700 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
          >
            <Bell className="w-4 h-4" />
            {unreadNotifications > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-indigo-600 text-white text-[10px] font-mono font-bold flex items-center justify-center tabular-nums">
                {unreadNotifications > 9 ? '9+' : unreadNotifications}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={handleResetClick}
            title={t.header.resetDemo}
            className={`hidden xl:flex h-9 px-2.5 rounded-xl text-[11.5px] font-semibold items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              confirmingReset
                ? 'bg-red-600 text-white'
                : 'bg-[#F4F5F7] hover:bg-slate-200/75 text-slate-600'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
            <span>{confirmingReset ? t.header.resetConfirm : t.header.resetDemo}</span>
          </button>

          <button
            type="button"
            onClick={onStartTour}
            className={`h-9 px-3.5 rounded-xl text-[12px] font-semibold flex items-center gap-1.5 transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
              tourActive
                ? 'bg-slate-950 text-white hover:bg-slate-800'
                : 'iridescent-gradient text-white shadow-[0_6px_18px_-6px_rgba(99,102,241,0.55)] hover:opacity-95 active:scale-[0.98]'
            }`}
          >
            <Compass className="w-3.5 h-3.5 shrink-0" />
            <span>
              {tourActive ? t.header.tourRunning(tourStep + 1, tourTotalSteps) : t.header.tourStart}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
