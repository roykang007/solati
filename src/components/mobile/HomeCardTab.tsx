import { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Eye,
  EyeOff,
  Fingerprint,
  Plus,
  Receipt,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Wifi,
} from 'lucide-react';
import { SOLARTI_COIN_IMG } from '../../data/initialState';
import { UI_TEXT, type AppLang } from '../../i18n/translations';
import type { GlobalCustomer, MobileTab, ZkComplianceReceipt } from '../../types/solartique';
import { SoltiLoader } from '../SoltiLoader';

interface HomeCardTabProps {
  lang: AppLang;
  activeCustomer: GlobalCustomer;
  totalSretKrw: number;
  stusdBalance: number;
  solartiBalance: number;
  zeroTouchCount: number;
  receiptHistory: ZkComplianceReceipt[];
  onNavigateTab: (tab: MobileTab) => void;
  onTopUpStusd: (amount: number) => void;
  onJumpToCustomerDb: () => void;
}

export function HomeCardTab({
  lang,
  activeCustomer,
  totalSretKrw,
  stusdBalance,
  solartiBalance,
  zeroTouchCount,
  receiptHistory,
  onNavigateTab,
  onTopUpStusd,
  onJumpToCustomerDb,
}: HomeCardTabProps) {
  const [showCardNum, setShowCardNum] = useState(false);
  const [passkeyVerifiedAt, setPasskeyVerifiedAt] = useState(lang === 'ko' ? '2.4초 완료' : '2.4s OK');
  const [verifyingPasskey, setVerifyingPasskey] = useState(false);
  const [syncingWallet, setSyncingWallet] = useState(false);
  const [coinImgError, setCoinImgError] = useState(false);
  const [subView, setSubView] = useState<'assets' | 'receipts'>('assets');
  const [expandedTxId, setExpandedTxId] = useState<string | null>(null);

  const t = UI_TEXT[lang].home;
  const tp = UI_TEXT[lang].b2cPersona;

  const isAccountBlocked =
    activeCustomer.kycStatus === 'frozen' ||
    activeCustomer.visaCardPaused ||
    activeCustomer.kycStatus !== 'verified';

  const displayName =
    lang === 'ko' && activeCustomer.localName ? activeCustomer.localName : activeCustomer.name;

  const handleReverifyPasskey = () => {
    if (verifyingPasskey) return;
    setVerifyingPasskey(true);
    setTimeout(() => {
      setVerifyingPasskey(false);
      setPasskeyVerifiedAt(lang === 'ko' ? '2.1초 완료' : '2.1s OK');
    }, 1150);
  };

  const handleSyncWallet = () => {
    if (syncingWallet) return;
    setSyncingWallet(true);
    setTimeout(() => {
      setSyncingWallet(false);
    }, 1250);
  };

  return (
    <div className="space-y-4">
      {/* 상단 인사 & 패스키 / ERC-3643 인증 상태 */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11.5px] text-slate-500 font-medium truncate">
              {displayName}
              {t.greetingSuffix ? ` ${t.greetingSuffix}` : ''} · {activeCustomer.countryName} ·{' '}
              {activeCustomer.tier}
            </p>
            <h2 className="text-[19px] font-bold tracking-[-0.02em] text-slate-950 truncate">
              {t.myCardTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleReverifyPasskey}
            title="패스키 생체인증 재확인"
            className="min-h-[38px] px-2.5 rounded-xl bg-[#F4F5F7] hover:bg-slate-200/70 transition-colors flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 cursor-pointer shrink-0"
          >
            <Fingerprint className="w-3.5 h-3.5 text-indigo-600" />
            <span>
              {verifyingPasskey
                ? lang === 'ko'
                  ? '인증 중...'
                  : 'Verifying...'
                : activeCustomer.passkeyEnabled
                  ? passkeyVerifiedAt
                  : t.passkeyOff}
            </span>
          </button>
        </div>

        {/* Clean Unboxed Verification Strip */}
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-slate-600">
          <span
            className={`inline-flex items-center gap-1 font-medium ${
              activeCustomer.passkeyEnabled ? 'text-emerald-700' : 'text-amber-700'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            {activeCustomer.passkeyEnabled ? t.passkeyDone : t.passkeyOff}
          </span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span
            className={`inline-flex items-center gap-1 font-medium ${
              activeCustomer.kycStatus === 'verified' ? 'text-indigo-700' : 'text-red-600'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            {activeCustomer.kycStatus === 'verified' ? t.kycDone : t.kycPending}
          </span>
        </div>
      </div>

      {/* 솔티(SOLTI) 패스키 보안 스캔 / 지갑 동기화 라이브 애니메이션 */}
      {verifyingPasskey && (
        <SoltiLoader
          compact
          lang={lang}
          mode="security"
          label={
            lang === 'ko'
              ? 'KCAT Zero-IP 패스키 생체인증 검증 중 (0.219s)'
              : 'Verifying KCAT Zero-IP Passkey Biometrics (0.219s)'
          }
          className="ring-1 ring-sky-200/80"
        />
      )}

      {syncingWallet && !verifyingPasskey && (
        <SoltiLoader compact lang={lang} mode="idle" className="ring-1 ring-indigo-100" />
      )}

      {/* 고객 DB 계정 동결·정지 실시간 경고 배너 */}
      {isAccountBlocked && (
        <div className="rounded-2xl bg-red-50 px-3.5 py-2.5 text-[11.5px] text-red-700 space-y-1">
          <p className="font-bold flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
            <span>
              {activeCustomer.kycStatus === 'frozen'
                ? tp.frozenNotice
                : activeCustomer.visaCardPaused
                  ? tp.cardPausedNotice
                  : tp.kycPendingNotice}
            </span>
          </p>
          <button
            type="button"
            onClick={onJumpToCustomerDb}
            className="text-[11px] font-bold underline cursor-pointer"
          >
            {tp.goToCustomerDb}
          </button>
        </div>
      )}

      {/* 글래스모피즘 Global Solartique Visa 디지털 카드 */}
      <div
        className={`relative rounded-[24px] p-5 text-white visa-glass-card overflow-hidden transition-opacity ${
          activeCustomer.visaCardPaused || activeCustomer.kycStatus === 'frozen' ? 'opacity-65 grayscale-[35%]' : ''
        }`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -right-12 w-48 h-48 rounded-full bg-white/20 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 -left-10 w-40 h-40 rounded-full bg-indigo-950/30 blur-2xl"
        />
        <div className="relative z-10 flex flex-col justify-between min-h-[176px]">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-white/15 backdrop-blur-md p-0.5 flex items-center justify-center shrink-0">
                {!coinImgError ? (
                  <img
                    src={SOLARTI_COIN_IMG}
                    alt="SOLARTI"
                    referrerPolicy="no-referrer"
                    onError={() => setCoinImgError(true)}
                    className="w-full h-full object-contain rounded-full"
                  />
                ) : (
                  <span className="text-[11px] font-bold text-white">SL</span>
                )}
              </div>
              <div>
                <p
                  className="text-[13px] font-bold tracking-tight leading-tight"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Global Solartique
                </p>
                <p className="text-[10.5px] text-white/80 font-medium">
                  {activeCustomer.visaCardPaused || activeCustomer.kycStatus === 'frozen'
                    ? lang === 'ko'
                      ? '카드 일시 정지됨'
                      : 'Card Suspended'
                    : lang === 'ko'
                      ? `Zero-Touch RWA 담보 연동 (${zeroTouchCount}건)`
                      : `Zero-Touch RWA Linked (${zeroTouchCount})`}
                </p>
              </div>
            </div>
            <Wifi className="w-4 h-4 text-white/80 rotate-90 shrink-0" />
          </div>

          <div className="my-3.5 flex items-center justify-between gap-2">
            <p className="font-mono tabular-nums text-[15.5px] tracking-[0.14em] font-medium text-white/95">
              {showCardNum
                ? `4532 8901 4410 ${activeCustomer.visaCardLast4}`
                : `4532 •••• •••• ${activeCustomer.visaCardLast4}`}
            </p>
            <button
              type="button"
              onClick={() => setShowCardNum((prev) => !prev)}
              aria-label={showCardNum ? '카드 번호 숨기기' : '카드 번호 보기'}
              className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors cursor-pointer"
            >
              {showCardNum ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            </button>
          </div>

          <div className="flex items-end justify-between">
            <div className="flex items-center gap-5">
              <div>
                <p className="text-[9.5px] text-white/70">CARDHOLDER</p>
                <p className="text-[12px] font-semibold tracking-wide uppercase truncate max-w-[140px]">
                  {activeCustomer.name}
                </p>
              </div>
              <div>
                <p className="text-[9.5px] text-white/70">VALID THRU</p>
                <p className="text-[12px] font-mono tabular-nums font-medium">09/30</p>
              </div>
            </div>
            <div className="text-right">
              <span
                className="text-[20px] font-bold italic tracking-[-0.04em] leading-none"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                VISA
              </span>
              <p className="text-[9px] text-white/80 tracking-widest mt-0.5">INFINITE</p>
            </div>
          </div>
        </div>
      </div>

      {/* 보유 자산 vs 거래·ZK 영수증 보관함 전환 스위치 */}
      <div className="grid grid-cols-2 gap-1 p-1 bg-[#F4F5F7] rounded-xl text-[12px] font-semibold">
        <button
          type="button"
          onClick={() => setSubView('assets')}
          className={`py-2 rounded-lg transition-colors cursor-pointer ${
            subView === 'assets' ? 'bg-white text-slate-950 shadow-xs' : 'text-slate-500'
          }`}
        >
          {t.assetsTab}
        </button>
        <button
          type="button"
          onClick={() => setSubView('receipts')}
          className={`py-2 rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
            subView === 'receipts' ? 'bg-white text-slate-950 shadow-xs' : 'text-slate-500'
          }`}
        >
          <Receipt className="w-3.5 h-3.5" />
          <span>
            {t.receiptsTab} ({receiptHistory.length})
          </span>
        </button>
      </div>

      {subView === 'assets' ? (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <span className="text-[11.5px] font-semibold text-slate-500">{t.assetsTitle}</span>
            <button
              type="button"
              disabled={syncingWallet}
              onClick={handleSyncWallet}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:text-indigo-800 disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`w-3 h-3 ${syncingWallet ? 'animate-spin' : ''}`} />
              <span>{lang === 'ko' ? '지갑·수익률 동기화' : 'Sync Wallet'}</span>
            </button>
          </div>
          <div className="bg-[#F4F5F7] rounded-[22px] divide-y divide-slate-200/70">
            {/* SRET 부동산 RWA */}
            <button
              type="button"
              onClick={() => onNavigateTab('market')}
              className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-slate-200/40 transition-colors rounded-t-[22px] cursor-pointer"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[14px] font-bold text-slate-950">SRET</span>
                  <span className="text-[11.5px] text-slate-500">
                    {lang === 'ko' ? '부동산 RWA' : 'Real Estate RWA'}
                  </span>
                </div>
                <p className="text-[11.5px] text-emerald-700 font-medium mt-0.5">
                  {lang === 'ko'
                    ? `배당 유지 중 · 담보 ${zeroTouchCount}개 연결`
                    : `Dividend Active · ${zeroTouchCount} Linked`}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <div className="text-right">
                  <p className="text-[15px] font-bold text-slate-950 tabular-nums">
                    ₩{totalSretKrw.toLocaleString('ko-KR')}
                  </p>
                  <p className="text-[11px] text-slate-500 tabular-nums">
                    {(totalSretKrw / 10_000).toLocaleString('ko-KR', { maximumFractionDigits: 1 })} SRET
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </div>
            </button>

            {/* STUSD 스테이블 결제 잔고 */}
            <div className="p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[14px] font-bold text-slate-950">STUSD</span>
                  <span className="text-[11.5px] text-slate-500">
                    {lang === 'ko' ? '1차 결제 잔고' : 'Primary Balance'}
                  </span>
                </div>
                <p className="text-[11.5px] text-slate-500 mt-0.5">
                  {lang === 'ko'
                    ? '부족 시 SRET 자동 부분 유동화'
                    : 'Auto SRET top-up on shortfall'}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <p className="text-[15px] font-bold text-slate-950 tabular-nums font-mono">
                  ${stusdBalance.toFixed(2)}
                </p>
                <button
                  type="button"
                  onClick={() => onTopUpStusd(45)}
                  title="테스트용 STUSD $45 충전"
                  className="px-2 py-1 rounded-lg bg-white text-[11px] font-semibold text-indigo-600 hover:bg-indigo-50 transition-colors flex items-center gap-0.5 cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>$45</span>
                </button>
              </div>
            </div>

            {/* SOLARTI VIP 등급 */}
            <div className="p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-full bg-white p-0.5 flex items-center justify-center shrink-0">
                  {!coinImgError ? (
                    <img
                      src={SOLARTI_COIN_IMG}
                      alt="SOLARTI"
                      referrerPolicy="no-referrer"
                      onError={() => setCoinImgError(true)}
                      className="w-full h-full object-contain rounded-full"
                    />
                  ) : (
                    <span className="text-[10px] font-bold text-indigo-600">SL</span>
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[14px] font-bold text-slate-950">SOLARTI</span>
                    <span className="text-[11px] font-semibold text-indigo-600">{activeCustomer.tier}</span>
                  </div>
                  <p className="text-[11.5px] text-slate-500 mt-0.5">
                    {lang === 'ko' ? '결제 수수료 40% 즉시 할인' : '40% Visa Fee Discount'}
                  </p>
                </div>
              </div>
              <div className="text-right shrink-0">
                <p className="text-[14px] font-bold text-slate-950 tabular-nums font-mono">
                  {solartiBalance.toLocaleString('ko-KR')}
                </p>
                <p className="text-[11px] text-slate-500">
                  {lang === 'ko' ? '스테이킹 중' : 'Staked'}
                </p>
              </div>
            </div>
          </div>
        </section>
      ) : (
        /* B2C 거래 내역 & ZK 영수증 보관함 */
        <section className="space-y-2">
          {receiptHistory.length === 0 ? (
            <div className="bg-[#F4F5F7] rounded-[20px] p-5 text-center space-y-1">
              <p className="text-[13px] font-bold text-slate-800">{t.noReceipts}</p>
              <p className="text-[11.5px] text-slate-500 leading-relaxed">{t.noReceiptsSub}</p>
            </div>
          ) : (
            <div className="bg-[#F4F5F7] rounded-[20px] divide-y divide-slate-200/70">
              {receiptHistory.map((item) => {
                const isExpanded = expandedTxId === item.txId;
                const isBlocked = item.executionPath === 'fail_closed';
                return (
                  <div key={item.txId} className="p-3.5 space-y-2">
                    <button
                      type="button"
                      onClick={() => setExpandedTxId(isExpanded ? null : item.txId)}
                      className="w-full text-left flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-[12.5px] font-bold text-slate-950 truncate">
                          {item.merchantName}
                        </p>
                        <p className="text-[11px] text-slate-500 font-mono">
                          {item.txId} · {item.timestamp} ·{' '}
                          <span
                            className={
                              isBlocked
                                ? 'text-red-600 font-semibold'
                                : item.executionPath === 'fallback'
                                  ? 'text-amber-700 font-semibold'
                                  : 'text-emerald-700 font-semibold'
                            }
                          >
                            {isBlocked
                              ? 'Fail-Closed'
                              : item.executionPath === 'fallback'
                                ? 'Fallback'
                                : `${item.totalDurationMs}ms`}
                          </span>
                        </p>
                      </div>
                      <p className="font-mono tabular-nums text-[13px] font-bold text-slate-950 shrink-0">
                        ${item.usdEquivalent.toFixed(2)}
                      </p>
                    </button>

                    {isExpanded && (
                      <div className="bg-white rounded-xl p-3 space-y-1 text-[11px] text-slate-600 font-mono">
                        <div className="flex justify-between">
                          <span>익명 토큰</span>
                          <span className="text-slate-900 font-semibold">{item.anonymousToken}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>SRET 유동화</span>
                          <span className="text-indigo-600 font-semibold">
                            ₩{item.sretLiquidatedKrw.toLocaleString('ko-KR')}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>배당 보존율</span>
                          <span className="text-emerald-700 font-semibold">
                            {item.preservedDividendRatioPct.toFixed(2)}%
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>ZK-SNARK</span>
                          <span className="text-emerald-700 font-semibold">
                            {isBlocked ? 'N/A (Blocked)' : 'KYC·Limit Valid'}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* 빠른 실행 CTA */}
      <button
        type="button"
        onClick={() => onNavigateTab('pay')}
        className="w-full min-h-[46px] px-4 rounded-2xl iridescent-gradient text-white text-[13.5px] font-semibold flex items-center justify-between shadow-[0_10px_24px_-10px_rgba(99,102,241,0.55)] hover:opacity-95 active:scale-[0.99] transition-all cursor-pointer"
      >
        <span>{t.runSimCta}</span>
        <ArrowRight className="w-4 h-4" />
      </button>
    </div>
  );
}
