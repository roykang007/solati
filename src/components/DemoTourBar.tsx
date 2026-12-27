import { ChevronLeft, ChevronRight, Play, X } from 'lucide-react';
import type { AppLang } from '../i18n/translations';

export interface TourStepMeta {
  index: number;
  titleKo: string;
  titleEn: string;
  descKo: string;
  descEn: string;
  actionKo: string;
  actionEn: string;
}

export const TOUR_STEPS: TourStepMeta[] = [
  {
    index: 0,
    titleKo: '① SRET 매물 확인 · Zero-Touch 담보 & 배당 시뮬레이터',
    titleEn: '1. SRET Trust Properties, Zero-Touch Collateral & Yield Sim',
    descKo:
      '총 40억 원 신탁 자본금 기반 실물 담보 매물에서 ERC-3643 한도·Zero-Touch 담보 연결 및 월별 임대 배당 시뮬레이션을 확인합니다.',
    descEn:
      'Explore ₩4B trust-backed real estate RWA assets, Zero-Touch collateral toggles, and monthly rental yield simulation.',
    actionKo: '강남 빌딩 +100만 청약 체험',
    actionEn: 'Subscribe +₩1M SRET',
  },
  {
    index: 1,
    titleKo: '② Visa 1초 동적 결제 & ZK 영수증 보관함',
    titleEn: '2. Visa 1-Sec Dynamic Checkout & ZK Receipt Archive',
    descKo:
      'STUSD 부족분만 SRET 담보에서 자동 부분 유동화하여 1초 이내 승인하고, 잔여 배당 권리 보존과 ZK 영수증 자동 보관을 확인합니다.',
    descEn:
      'Auto-liquidate only the STUSD shortfall under 1 second, preserving 99%+ dividend rights with archived ZK-Compliance receipts.',
    actionKo: 'USD $120 1초 결제 실행',
    actionEn: 'Run $120 1-Sec Payment',
  },
  {
    index: 2,
    titleKo: '③ AI 지연(>300ms) + 고액 자동 차단 (Fail-Closed)',
    titleEn: '3. AI Delay (>300ms) + Large Ticket Fail-Closed Block',
    descKo:
      'AI-FDS가 300ms를 초과한 고액($5,000) 결제에서는 안전 최우선 원칙에 따라 2단계에서 즉시 자동 차단되어 자산을 완벽히 보호합니다.',
    descEn:
      'When AI-FDS exceeds 300ms on a high-value ($5,000) transaction, Fail-Closed halts at Step 2 with zero collateral liquidated.',
    actionKo: '고액 $5,000 차단 시뮬레이션',
    actionEn: 'Simulate $5,000 Block',
  },
  {
    index: 3,
    titleKo: '④ 1원 서킷 브레이커 & SOLARTI 자동 소각 확인',
    titleEn: '4. 1-Cent Circuit Breaker & SOLARTI Auto Buyback/Burn',
    descKo:
      '어드민에서 1원($0.01) 오차 주입 시 즉시 발동하는 서킷 브레이커와 모바일 결제 수수료 연동 SOLARTI 소각 풀을 확인합니다.',
    descEn:
      'Verify 3-party reconciliation auto-halt on $0.01 variance and inspect live Visa fee routing into the SOLARTI burn pool.',
    actionKo: 'SOLARTI 소각 트래커 전환',
    actionEn: 'Switch to SOLARTI Burn',
  },
  {
    index: 4,
    titleKo: '⑤ 실시간 통합 모니터링 & 8대 특허 모듈 헬스체크',
    titleEn: '5. Live Telemetry Charts & 8-Module Patent Health Check',
    descKo:
      'Visa 5단계 응답 추이, AI-FDS 300ms 임계선, AMM 슬리피지(<0.1%) 차트와 8대 핵심 인프라 상태 및 실시간 이벤트 로그를 관제합니다.',
    descEn:
      'Monitor real-time SLA latency charts, AI-FDS 300ms thresholds, <0.1% AMM slippage, and unified cross-module audit streams.',
    actionKo: 'IR 요약 리포트 열기',
    actionEn: 'Open Executive IR Brief',
  },
  {
    index: 5,
    titleKo: '⑥ 글로벌 고객 DB(100명) 계정 제어 → B2C 즉시 차단 연동',
    titleEn: '6. Global Customer DB (100 Users) Live B2C Account Sync',
    descKo:
      '16개국 100명 글로벌 고객 중 임의 계정을 B2C 모바일로 전환하거나 계정을 동결하면 모바일 앱 Visa 결제가 실시간으로 즉시 차단됩니다.',
    descEn:
      'Switch any of the 100 global accounts into B2C Mobile or freeze an account to observe instant Visa checkout blocking.',
    actionKo: '싱가포르 VIP로 B2C 전환 체험',
    actionEn: 'Preview Singapore VIP in B2C',
  },
];

interface DemoTourBarProps {
  lang: AppLang;
  currentStep: number;
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
  onTriggerStepAction: (stepIndex: number) => void;
}

export function DemoTourBar({
  lang,
  currentStep,
  onPrev,
  onNext,
  onClose,
  onTriggerStepAction,
}: DemoTourBarProps) {
  const step = TOUR_STEPS[currentStep];

  return (
    <div
      role="region"
      aria-label="투자자 데모 투어 가이드"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-[960px] print:hidden"
    >
      <div className="bg-slate-950 text-white rounded-[22px] px-5 py-4 shadow-[0_24px_56px_-16px_rgba(15,23,42,0.45)] flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* 좌측: 단계 진행률 & 핵심 포인트 설명 */}
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2.5">
            <span className="text-[11px] font-mono font-bold text-indigo-300">
              INVESTOR DEMO · STEP {currentStep + 1} / {TOUR_STEPS.length}
            </span>
            <div className="flex items-center gap-1">
              {TOUR_STEPS.map((s) => (
                <span
                  key={s.index}
                  className={`h-1.5 rounded-full transition-all ${
                    s.index === currentStep
                      ? 'w-5 iridescent-gradient'
                      : s.index < currentStep
                        ? 'w-2 bg-indigo-400'
                        : 'w-2 bg-slate-700'
                  }`}
                />
              ))}
            </div>
          </div>
          <h3 className="text-[14.5px] font-bold text-white leading-snug">
            {lang === 'ko' ? step.titleKo : step.titleEn}
          </h3>
          <p className="text-[12px] text-slate-300 leading-relaxed">
            {lang === 'ko' ? step.descKo : step.descEn}
          </p>
        </div>

        {/* 우측: 빠른 체험 액션 & 이전/다음/종료 */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onTriggerStepAction(currentStep)}
            className="min-h-[40px] px-3.5 py-2 rounded-xl iridescent-gradient text-white text-[12px] font-semibold flex items-center gap-1.5 hover:opacity-95 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>{lang === 'ko' ? step.actionKo : step.actionEn}</span>
          </button>

          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={currentStep === 0}
              onClick={onPrev}
              aria-label="이전 단계"
              className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-35 disabled:cursor-not-allowed flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            {currentStep < TOUR_STEPS.length - 1 ? (
              <button
                type="button"
                onClick={onNext}
                className="min-h-[40px] px-3.5 rounded-xl bg-white text-slate-950 hover:bg-slate-100 text-[12px] font-bold flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>{lang === 'ko' ? '다음' : 'Next'}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="min-h-[40px] px-3.5 rounded-xl bg-white text-slate-950 hover:bg-slate-100 text-[12px] font-bold transition-colors cursor-pointer whitespace-nowrap"
              >
                {lang === 'ko' ? '투어 완료' : 'Finish'}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="투어 닫기"
              className="w-10 h-10 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
