import { useState } from 'react';
import {
  ArrowLeft,
  Calculator,
  Calendar,
  CheckCircle2,
  ChevronRight,
  MapPin,
  PlusCircle,
  ShieldCheck,
} from 'lucide-react';
import { ERC3643_ANNUAL_LIMIT_KRW } from '../../data/initialState';
import { UI_TEXT, type AppLang } from '../../i18n/translations';
import type { PropertyCategory, RwaProperty } from '../../types/solartique';

interface RwaMarketTabProps {
  lang: AppLang;
  properties: RwaProperty[];
  selectedPropertyId: string | null;
  onSelectProperty: (id: string | null) => void;
  onToggleZeroTouch: (propertyId: string) => void;
  onSubscribeSret: (propertyId: string, amountKrw: number) => void;
}

function PropertyArchitecturalArt({ category }: { category: PropertyCategory }) {
  if (category === 'building') {
    return (
      <svg viewBox="0 0 320 92" className="w-full h-[80px] rounded-2xl" role="img" aria-label="상업용 빌딩">
        <defs>
          <linearGradient id="bldgBg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#EEF2FF" />
            <stop offset="100%" stopColor="#E0E7FF" />
          </linearGradient>
          <linearGradient id="bldgAccent" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#6366F1" />
            <stop offset="100%" stopColor="#3B82F6" />
          </linearGradient>
        </defs>
        <rect width="320" height="92" fill="url(#bldgBg)" />
        <g opacity="0.22" stroke="#6366F1" strokeWidth="0.75">
          <line x1="0" y1="74" x2="320" y2="74" />
          <line x1="0" y1="54" x2="320" y2="54" />
          <line x1="0" y1="34" x2="320" y2="34" />
        </g>
        <rect x="48" y="34" width="38" height="58" rx="4" fill="#CBD5E1" opacity="0.65" />
        <rect x="102" y="14" width="54" height="78" rx="5" fill="url(#bldgAccent)" />
        <rect x="166" y="28" width="46" height="64" rx="5" fill="#8B5CF6" opacity="0.82" />
        <rect x="224" y="44" width="40" height="48" rx="4" fill="#94A3B8" opacity="0.55" />
        <g fill="#FFFFFF" opacity="0.5">
          <rect x="112" y="24" width="34" height="4" rx="2" />
          <rect x="112" y="34" width="34" height="4" rx="2" />
          <rect x="112" y="44" width="34" height="4" rx="2" />
          <rect x="176" y="38" width="26" height="4" rx="2" />
          <rect x="176" y="48" width="26" height="4" rx="2" />
        </g>
      </svg>
    );
  }

  if (category === 'land') {
    return (
      <svg viewBox="0 0 320 92" className="w-full h-[80px] rounded-2xl" role="img" aria-label="해안 신탁 부지">
        <defs>
          <linearGradient id="landBg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#EFF6FF" />
            <stop offset="100%" stopColor="#DBEAFE" />
          </linearGradient>
        </defs>
        <rect width="320" height="92" fill="url(#landBg)" />
        <path d="M0 64 Q80 38 160 54 T320 46 L320 92 L0 92 Z" fill="#3B82F6" opacity="0.22" />
        <path d="M0 74 Q95 52 190 66 T320 58 L320 92 L0 92 Z" fill="#6366F1" opacity="0.32" />
        <path d="M28 70 L94 42 L176 56 L262 34 L296 46" fill="none" stroke="#4F46E5" strokeWidth="2" strokeDasharray="4 4" />
        <circle cx="94" cy="42" r="4.5" fill="#4F46E5" />
        <circle cx="176" cy="56" r="4.5" fill="#3B82F6" />
        <circle cx="262" cy="34" r="4.5" fill="#8B5CF6" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 320 92" className="w-full h-[80px] rounded-2xl" role="img" aria-label="프리미엄 골프장">
      <defs>
        <linearGradient id="golfBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F5F3FF" />
          <stop offset="100%" stopColor="#E0E7FF" />
        </linearGradient>
      </defs>
      <rect width="320" height="92" fill="url(#golfBg)" />
      <path d="M0 70 C75 45, 130 82, 220 52 C265 37, 295 44, 320 50 L320 92 L0 92 Z" fill="#8B5CF6" opacity="0.22" />
      <ellipse cx="222" cy="56" rx="44" ry="13" fill="#6366F1" opacity="0.28" />
      <line x1="224" y1="22" x2="224" y2="56" stroke="#4F46E5" strokeWidth="2.2" />
      <polygon points="224,22 246,30 224,38" fill="#6366F1" />
      <circle cx="116" cy="64" r="5" fill="#FFFFFF" stroke="#6366F1" strokeWidth="2" />
    </svg>
  );
}

export function RwaMarketTab({
  lang,
  properties,
  selectedPropertyId,
  onSelectProperty,
  onToggleZeroTouch,
  onSubscribeSret,
}: RwaMarketTabProps) {
  const [subFeedback, setSubFeedback] = useState<string | null>(null);
  const [showDividendSim, setShowDividendSim] = useState(false);
  const [simAddKrw, setSimAddKrw] = useState<number>(5_000_000);

  const td = UI_TEXT[lang].dividendSim;
  const totalAppraisalKrw = properties.reduce((acc, p) => acc + p.appraisalKrw, 0);
  const totalUserHoldingKrw = properties.reduce((acc, p) => acc + p.myHoldingKrw, 0);
  const remainingAnnualLimitKrw = Math.max(0, ERC3643_ANNUAL_LIMIT_KRW - totalUserHoldingKrw);

  const weightedYieldPct =
    totalUserHoldingKrw > 0
      ? properties.reduce((acc, p) => acc + p.myHoldingKrw * p.annualYieldPct, 0) / totalUserHoldingKrw
      : 7.4;

  const clampedSimAdd = Math.min(simAddKrw, remainingAnnualLimitKrw);
  const projectedTotalKrw = totalUserHoldingKrw + clampedSimAdd;
  const projectedAnnualDividendKrw = Math.round(projectedTotalKrw * (weightedYieldPct / 100));
  const projectedMonthlyDividendKrw = Math.round(projectedAnnualDividendKrw / 12);

  const selectedProperty = properties.find((p) => p.id === selectedPropertyId) ?? null;

  const handleSubscribe = (property: RwaProperty, amountKrw: number) => {
    if (remainingAnnualLimitKrw < amountKrw) {
      setSubFeedback(
        lang === 'ko'
          ? 'ERC-3643 연간 투자 한도를 초과하여 청약할 수 없습니다.'
          : 'Exceeds ERC-3643 remaining annual investment limit.',
      );
      setTimeout(() => setSubFeedback(null), 2600);
      return;
    }
    onSubscribeSret(property.id, amountKrw);
    setSubFeedback(
      lang === 'ko'
        ? `${property.shortName} ${(amountKrw / 10_000).toLocaleString('ko-KR')}만 원 추가 청약 완료`
        : `Subscribed +₩${amountKrw.toLocaleString('ko-KR')} to ${property.shortName}`,
    );
    setTimeout(() => setSubFeedback(null), 2600);
  };

  if (selectedProperty) {
    const ownedTokens = Math.round(selectedProperty.myHoldingKrw / selectedProperty.tokenPriceKrw);
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => onSelectProperty(null)}
          className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-slate-600 hover:text-slate-950 transition-colors cursor-pointer min-h-[36px]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{lang === 'ko' ? 'RWA 마켓 목록' : 'Back to RWA Market'}</span>
        </button>

        <PropertyArchitecturalArt category={selectedProperty.category} />

        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11.5px] text-emerald-700 font-semibold">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            <span>
              {selectedProperty.trustCompany} {lang === 'ko' ? '예치 확인' : 'Trust Verified'} ·{' '}
              {selectedProperty.trustCertId}
            </span>
          </div>
          <h2 className="text-[18px] font-bold tracking-[-0.02em] text-slate-950 leading-snug">
            {selectedProperty.name}
          </h2>
          <p className="text-[12px] text-slate-500 flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>
              {selectedProperty.location} · {selectedProperty.occupancyOrStatus}
            </span>
          </p>
        </div>

        <div className="bg-[#F4F5F7] rounded-[20px] p-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="text-[11px] text-slate-500">{lang === 'ko' ? '감정평가액' : 'Appraisal Value'}</p>
              <p className="text-[15px] font-bold text-slate-950 tabular-nums mt-0.5">
                {(selectedProperty.appraisalKrw / 100_000_000).toFixed(0)}억 원
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">{lang === 'ko' ? '예상 연 임대 배당률' : 'Est. Annual Yield'}</p>
              <p className="text-[15px] font-bold text-indigo-600 tabular-nums mt-0.5">
                {selectedProperty.annualYieldPct.toFixed(1)}%
              </p>
            </div>
          </div>

          <div className="h-px bg-slate-200/80" />

          <div className="flex items-center justify-between text-[12px]">
            <span className="text-slate-500">
              {lang === 'ko' ? 'ERC-3643 연간 투자 한도 잔여액' : 'ERC-3643 Remaining Limit'}
            </span>
            <span className="font-bold text-slate-900 tabular-nums">
              ₩{remainingAnnualLimitKrw.toLocaleString('ko-KR')}
            </span>
          </div>
        </div>

        <div className="bg-[#F4F5F7] rounded-[20px] p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-semibold text-slate-700">
              {lang === 'ko' ? '내 보유 지분' : 'My Stake'}
            </span>
            <span className="text-[15px] font-bold text-slate-950 tabular-nums">
              ₩{selectedProperty.myHoldingKrw.toLocaleString('ko-KR')}
            </span>
          </div>
          <div className="flex items-center justify-between text-[12px]">
            <span className="text-slate-500">{lang === 'ko' ? '보유 좌수 (1 SRET = ₩10,000)' : 'Tokens Owned'}</span>
            <span className="font-mono tabular-nums font-medium text-slate-800">
              {ownedTokens.toLocaleString('ko-KR')} SRET
            </span>
          </div>
          <div className="flex items-center justify-between text-[12px]">
            <span className="text-slate-500 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              {lang === 'ko' ? '다음 배당 예정일' : 'Next Dividend Date'}
            </span>
            <span className="font-mono tabular-nums font-medium text-slate-800">
              {selectedProperty.nextDividendDate}
            </span>
          </div>
          <div className="flex items-center justify-between text-[12px]">
            <span className="text-slate-500">{lang === 'ko' ? '누적 임대 배당금' : 'Cumulative Dividend'}</span>
            <span className="font-bold text-emerald-700 tabular-nums">
              +₩{selectedProperty.accumulatedDividendKrw.toLocaleString('ko-KR')}
            </span>
          </div>
        </div>

        <div className="bg-[#F4F5F7] rounded-[20px] p-4 flex items-center justify-between gap-3">
          <div className="space-y-0.5 min-w-0">
            <p className="text-[13px] font-bold text-slate-950">
              {lang === 'ko' ? '동적 결제 담보(Zero-Touch) 연결' : 'Zero-Touch Collateral Link'}
            </p>
            <p className="text-[11.5px] text-slate-500 leading-relaxed">
              {lang === 'ko'
                ? 'ON 시 Visa 결제 부족분만 이 매물 담보에서 자동 부분 유동화합니다.'
                : 'Auto-liquidates only the STUSD shortfall from this property on checkout.'}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={selectedProperty.zeroTouchEnabled}
            aria-label="동적 결제 담보 Zero-Touch 연결 전환"
            onClick={() => onToggleZeroTouch(selectedProperty.id)}
            className={`relative w-12 h-7 rounded-full transition-colors duration-200 shrink-0 cursor-pointer ${
              selectedProperty.zeroTouchEnabled ? 'iridescent-gradient' : 'bg-slate-300'
            }`}
          >
            <span
              className={`block w-5 h-5 bg-white rounded-full shadow-sm transition-transform duration-200 ${
                selectedProperty.zeroTouchEnabled ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <div className="space-y-2">
          <button
            type="button"
            onClick={() => handleSubscribe(selectedProperty, 1_000_000)}
            className="w-full min-h-[46px] px-3 rounded-2xl iridescent-gradient text-white text-[13px] font-semibold flex items-center justify-center gap-1.5 shadow-[0_8px_20px_-8px_rgba(99,102,241,0.55)] hover:opacity-95 active:scale-[0.98] transition-all cursor-pointer"
          >
            <PlusCircle className="w-4 h-4 shrink-0" />
            <span>
              {lang === 'ko' ? 'SRET 추가 청약 (+100만 원)' : 'Subscribe +₩1,000,000 SRET'}
            </span>
          </button>
          {subFeedback && (
            <p className="text-[11.5px] font-medium text-indigo-700 bg-indigo-50 px-3 py-2 rounded-xl flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>{subFeedback}</span>
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[11.5px] text-slate-500 font-medium">
            {lang === 'ko'
              ? `신탁 자본금 총 ${(totalAppraisalKrw / 100_000_000).toFixed(0)}억 원 기반 실물 담보`
              : `₩${(totalAppraisalKrw / 100_000_000).toFixed(0)}00M Trust-Backed RWA`}
          </p>
          <h2 className="text-[20px] font-bold tracking-[-0.02em] text-slate-950 mt-0.5">
            {lang === 'ko' ? '부동산 RWA (SRET) 마켓' : 'Real Estate RWA (SRET)'}
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setShowDividendSim((prev) => !prev)}
          className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer shrink-0 ${
            showDividendSim ? 'iridescent-gradient text-white' : 'bg-[#F4F5F7] text-indigo-700 hover:bg-indigo-50'
          }`}
        >
          <Calculator className="w-3.5 h-3.5" />
          <span>{lang === 'ko' ? '배당 계산기' : 'Yield Sim'}</span>
        </button>
      </div>

      {/* 월별 임대 배당 시뮬레이터 (접기/펼치기) */}
      {showDividendSim && (
        <div className="bg-[#F4F5F7] rounded-[22px] p-4 space-y-3">
          <div>
            <h3 className="text-[13.5px] font-bold text-slate-950">{td.title}</h3>
            <p className="text-[11px] text-slate-500 mt-0.5">{td.subtitle}</p>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11.5px]">
              <span className="text-slate-600">{td.addAmount}</span>
              <span className="font-mono tabular-nums font-bold text-indigo-600">
                +₩{clampedSimAdd.toLocaleString('ko-KR')}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={Math.max(1_000_000, remainingAnnualLimitKrw)}
              step={1_000_000}
              value={clampedSimAdd}
              onChange={(e) => setSimAddKrw(Number(e.target.value))}
              aria-label="추가 청약 금액 슬라이더"
              className="w-full accent-indigo-600 cursor-pointer"
            />
          </div>

          <div className="bg-white rounded-2xl p-3.5 grid grid-cols-2 gap-3 text-[12px]">
            <div>
              <p className="text-[10.5px] text-slate-500">{td.monthlyDividend}</p>
              <p className="text-[15px] font-bold iridescent-text font-mono tabular-nums mt-0.5">
                ₩{projectedMonthlyDividendKrw.toLocaleString('ko-KR')}
              </p>
            </div>
            <div>
              <p className="text-[10.5px] text-slate-500">{td.annualDividend}</p>
              <p className="text-[15px] font-bold text-slate-950 font-mono tabular-nums mt-0.5">
                ₩{projectedAnnualDividendKrw.toLocaleString('ko-KR')}
              </p>
            </div>
            <div>
              <p className="text-[10.5px] text-slate-500">{td.weightedYield}</p>
              <p className="text-[12.5px] font-bold text-emerald-700 font-mono tabular-nums">
                {weightedYieldPct.toFixed(2)}%
              </p>
            </div>
            <div>
              <p className="text-[10.5px] text-slate-500">{td.afterLimit}</p>
              <p className="text-[12.5px] font-semibold text-slate-800 font-mono tabular-nums">
                ₩{Math.max(0, remainingAnnualLimitKrw - clampedSimAdd).toLocaleString('ko-KR')}
              </p>
            </div>
          </div>

          {clampedSimAdd > 0 && properties[0] && (
            <button
              type="button"
              onClick={() => handleSubscribe(properties[0], clampedSimAdd)}
              className="w-full min-h-[40px] rounded-xl iridescent-gradient text-white text-[12px] font-semibold cursor-pointer"
            >
              {td.applyBtn} (+₩{(clampedSimAdd / 10_000).toLocaleString('ko-KR')}만)
            </button>
          )}
          {subFeedback && (
            <p className="text-[11px] font-medium text-indigo-700 bg-indigo-50 px-3 py-1.5 rounded-lg">
              {subFeedback}
            </p>
          )}
        </div>
      )}

      {/* 상단 요약 스트립 */}
      <div className="bg-[#F4F5F7] rounded-[20px] p-4 flex items-center justify-between">
        <div>
          <p className="text-[11px] text-slate-500">{lang === 'ko' ? '내 SRET 총 평가액' : 'My Total SRET'}</p>
          <p className="text-[17px] font-bold text-slate-950 tabular-nums mt-0.5">
            ₩{totalUserHoldingKrw.toLocaleString('ko-KR')}
          </p>
        </div>
        <div className="text-right">
          <p className="text-[11px] text-slate-500">{lang === 'ko' ? '예상 월 배당금' : 'Est. Monthly Yield'}</p>
          <p className="text-[13.5px] font-bold text-emerald-700 tabular-nums mt-0.5">
            +₩{Math.round((totalUserHoldingKrw * (weightedYieldPct / 100)) / 12).toLocaleString('ko-KR')}/월
          </p>
        </div>
      </div>

      {/* 3개 실물 담보 매물 리스트 */}
      <div className="space-y-3">
        {properties.map((property) => (
          <button
            key={property.id}
            type="button"
            onClick={() => onSelectProperty(property.id)}
            className="w-full text-left bg-[#F4F5F7] hover:bg-slate-200/60 transition-colors rounded-[22px] p-3.5 space-y-2.5 cursor-pointer"
          >
            <PropertyArchitecturalArt category={property.category} />

            <div className="px-0.5 space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span>
                  {property.categoryLabel} · {property.trustCompany}
                </span>
                <span
                  className={`font-semibold ${
                    property.zeroTouchEnabled ? 'text-indigo-600' : 'text-slate-400'
                  }`}
                >
                  {property.zeroTouchEnabled ? 'Zero-Touch ON' : '담보 OFF'}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[14.5px] font-bold text-slate-950 truncate">{property.name}</h3>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              </div>

              <div className="pt-1 flex items-center justify-between text-[12px] border-t border-slate-200/70">
                <span className="text-slate-600 tabular-nums">
                  {(property.appraisalKrw / 100_000_000).toFixed(0)}억 · 연{' '}
                  <strong className="text-indigo-600">{property.annualYieldPct.toFixed(1)}%</strong>
                </span>
                <span className="font-bold text-slate-900 tabular-nums">
                  ₩{(property.myHoldingKrw / 10_000).toLocaleString('ko-KR')}만
                </span>
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
