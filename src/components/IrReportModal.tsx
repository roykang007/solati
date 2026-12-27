import { useRef, useState } from 'react';
import { BookOpen, Check, Copy, FileDown, Loader2, Printer, RotateCcw, ShieldCheck, X } from 'lucide-react';
import { SOLARTI_COIN_IMG } from '../data/initialState';
import { UI_TEXT, type AppLang } from '../i18n/translations';
import type { GlobalCustomer, RwaProperty } from '../types/solartique';
import { exportCardToPdf } from '../utils/pdfExport';

interface IrReportModalProps {
  lang: AppLang;
  properties: RwaProperty[];
  customers: GlobalCustomer[];
  otOcnAvgSec: number;
  circuitBreakerActive: boolean;
  cumulativeFeeUsd: number;
  pendingBuybackUsd: number;
  cumulativeBurnedSolarti: number;
  fdsStats: {
    normalCount: number;
    fallbackCount: number;
    blockedCount: number;
    avgScore: number;
  };
  onClose: () => void;
  onResetDemo: () => void;
  onOpenWhitepaper?: () => void;
}

export function IrReportModal({
  lang,
  properties,
  customers,
  otOcnAvgSec,
  circuitBreakerActive,
  cumulativeFeeUsd,
  pendingBuybackUsd,
  cumulativeBurnedSolarti,
  fdsStats,
  onClose,
  onResetDemo,
  onOpenWhitepaper,
}: IrReportModalProps) {
  const [copied, setCopied] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const reportCardRef = useRef<HTMLDivElement | null>(null);
  const t = UI_TEXT[lang].irReport;

  const handleDownloadIrPdf = async () => {
    if (!reportCardRef.current || exportingPdf) return;
    setExportingPdf(true);
    try {
      await exportCardToPdf(
        reportCardRef.current,
        `Global_Solartique_IR_Brief_${lang.toUpperCase()}.pdf`,
      );
    } finally {
      setExportingPdf(false);
    }
  };

  const totalTrustKrw = properties.reduce((acc, p) => acc + p.appraisalKrw, 0);
  const totalCustomerSretUsd = customers.reduce((acc, c) => acc + c.sretHoldingUsd, 0);
  const verifiedCustomers = customers.filter((c) => c.kycStatus === 'verified').length;
  const uniqueCountries = new Set(customers.map((c) => c.countryCode)).size;
  const totalTx = fdsStats.normalCount + fdsStats.fallbackCount + fdsStats.blockedCount;
  const approvalRate =
    totalTx > 0 ? (((fdsStats.normalCount + fdsStats.fallbackCount) / totalTx) * 100).toFixed(2) : '99.94';

  const handleCopySummary = async () => {
    const summaryText =
      lang === 'ko'
        ? [
            '[Global Solartique — IR 핵심 지표 요약 리포트]',
            `- 신탁 담보 자산 규모: ${(totalTrustKrw / 100_000_000).toFixed(0)}억 원 (3개 실물 부동산 RWA)`,
            `- KCAT Zero-IP 외부 IP 노출: 0건 / OT-OCN 평균 응답: ${otOcnAvgSec.toFixed(3)}초 (SLA < 1초)`,
            `- 콜드월렛 격리: 82% (20:80 원칙) / 온체인 배치 정산 가스비 절감: 99%`,
            `- AI-FDS 승인률: ${approvalRate}% (정상 ${fdsStats.normalCount} / 우회 ${fdsStats.fallbackCount} / 고액 차단 ${fdsStats.blockedCount})`,
            `- 글로벌 고객 DB: ${customers.length}명 (${uniqueCountries}개국, ERC-3643 인증 ${verifiedCustomers}명, SRET TVL $${totalCustomerSretUsd.toLocaleString('en-US')})`,
            `- SOLARTI 토큰 이코노미: 누적 수수료 $${cumulativeFeeUsd.toFixed(2)} / 누적 소각 ${cumulativeBurnedSolarti.toLocaleString('en-US')} SOLARTI`,
            `- 3자 원장 대사 서킷 브레이커: ${circuitBreakerActive ? '경보 발동 중' : '오차 $0.00 정상 가동'}`,
          ].join('\n')
        : [
            '[Global Solartique — Executive IR Metrics Summary]',
            `- Underlying Trust RWA Capital: KRW ${(totalTrustKrw / 100_000_000).toFixed(0)}00M (3 Trust-Verified Assets)`,
            `- KCAT Zero-IP Exposure: 0 / OT-OCN Avg Latency: ${otOcnAvgSec.toFixed(3)}s (< 1.0s Visa SLA)`,
            `- Cold Wallet Isolation: 82% (20:80 Policy) / On-Chain Batch Gas Savings: 99%`,
            `- AI-FDS Approval Rate: ${approvalRate}% (Normal ${fdsStats.normalCount} / Fallback ${fdsStats.fallbackCount} / Fail-Closed ${fdsStats.blockedCount})`,
            `- Global Customer Base: ${customers.length} Accounts across ${uniqueCountries} Countries (SRET TVL $${totalCustomerSretUsd.toLocaleString('en-US')})`,
            `- SOLARTI Buyback & Burn: Cumulative Fees $${cumulativeFeeUsd.toFixed(2)} / Total Burned ${cumulativeBurnedSolarti.toLocaleString('en-US')} SOLARTI`,
            `- 3-Party Reconciliation Circuit Breaker: ${circuitBreakerActive ? 'ALERT ACTIVE' : '$0.00 Variance · Nominal'}`,
          ].join('\n');

    try {
      await navigator.clipboard.writeText(summaryText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto print:static print:bg-white print:p-0"
      onClick={onClose}
    >
      <div
        ref={reportCardRef}
        role="dialog"
        aria-modal="true"
        aria-label={t.title}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[820px] bg-white rounded-[28px] p-6 sm:p-8 space-y-6 shadow-2xl max-h-[90vh] overflow-y-auto print:shadow-none print:max-h-none"
      >
        {/* 상단 헤더 */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-100 pb-5">
          <div className="flex items-start gap-3.5">
            <img
              src={SOLARTI_COIN_IMG}
              alt="SOLARTI"
              referrerPolicy="no-referrer"
              className="w-11 h-11 object-contain rounded-full shrink-0"
            />
            <div>
              <p className="text-[11px] font-mono font-bold text-indigo-600 tracking-wide">
                {t.kicker}
              </p>
              <h2 className="text-[21px] sm:text-[23px] font-bold tracking-[-0.025em] text-slate-950 mt-0.5">
                {t.title}
              </h2>
              <p className="text-[12.5px] text-slate-500 mt-1">{t.subtitle}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="w-10 h-10 rounded-xl bg-[#F4F5F7] hover:bg-slate-200/80 flex items-center justify-center text-slate-600 shrink-0 cursor-pointer print:hidden self-end sm:self-start"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 핵심 IR 6대 지표 그리드 */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div className="bg-[#F4F5F7] rounded-2xl p-4 space-y-1">
            <p className="text-[11.5px] text-slate-500">
              {lang === 'ko' ? '실물 신탁 RWA 담보 규모' : 'Trust-Backed RWA Capital'}
            </p>
            <p className="text-[22px] font-bold text-slate-950 font-mono tabular-nums">
              {lang === 'ko'
                ? `${(totalTrustKrw / 100_000_000).toFixed(0)}억 원`
                : `₩${(totalTrustKrw / 100_000_000).toFixed(0)}00M`}
            </p>
            <p className="text-[11.5px] text-emerald-700 font-medium">
              {lang === 'ko' ? '토지·빌딩·골프장 3건 신탁 예치' : '3 Real-World Trust Properties'}
            </p>
          </div>

          <div className="bg-[#F4F5F7] rounded-2xl p-4 space-y-1">
            <p className="text-[11.5px] text-slate-500">
              {lang === 'ko' ? 'OT-OCN 평균 응답 / 외부 IP' : 'OT-OCN Latency / Ext. IP'}
            </p>
            <p className="text-[22px] font-bold iridescent-text font-mono tabular-nums">
              {otOcnAvgSec.toFixed(3)}s · 0 IP
            </p>
            <p className="text-[11.5px] text-slate-600">
              {lang === 'ko' ? 'Visa 1초 이내 결제 SLA 충족' : 'Meets <1.0s Visa Auth SLA'}
            </p>
          </div>

          <div className="bg-[#F4F5F7] rounded-2xl p-4 space-y-1">
            <p className="text-[11.5px] text-slate-500">
              {lang === 'ko' ? '글로벌 고객 SRET TVL' : 'Global Customer SRET TVL'}
            </p>
            <p className="text-[22px] font-bold text-slate-950 font-mono tabular-nums">
              ${totalCustomerSretUsd.toLocaleString('en-US')}
            </p>
            <p className="text-[11.5px] text-slate-600">
              {lang === 'ko'
                ? `${uniqueCountries}개국 ${customers.length}명 (KYC ${verifiedCustomers}명)`
                : `${customers.length} Users · ${uniqueCountries} Countries`}
            </p>
          </div>

          <div className="bg-[#F4F5F7] rounded-2xl p-4 space-y-1">
            <p className="text-[11.5px] text-slate-500">
              {lang === 'ko' ? 'SOLARTI 누적 영구 소각' : 'Cumulative SOLARTI Burned'}
            </p>
            <p className="text-[20px] font-bold text-slate-950 font-mono tabular-nums">
              {cumulativeBurnedSolarti.toLocaleString('en-US', { maximumFractionDigits: 1 })} SL
            </p>
            <p className="text-[11.5px] text-indigo-600 font-medium font-mono tabular-nums">
              {lang === 'ko'
                ? `누적 수수료 $${cumulativeFeeUsd.toFixed(2)} · 대기 $${pendingBuybackUsd.toFixed(2)}`
                : `Fees $${cumulativeFeeUsd.toFixed(2)} · Queue $${pendingBuybackUsd.toFixed(2)}`}
            </p>
          </div>

          <div className="bg-[#F4F5F7] rounded-2xl p-4 space-y-1">
            <p className="text-[11.5px] text-slate-500">
              {lang === 'ko' ? 'AI-FDS 승인률 · Fail-Closed' : 'AI-FDS Approval & Safety'}
            </p>
            <p className="text-[20px] font-bold text-slate-950 font-mono tabular-nums">
              {approvalRate}%
            </p>
            <p className="text-[11.5px] text-slate-600">
              {lang === 'ko'
                ? `우회 ${fdsStats.fallbackCount}건 · 고액 자동 차단 ${fdsStats.blockedCount}건`
                : `Fallback ${fdsStats.fallbackCount} · Blocked ${fdsStats.blockedCount}`}
            </p>
          </div>

          <div className="bg-[#F4F5F7] rounded-2xl p-4 space-y-1">
            <p className="text-[11.5px] text-slate-500">
              {lang === 'ko' ? '기관 보안·정산 효율' : 'Institutional Security & Gas'}
            </p>
            <p className="text-[20px] font-bold text-slate-950 font-mono tabular-nums">
              82% Cold · 99%↓
            </p>
            <p
              className={`text-[11.5px] font-semibold ${
                circuitBreakerActive ? 'text-red-600' : 'text-emerald-700'
              }`}
            >
              {circuitBreakerActive
                ? lang === 'ko'
                  ? '1원 서킷 브레이커 발동 중'
                  : '1-KRW Circuit Breaker Active'
                : lang === 'ko'
                  ? '3자 원장 오차 $0.00 일치'
                  : '3-Party Ledger $0.00 Match'}
            </p>
          </div>
        </div>

        {/* 특허 해자 및 투자 포인트 요약 */}
        <div className="bg-[#F4F5F7] rounded-2xl p-5 space-y-2.5 text-[13px] text-slate-700">
          <p className="font-bold text-slate-950 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-indigo-600" />
            <span>
              {lang === 'ko'
                ? '핵심 특허 경쟁력 요약 (투자자 프레젠테이션 포인트)'
                : 'Core Patent Moat & Institutional Highlights'}
            </span>
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[12.5px] leading-relaxed">
            <div className="bg-white rounded-xl p-3.5">
              <p className="font-bold text-slate-900">
                {lang === 'ko' ? '1. Zero-Touch RWA 부분 유동화' : '1. Zero-Touch Partial RWA Liquidation'}
              </p>
              <p className="text-slate-600 mt-1">
                {lang === 'ko'
                  ? 'STUSD 부족분만큼만 신탁 부동산 지분(SRET)을 밀리초 단위로 분할 유동화하여 잔여 99% 이상의 임대 배당 권리를 그대로 보존합니다.'
                  : 'Liquidates only the exact STUSD shortfall from trust-backed SRET collateral in milliseconds, preserving 99%+ of ongoing rental dividend rights.'}
              </p>
            </div>
            <div className="bg-white rounded-xl p-3.5">
              <p className="font-bold text-slate-900">
                {lang === 'ko' ? '2. KCAT Zero-IP & 1원 서킷 브레이커' : '2. KCAT Zero-IP & 1-Cent Circuit Breaker'}
              </p>
              <p className="text-slate-600 mt-1">
                {lang === 'ko'
                  ? '외부 IP 노출 0건의 객체 통신 격벽과 3자 자동 대사(온체인·DB·신탁은행)로 $0.01 오차 즉시 차단 및 3-of-5 멀티시그 48h 타임락을 보장합니다.'
                  : 'Zero external IP exposure via OT-OCN bulkhead paired with real-time 3-party reconciliation ($0.01 auto-halt) and 3-of-5 multisig 48h timelock.'}
              </p>
            </div>
          </div>
        </div>

        {/* 하단 액션 바 */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 print:hidden">
          <div className="flex items-center gap-2 text-[12px] text-slate-500">
            <span>{t.liveSnapshot}</span>
            <button
              type="button"
              onClick={() => {
                onResetDemo();
                onClose();
              }}
              className="inline-flex items-center gap-1 text-slate-600 hover:text-red-600 font-semibold ml-2 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{lang === 'ko' ? '세션 초기화' : 'Reset Session'}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onOpenWhitepaper && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenWhitepaper();
                }}
                className="min-h-[42px] px-4 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[13px] font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                <span>{lang === 'ko' ? 'Gemini 백서 생성' : 'Gemini Whitepaper'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleCopySummary}
              className="min-h-[42px] px-4 rounded-xl bg-[#F4F5F7] hover:bg-slate-200/80 text-slate-800 text-[13px] font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? t.copiedBtn : t.copyBtn}</span>
            </button>
            <button
              type="button"
              disabled={exportingPdf}
              onClick={() => void handleDownloadIrPdf()}
              className="min-h-[42px] px-4 rounded-xl iridescent-gradient text-white text-[13px] font-semibold flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
            >
              {exportingPdf ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <FileDown className="w-4 h-4" />
              )}
              <span>
                {exportingPdf
                  ? lang === 'ko'
                    ? 'PDF 생성 중...'
                    : 'Saving PDF...'
                  : lang === 'ko'
                    ? 'PDF 다운로드'
                    : 'Download PDF'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-[42px] px-3.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-white text-[13px] font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>{lang === 'ko' ? '인쇄' : 'Print'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
