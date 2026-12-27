import { AlertTriangle, Radar, ShieldAlert, Zap } from 'lucide-react';
import { FX_RATES } from '../../data/initialState';
import { UI_TEXT, type AppLang } from '../../i18n/translations';
import type {
  AiFdsScenario,
  GlobalCustomer,
  PaymentCurrency,
  RwaProperty,
  ZkComplianceReceipt,
} from '../../types/solartique';
import { SoltiLoader } from '../SoltiLoader';

interface PaymentSimulatorTabProps {
  lang: AppLang;
  activeCustomer: GlobalCustomer;
  currency: PaymentCurrency;
  amount: number;
  scenario: AiFdsScenario;
  stusdBalance: number;
  properties: RwaProperty[];
  isRunning: boolean;
  lastReceipt: ZkComplianceReceipt | null;
  circuitBreakerActive: boolean;
  onCurrencyChange: (currency: PaymentCurrency) => void;
  onAmountChange: (amount: number) => void;
  onScenarioChange: (scenario: AiFdsScenario) => void;
  onExecutePayment: () => void;
  onGoToAdmin: () => void;
  onGoToCustomerDb: () => void;
  onJumpToNocTrace: () => void;
}

const CURRENCY_CONFIG: Record<
  PaymentCurrency,
  {
    symbol: string;
    merchant: string;
    smallPreset: number;
    largePreset: number;
    smallLabel: string;
    largeLabel: string;
  }
> = {
  USD: {
    symbol: '$',
    merchant: 'Apple Fifth Avenue, New York',
    smallPreset: 120,
    largePreset: 5000,
    smallLabel: '소액 $120',
    largeLabel: '고액 $5,000',
  },
  JPY: {
    symbol: '¥',
    merchant: 'GINZA SIX Flagship, Tokyo',
    smallPreset: 18500,
    largePreset: 765000,
    smallLabel: '소액 ¥18,500',
    largeLabel: '고액 ¥765,000',
  },
  KRW: {
    symbol: '₩',
    merchant: '롯데면세점 명동본점, Seoul',
    smallPreset: 165000,
    largePreset: 6850000,
    smallLabel: '소액 ₩16.5만',
    largeLabel: '고액 ₩685만',
  },
};

export function toUsdEquivalent(currency: PaymentCurrency, amount: number): number {
  if (currency === 'USD') return amount;
  if (currency === 'JPY') return amount / FX_RATES.USD_TO_JPY;
  return amount / FX_RATES.USD_TO_KRW;
}

export function PaymentSimulatorTab({
  lang,
  activeCustomer,
  currency,
  amount,
  scenario,
  stusdBalance,
  properties,
  isRunning,
  lastReceipt,
  circuitBreakerActive,
  onCurrencyChange,
  onAmountChange,
  onScenarioChange,
  onExecutePayment,
  onGoToAdmin,
  onGoToCustomerDb,
  onJumpToNocTrace,
}: PaymentSimulatorTabProps) {
  const tp = UI_TEXT[lang].b2cPersona;
  const cfg = CURRENCY_CONFIG[currency];
  const usdEq = toUsdEquivalent(currency, amount);
  const shortfallUsd = Math.max(0, usdEq - stusdBalance);
  const shortfallKrw = Math.round(shortfallUsd * FX_RATES.USD_TO_KRW);
  const linkedProperties = properties.filter((p) => p.zeroTouchEnabled && p.myHoldingKrw > 0);
  const linkedCapacityKrw = linkedProperties.reduce((acc, p) => acc + p.myHoldingKrw, 0);
  const insufficientCollateral = shortfallKrw > linkedCapacityKrw;

  const isCustomerBlocked =
    activeCustomer.kycStatus === 'frozen' ||
    activeCustomer.visaCardPaused ||
    activeCustomer.kycStatus !== 'verified';

  const scenarios: {
    id: AiFdsScenario;
    title: string;
    desc: string;
  }[] = [
    {
      id: 'normal',
      title: lang === 'ko' ? '정상 (0.15초 AI 판별)' : 'Normal (0.15s AI Scoring)',
      desc:
        lang === 'ko'
          ? 'AI-FDS 실시간 정상 승인 · 1초 미만 완료'
          : 'Real-time AI approval under 1,000ms SLA',
    },
    {
      id: 'delay_small',
      title: lang === 'ko' ? 'AI 지연 (>300ms) + 소액' : 'AI Delay (>300ms) + Small',
      desc:
        lang === 'ko'
          ? '기본 룰 무중단 우회 승인(Fallback) & 사후 감사 적재'
          : 'Rule-based Fallback approval + Async Audit queue',
    },
    {
      id: 'delay_large',
      title: lang === 'ko' ? 'AI 지연 (>300ms) + 고액' : 'AI Delay (>300ms) + Large',
      desc:
        lang === 'ko'
          ? '안전 최우선 백엔드 자동 차단 (Fail-Closed)'
          : 'Safety-first backend Fail-Closed auto block',
    },
  ];

  const handleCurrencySelect = (nextCurrency: PaymentCurrency) => {
    const wasLarge = usdEq >= 1000;
    onCurrencyChange(nextCurrency);
    onAmountChange(
      wasLarge ? CURRENCY_CONFIG[nextCurrency].largePreset : CURRENCY_CONFIG[nextCurrency].smallPreset,
    );
  };

  const handleScenarioSelect = (next: AiFdsScenario) => {
    onScenarioChange(next);
    if (next === 'delay_small' && usdEq >= 1000) {
      onAmountChange(cfg.smallPreset);
    } else if (next === 'delay_large' && usdEq < 1000) {
      onAmountChange(cfg.largePreset);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <p className="text-[11.5px] text-slate-500 font-medium">{cfg.merchant}</p>
        <h2 className="text-[20px] font-bold tracking-[-0.02em] text-slate-950 mt-0.5">
          {lang === 'ko' ? 'Visa 1초 동적 결제' : 'Visa 1-Sec Dynamic Checkout'}
        </h2>
      </div>

      {/* 통화 선택 & 금액 프리셋 */}
      <div className="bg-[#F4F5F7] rounded-[22px] p-4 space-y-3.5">
        <div className="grid grid-cols-3 gap-1 p-1 bg-white rounded-xl">
          {(['USD', 'JPY', 'KRW'] as PaymentCurrency[]).map((cur) => (
            <button
              key={cur}
              type="button"
              onClick={() => handleCurrencySelect(cur)}
              className={`min-h-[36px] rounded-lg text-[12px] font-bold transition-colors cursor-pointer ${
                currency === cur
                  ? 'iridescent-gradient text-white'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              {cur}
            </button>
          ))}
        </div>

        <div className="flex items-baseline justify-between bg-white rounded-2xl px-4 py-3">
          <span className="text-[18px] font-bold text-slate-400 font-mono">{cfg.symbol}</span>
          <input
            type="number"
            min={1}
            value={amount}
            onChange={(e) => onAmountChange(Math.max(1, Number(e.target.value) || 0))}
            aria-label="결제 금액 입력"
            className="w-full text-right text-[22px] font-bold text-slate-950 font-mono tabular-nums focus:outline-none bg-transparent"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onAmountChange(cfg.smallPreset)}
            className={`min-h-[38px] rounded-xl text-[12px] font-semibold transition-colors cursor-pointer ${
              amount === cfg.smallPreset
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            {cfg.smallLabel}
          </button>
          <button
            type="button"
            onClick={() => onAmountChange(cfg.largePreset)}
            className={`min-h-[38px] rounded-xl text-[12px] font-semibold transition-colors cursor-pointer ${
              amount === cfg.largePreset
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            {cfg.largeLabel}
          </button>
        </div>

        <div className="pt-2 border-t border-slate-200/80 space-y-1 text-[11.5px]">
          <div className="flex justify-between text-slate-600">
            <span>{lang === 'ko' ? 'STUSD 우선 차감' : 'STUSD Primary Debit'}</span>
            <span className="font-mono tabular-nums font-semibold text-slate-900">
              ${Math.min(stusdBalance, usdEq).toFixed(2)}
            </span>
          </div>
          <div className="flex justify-between text-slate-600">
            <span>{lang === 'ko' ? 'SRET 동적 부분 유동화 예정' : 'Est. SRET Partial Liquidation'}</span>
            <span className="font-mono tabular-nums font-semibold text-indigo-600">
              ₩{shortfallKrw.toLocaleString('ko-KR')}
            </span>
          </div>
        </div>
      </div>

      {/* AI-FDS 상태 시뮬레이션 토글 3종 */}
      <div className="space-y-2">
        <p className="text-[12px] font-bold text-slate-800 px-0.5">
          {lang === 'ko' ? 'AI-FDS 상태 시뮬레이션' : 'AI-FDS Condition Simulator'}
        </p>
        <div className="space-y-1.5">
          {scenarios.map((item) => {
            const active = scenario === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleScenarioSelect(item.id)}
                className={`w-full text-left px-3.5 py-2.5 rounded-2xl transition-all cursor-pointer ${
                  active
                    ? 'bg-indigo-50 ring-1 ring-indigo-500/40'
                    : 'bg-[#F4F5F7] hover:bg-slate-200/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-[12.5px] font-bold ${
                      active ? 'text-indigo-700' : 'text-slate-900'
                    }`}
                  >
                    {item.title}
                  </span>
                  <span
                    className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                      active ? 'border-indigo-600 bg-indigo-600' : 'border-slate-300 bg-white'
                    }`}
                  >
                    {active && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">{item.desc}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* 고객 DB 계정 동결·카드 정지 실시간 차단 배너 */}
      {isCustomerBlocked && (
        <div className="p-3 rounded-2xl bg-red-50 text-red-700 text-[11.5px] space-y-1.5">
          <div className="flex items-start gap-2 font-semibold">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              {activeCustomer.kycStatus === 'frozen'
                ? tp.frozenNotice
                : activeCustomer.visaCardPaused
                  ? tp.cardPausedNotice
                  : tp.kycPendingNotice}
            </span>
          </div>
          <button
            type="button"
            onClick={onGoToCustomerDb}
            className="text-[11px] font-bold underline cursor-pointer"
          >
            {tp.goToCustomerDb}
          </button>
        </div>
      )}

      {/* 어드민 서킷 브레이커 경고 */}
      {!isCustomerBlocked && circuitBreakerActive && (
        <div className="p-3 rounded-2xl bg-red-50 text-red-700 text-[11.5px] space-y-2">
          <div className="flex items-start gap-2 font-semibold">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              {lang === 'ko'
                ? '어드민 1원 오차 서킷 브레이커 작동 중으로 신규 유동화 결제가 차단됩니다.'
                : 'Admin 1-KRW Circuit Breaker active — collateral liquidation halted.'}
            </span>
          </div>
          <button
            type="button"
            onClick={onGoToAdmin}
            className="text-[11px] font-bold underline cursor-pointer"
          >
            {lang === 'ko' ? '어드민 대시보드에서 복구하기 →' : 'Recover in Admin Dashboard →'}
          </button>
        </div>
      )}

      {!isCustomerBlocked && !circuitBreakerActive && insufficientCollateral && scenario !== 'delay_large' && (
        <div className="p-3 rounded-2xl bg-amber-50 text-amber-800 text-[11.5px] flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            {lang === 'ko'
              ? '연결된 Zero-Touch SRET 담보가 부족합니다. RWA 마켓에서 추가 매물을 연결해 주세요.'
              : 'Insufficient linked Zero-Touch SRET collateral.'}
          </span>
        </div>
      )}

      {/* Visa 1초 결제 실행 버튼 */}
      <button
        type="button"
        disabled={
          isRunning ||
          isCustomerBlocked ||
          circuitBreakerActive ||
          (insufficientCollateral && scenario !== 'delay_large')
        }
        onClick={onExecutePayment}
        className="w-full min-h-[48px] px-4 rounded-2xl iridescent-gradient text-white text-[14px] font-bold flex items-center justify-center gap-2 shadow-[0_10px_26px_-8px_rgba(99,102,241,0.58)] hover:opacity-95 active:scale-[0.98] disabled:opacity-45 disabled:cursor-not-allowed transition-all cursor-pointer"
      >
        <Zap className="w-4 h-4" />
        <span>
          {isRunning
            ? lang === 'ko'
              ? '특허 파이프라인 실행 중...'
              : 'Executing 5-Step Pipeline...'
            : lang === 'ko'
              ? 'Visa 1초 결제 실행'
              : 'Execute 1-Sec Visa Payment'}
        </span>
      </button>

      {isRunning && (
        <div className="space-y-2">
          <SoltiLoader
            compact
            lang={lang}
            mode={scenario === 'delay_large' ? 'security' : 'pay'}
            className="ring-1 ring-indigo-100"
          />
          <button
            type="button"
            onClick={onJumpToNocTrace}
            className="w-full min-h-[38px] px-3 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 text-[12px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Radar className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <span>
              {lang === 'ko'
                ? '관제(NOC) 탭에서 실시간 패킷 보기 →'
                : 'Watch Live Packet in NOC Tab →'}
            </span>
          </button>
        </div>
      )}

      {lastReceipt && !isRunning && (
        lastReceipt.executionPath === 'fail_closed' ? (
          <div className="rounded-2xl p-3.5 text-[11.5px] space-y-1.5 bg-red-50 text-red-800">
            <div className="flex items-center justify-between font-bold">
              <span className="inline-flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-red-600" />
                Fail-Closed 자동 차단 완료
              </span>
              <span className="font-mono tabular-nums">{lastReceipt.totalDurationMs}ms</span>
            </div>
            <p className="text-[11px] opacity-85">
              AI 지연(&gt;300ms) 고액 거래 보호 정책으로 자산 유동화 없이 안전 차단되었습니다.
            </p>
          </div>
        ) : (
          <div className="rounded-2xl bg-emerald-50/90 p-2 space-y-2">
            <SoltiLoader
              compact
              lang={lang}
              mode="success"
              label={
                lastReceipt.executionPath === 'fallback'
                  ? `Fallback 승인! SRET 수익권 ${lastReceipt.preservedDividendRatioPct.toFixed(1)}% 유지`
                  : `결제 완료! SRET 수익권 ${lastReceipt.preservedDividendRatioPct.toFixed(1)}% 유지됩니다`
              }
              sublabel={`${lastReceipt.totalDurationMs}ms 완료 · 익명 토큰 ${lastReceipt.anonymousToken}`}
              className="bg-white/90 shadow-none"
            />
            <button
              type="button"
              onClick={onJumpToNocTrace}
              className="w-full min-h-[38px] px-3 rounded-xl bg-white hover:bg-amber-50 text-indigo-700 text-[12px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Radar className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span>
                {lang === 'ko'
                  ? '관제(NOC) 탭에서 실시간 패킷 보기'
                  : 'Trace This Payment in NOC Tab'}
              </span>
            </button>
          </div>
        )
      )}
    </div>
  );
}
