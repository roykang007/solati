/**
 * ============================================================================
 * Global Solartique — 공식 서비스 홈페이지 (Celestia × Wormhole 모티브)
 * ============================================================================
 * [설계 구조]
 * 1. Cosmic Obsidian Hero: 궤도 포털 3D 아트워크 + 핵심 가치 제안 + 실시간 네트워크 지표 바
 * 2. Modular Service Suite: 비대칭 Bento Grid로 B2C 앱 · 3D 관제실 · RWA/AMM · 보안/고객DB 즉시 연동
 * 3. 4-Layer Modular Architecture: 인터랙티브 프로토콜 스택 탐색기 (클릭 시 구간별 HW/SW·지연시간 확인)
 * 4. Brand System & SOLTI Showcase: 기하학 오비탈 로고 + 스튜디오 솔티 아트 + 라이브 모션 체험
 * 5. Institutional Resources & Pilot Inquiry: 6단계 데모 투어 · Gemini 백서 · IR 리포트 · 도입 문의 폼
 * 6. Quiet Structured Footer: 전체 플랫폼 워크스페이스 직결 사이트맵
 */
import { type FormEvent, useState } from 'react';
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Boxes,
  CheckCircle2,
  Compass,
  FileBarChart2,
  Flame,
  Radar,
  ShieldCheck,
  Smartphone,
  Users,
} from 'lucide-react';
import type { AppLang } from '../../i18n/translations';
import type { AdminView, AppMode, MobileTab } from '../../types/solartique';
import { SolartiqueLogo } from '../SolartiqueLogo';
import { SoltiCharacter, type SoltiLoaderMode } from '../SoltiLoader';

// Phase 1에서 생성된 고해상도 비주얼 에셋 정적 임포트 (개발·배포 빌드 모두 안정 로드)
import HERO_PORTAL_IMG from '../../assets/images/solartique_hero_portal_1798384934149.jpg';
import SOLTI_STUDIO_IMG from '../../assets/images/solti_mascot_studio_1798384933617.jpg';
import RWA_TOWER_IMG from '../../assets/images/rwa_architecture_modular_1798384936221.jpg';
import ZERO_IP_CORE_IMG from '../../assets/images/zero_ip_optical_core_1798384936748.jpg';

export interface HomeServicePageProps {
  lang: AppLang;
  activeCustomerName: string;
  activeCustomerCountry: string;
  totalSretKrw: number;
  stusdBalance: number;
  otOcnAvgSec: number;
  cumulativeBurnedSolarti: number;
  pendingBatchCount: number;
  customerCount: number;
  circuitBreakerActive: boolean;
  blockedThreats: number;
  onLaunchMode: (mode: AppMode) => void;
  onLaunchMobileTab: (tab: MobileTab) => void;
  onLaunchAdminView: (view: AdminView) => void;
  onStartTour: () => void;
  onOpenWhitepaper: () => void;
  onOpenIrReport: () => void;
  onToggleLang: () => void;
}

interface ArchLayerSpec {
  id: string;
  index: string;
  nameKo: string;
  nameEn: string;
  zoneTag: string;
  latencyLabel: string;
  summaryKo: string;
  summaryEn: string;
  nodesKo: string[];
  nodesEn: string[];
  guaranteeKo: string;
  guaranteeEn: string;
}

const ARCH_LAYERS: ArchLayerSpec[] = [
  {
    id: 'edge',
    index: '01',
    nameKo: '엣지 & KCAT Zero-IP 보안 관문',
    nameEn: 'Edge & KCAT Zero-IP Security Gateway',
    zoneTag: 'Zone 1 · 3 Hardware Appliances',
    latencyLabel: '0.219s Tunnel Verify',
    summaryKo:
      '글로벌 Visa POS와 모바일 단말의 패킷을 L7 WAF와 하드웨어 전용 KCAT Zero-IP 터널로 통과시켜 내부 원점 IP를 외부에 단 한 건도 노출하지 않습니다.',
    summaryEn:
      'Routes global Visa POS and mobile traffic through L7 WAF and dedicated KCAT Zero-IP hardware tunnels with zero origin IP exposure.',
    nodesKo: ['글로벌 앱 · Visa POS 단말 (App Attest / DPoP)', 'L7 WAF · DDoS 방어막', 'KCAT OT-OCN 비가시화 보안 어플라이언스'],
    nodesEn: ['Global App & Visa POS (App Attest / DPoP)', 'L7 WAF & DDoS Edge Shield', 'KCAT OT-OCN Zero-IP Hardware Gateway'],
    guaranteeKo: '외부 포트 스캔·DDoS 패킷 엣지 단계 즉시 드롭 · IP 노출 0건',
    guaranteeEn: 'Drops port scans and L7 floods at the edge with 0 origin IP exposure.',
  },
  {
    id: 'core',
    index: '02',
    nameKo: 'Visa 1초 선승인 · 동적 RWA 엔진 & AI-FDS',
    nameEn: 'Visa 1-Sec Pre-Auth Engine & AI-FDS',
    zoneTag: 'Zone 2 · K8s Auto-Scale & GPU',
    latencyLabel: '0.150s GPU Inference',
    summaryKo:
      'STUSD 잔액 부족분만 실시간 SRET 담보에서 최소 단위로 부분 유동화하여 잔여 임대 수익권을 100% 보존하며, AI-FDS 300ms 초과 고액 결제는 자동 차단(Fail-Closed)합니다.',
    summaryEn:
      'Auto-liquidates only the exact STUSD shortfall from SRET collateral to preserve remaining rental yields, enforcing Fail-Closed protection above 300ms.',
    nodesKo: ['글로벌 API GW · 액티브-액티브 로드밸런서', 'Visa 1초 선승인 · RWA 동적 유동화 엔진 (K8s)', 'GPU 실시간 AI-FDS 이상거래 탐지 & Velocity Cap'],
    nodesEn: ['Global API Gateway & Active-Active LB', 'Visa 1-Sec Dynamic RWA Liquidation Engine (K8s)', 'GPU AI-FDS Fraud Detection & Velocity Cap'],
    guaranteeKo: '트래픽 ×2.4 폭주 시 K8s 자동 확장으로 0.86s(1초 미만) SLA 방어',
    guaranteeEn: 'Auto-scales K8s pods under 2.4x surge to hold 0.86s sub-second SLA.',
  },
  {
    id: 'ledger',
    index: '03',
    nameKo: '3계층 글로벌 금융 원장 데이터베이스',
    nameEn: '3-Tier Global ACID Financial Ledger',
    zoneTag: 'Zone 3 · 16 Regions Geo-Partitioned',
    latencyLabel: '0.010s L1 Cache Hit',
    summaryKo:
      'Redis Enterprise 초저지연 캐시, CockroachDB 복식부기 ACID 원장, ClickHouse WORM 불변 감사 로그의 3계층 설계로 유저당 월 6.2원의 초저비용 운영과 0원 오차를 달성합니다.',
    summaryEn:
      'Combines Redis Enterprise 10ms cache, CockroachDB double-entry ACID ledger, and ClickHouse WORM audit logs at ₩6.2/user monthly DB cost.',
    nodesKo: ['Redis Enterprise L1 인메모리 캐시 (0.01s)', 'CockroachDB L2 복식부기 ACID · 홈 리전 Leaseholder', 'ClickHouse WORM L3 불변 감사·실시간 집계 원장'],
    nodesEn: ['Redis Enterprise L1 In-Memory Cache (0.01s)', 'CockroachDB L2 Double-Entry ACID Ledger', 'ClickHouse WORM L3 Immutable Audit Store'],
    guaranteeKo: '1원($0.01) 오차 감지 즉시 서킷 브레이커 발동 · 이중지출 원천 차단',
    guaranteeEn: 'Triggers automatic Circuit Breaker on $0.01 ledger variance.',
  },
  {
    id: 'settlement',
    index: '04',
    nameKo: 'Visa 글로벌 BIN · MPC-HSM 금고 · L2 정산',
    nameEn: 'Visa Global BIN, MPC-HSM Vault & L2 Settlement',
    zoneTag: 'Zone 4 · PCI-DSS & FIPS 140-3',
    latencyLabel: '0.780s End-to-End',
    summaryKo:
      'ISO 8583 전용선을 통한 Visa 실시간 승인과 함께, FIPS 140-3 물리 격리 MPC-HSM 금고 및 MEV 보호 프라이빗 RPC로 배치 정산과 SOLARTI 자동 소각을 완결합니다.',
    summaryEn:
      'Finalizes ISO 8583 Visa approval alongside FIPS 140-3 air-gapped MPC-HSM custody and MEV-protected L2 batch settlement with SOLARTI auto-burn.',
    nodesKo: ['Visa 글로벌 BIN · ISO 8583 전용선', 'FIPS 140-3 물리 격리 MPC-HSM 커스터디 금고', 'MEV 보호 L2 RPC · ERC-3643 SRET/SOLARTI 컨트랙트'],
    nodesEn: ['Visa Global BIN Dedicated ISO 8583 Line', 'FIPS 140-3 Air-Gapped MPC-HSM Vault', 'MEV-Protected L2 RPC & ERC-3643 Contracts'],
    guaranteeKo: '슬리피지 0.1% 하드캡 · 48시간 타임락 멀티시그 · 온체인 자동 일시정지 가디언',
    guaranteeEn: '0.1% hard slippage cap, 48h timelock multisig, and 1-block pause guardian.',
  },
];

const SOLTI_MODES: { id: SoltiLoaderMode; ko: string; en: string; descKo: string; descEn: string }[] = [
  {
    id: 'idle',
    ko: '지갑 동기화',
    en: 'Wallet Sync',
    descKo: '실시간 SRET 지분과 월별 임대 배당 수익률을 차분하게 동기화합니다.',
    descEn: 'Calmly synchronizes live SRET property holdings and monthly rental yields.',
  },
  {
    id: 'pay',
    ko: 'Visa 1초 결제',
    en: 'Visa 1-Sec Pay',
    descKo: 'STUSD 부족분 자동 유동화와 0.78초 선승인 파이프라인을 경쾌하게 안내합니다.',
    descEn: 'Guides dynamic STUSD shortfall liquidation through the 0.78s Visa rail.',
  },
  {
    id: 'security',
    ko: 'KCAT 보안 스캔',
    en: 'KCAT Zero-IP',
    descKo: '레이더 빔과 방패 파동으로 0.219초 비가시화 보안 터널 검증을 시각화합니다.',
    descEn: 'Visualizes the 0.219s invisible KCAT tunnel verification with radar sweeps.',
  },
  {
    id: 'success',
    ko: '승인·보존 완료',
    en: 'Approved',
    descKo: '결제 승인과 잔여 SRET 임대 수익권 100% 보존 완료를 반갑게 알려줍니다.',
    descEn: 'Confirms payment approval while preserving 100% of remaining SRET dividend rights.',
  },
];

function ResilientEditorialImage({
  src,
  alt,
  fallbackTitle,
  className = '',
}: {
  src: string;
  alt: string;
  fallbackTitle: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-slate-200 p-6 text-center ${className}`}
      >
        <SolartiqueLogo theme="dark" size="md" showWordmark={false} />
        <p className="mt-3 text-xs font-medium tracking-wide text-slate-300">{fallbackTitle}</p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function HomeServicePage({
  lang,
  activeCustomerName,
  activeCustomerCountry,
  totalSretKrw,
  stusdBalance,
  otOcnAvgSec,
  cumulativeBurnedSolarti,
  pendingBatchCount,
  customerCount,
  circuitBreakerActive,
  blockedThreats,
  onLaunchMode,
  onLaunchMobileTab,
  onLaunchAdminView,
  onStartTour,
  onOpenWhitepaper,
  onOpenIrReport,
  onToggleLang,
}: HomeServicePageProps) {
  const isKo = lang === 'ko';
  const [activeLayerId, setActiveLayerId] = useState<string>('edge');
  const [soltiDemoMode, setSoltiDemoMode] = useState<SoltiLoaderMode>('idle');

  // 기관 도입 / 파일럿 데모 신청 폼 상태 (실제 클라이언트 검증 포함)
  const [orgName, setOrgName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [inquiryTrack, setInquiryTrack] = useState<'visa' | 'rwa' | 'custody'>('visa');
  const [formError, setFormError] = useState<string | null>(null);
  const [formSubmitted, setFormSubmitted] = useState(false);

  const activeLayer = ARCH_LAYERS.find((l) => l.id === activeLayerId) ?? ARCH_LAYERS[0];
  const activeSoltiInfo = SOLTI_MODES.find((m) => m.id === soltiDemoMode) ?? SOLTI_MODES[0];

  const handleInquirySubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedOrg = orgName.trim();
    const trimmedEmail = contactEmail.trim();
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail);

    if (trimmedOrg.length < 2) {
      setFormError(isKo ? '기관 또는 기업명을 2자 이상 입력해 주세요.' : 'Please enter your organization name.');
      return;
    }
    if (!emailOk) {
      setFormError(isKo ? '유효한 업무용 이메일 주소를 입력해 주세요.' : 'Please enter a valid work email address.');
      return;
    }

    setFormError(null);
    setFormSubmitted(true);
  };

  return (
    <div className="w-full overflow-x-clip bg-white text-slate-900">
      {/* =====================================================================
          SECTION 1: COSMIC OBSIDIAN HERO (Celestia × Wormhole 시그니처)
      ===================================================================== */}
      <section className="relative bg-[#060714] text-white overflow-hidden">
        {/* 풀-블리드 궤도 포털 배경 + 가독성 보장 그라데이션 스크림 */}
        <div className="absolute inset-0 pointer-events-none select-none">
          <ResilientEditorialImage
            src={HERO_PORTAL_IMG}
            alt="Global Solartique orbital settlement portal"
            fallbackTitle="Global Solartique Orbital Core"
            className="w-full h-full object-cover object-center lg:object-[72%_50%] opacity-85"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#060714] via-[#060714]/82 to-[#060714]/25"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#060714] via-transparent to-[#060714]/55"
          />
        </div>

        <div className="relative max-w-[1280px] mx-auto px-5 sm:px-8 pt-20 pb-16 lg:pt-28 lg:pb-24">
          <div className="max-w-[820px]">
            {/* 정적 메타데이터: Zero-Pill 원칙 준수 (언박스드 타이포그래피 구분자) */}
            <p className="text-[13px] font-medium tracking-wide text-indigo-300/95 flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <span>Zero-IP Object Network</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span>Dynamic RWA Settlement</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span>Global Visa Rail</span>
            </p>

            <h1
              className="mt-5 font-bold tracking-[-0.03em] leading-[1.16] text-white"
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 'clamp(2.05rem, 4.05vw, 3.75rem)',
              }}
            >
              {isKo ? (
                <>
                  <span className="block sm:whitespace-nowrap">부동산 수익권을 멈추지 않는</span>
                  <span className="block sm:whitespace-nowrap mt-1 text-transparent bg-clip-text bg-gradient-to-r from-indigo-300 via-sky-200 to-amber-200">
                    글로벌 1초 결제 인프라
                  </span>
                </>
              ) : (
                <>
                  <span className="block">The modular 1-second settlement rail</span>
                  <span className="block mt-1 text-transparent bg-clip-text bg-gradient-to-r from-indigo-300 via-sky-200 to-amber-200">
                    for real-world assets.
                  </span>
                </>
              )}
            </h1>

            <p className="mt-6 text-[16px] sm:text-[17.5px] leading-[1.68] text-slate-300 max-w-[58ch]">
              {isKo
                ? 'KCAT Zero-IP 비가시화 보안 터널과 동적 부동산 RWA(SRET) 부분 유동화를 결합했습니다. 전 세계 Visa 가맹점에서 0.78초 만에 결제하면서 남은 지분의 임대 배당 권리는 그대로 유지됩니다.'
                : 'Combining KCAT Zero-IP invisible security tunnels with dynamic real estate RWA partial liquidation. Spend globally across Visa merchants in 0.78s while preserving rental dividend rights on remaining equity.'}
            </p>

            {/* 단일 프라이머리 CTA + 정제된 텍스트 세컨더리 링크 */}
            <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4">
              <button
                type="button"
                onClick={() => onLaunchMode('b2c')}
                className="min-h-[48px] px-7 py-3 rounded-xl bg-white text-slate-950 hover:bg-indigo-50 text-[14.5px] font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
              >
                <span>{isKo ? '라이브 플랫폼 시작하기' : 'Launch Live Platform'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onLaunchAdminView('noc3d')}
                className="text-[14px] font-semibold text-slate-200 hover:text-white inline-flex items-center gap-1.5 border-b border-slate-600 hover:border-white pb-0.5 transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>{isKo ? '3D 관제실 둘러보기' : 'Explore 3D NOC Twin'}</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onOpenWhitepaper}
                className="text-[14px] font-semibold text-slate-300 hover:text-white inline-flex items-center gap-1.5 border-b border-transparent hover:border-slate-400 pb-0.5 transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>{isKo ? '공식 백서 읽기' : 'Read Whitepaper'}</span>
              </button>
            </div>
          </div>

          {/* Wormhole-style 풀와이드 실시간 네트워크 지표 스트립 (히어로 하단 정밀 구분선) */}
          <div className="mt-16 lg:mt-24 pt-8 border-t border-white/12 grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-10">
            <div>
              <div className="text-[28px] sm:text-[34px] font-bold font-mono tabular-nums tracking-tight text-white">
                0.78s
              </div>
              <p className="mt-1 text-[13px] text-slate-400">
                {isKo ? 'Visa 글로벌 선승인 평균 (목표 < 1.0s)' : 'Avg. Visa Global Pre-Auth (< 1.0s SLA)'}
              </p>
            </div>
            <div>
              <div className="text-[28px] sm:text-[34px] font-bold font-mono tabular-nums tracking-tight text-white">
                {otOcnAvgSec.toFixed(3)}s
              </div>
              <p className="mt-1 text-[13px] text-slate-400">
                {isKo ? 'KCAT Zero-IP 검증 · IP 노출 0건' : 'KCAT Zero-IP Verify · 0 Origin IP Exposed'}
              </p>
            </div>
            <div>
              <div className="text-[28px] sm:text-[34px] font-bold font-mono tabular-nums tracking-tight text-white">
                34,280+
              </div>
              <p className="mt-1 text-[13px] text-slate-400">
                {isKo ? '글로벌 1억 명 기준 초당 처리량 (TPS)' : 'Sustained Global Throughput (TPS)'}
              </p>
            </div>
            <div>
              <div className="text-[28px] sm:text-[34px] font-bold font-mono tabular-nums tracking-tight text-amber-300">
                {cumulativeBurnedSolarti.toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </div>
              <p className="mt-1 text-[13px] text-slate-400">
                {isKo ? '수수료 연동 누적 소각 SOLARTI' : 'Cumulative Auto-Burned SOLARTI'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 2: MODULAR SERVICE SUITE (Celestia 비대칭 Bento Grid)
      ===================================================================== */}
      <section id="platform" className="max-w-[1280px] mx-auto px-5 sm:px-8 py-20 lg:py-28">
        <div className="max-w-[680px]">
          <p className="text-[13px] font-semibold text-indigo-600">
            {isKo ? '01. 통합 모듈러 서비스' : '01. Modular Service Suite'}
          </p>
          <h2
            className="mt-2.5 text-[28px] sm:text-[38px] font-bold tracking-[-0.025em] text-slate-950 leading-[1.18]"
            style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
          >
            {isKo
              ? '결제, 실물 자산, 3D 관제까지 하나의 플랫폼에서 즉시 가동합니다.'
              : 'Payments, real-world collateral, and 3D operations in one unified rail.'}
          </h2>
          <p className="mt-3.5 text-[15.5px] leading-relaxed text-slate-600">
            {isKo
              ? '아래 각 모듈은 단순 소개 화면이 아니라 실시간 상태가 서로 동기화되는 라이브 워크스페이스입니다. 원하는 서비스를 선택해 바로 체험하세요.'
              : 'Every module below is a live, synchronized workspace sharing real-time ledger, settlement, and security state.'}
          </p>
        </div>

        {/* 비대칭 12컬럼 Bento 그리드 (7+5 / 5+7) */}
        <div className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Module 01 (col-span-7): B2C 글로벌 Visa 1초 결제 & RWA 지갑 */}
          <article className="lg:col-span-7 rounded-2xl border border-slate-200 bg-[#F8F9FB] p-7 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-4 text-[12.5px] text-slate-500">
                <span>{isKo ? '01 · B2C 모바일 앱 & 5단계 특허 파이프라인' : '01 · B2C Mobile App & 5-Stage Pipeline'}</span>
                <span className="font-mono tabular-nums text-slate-700 font-semibold">
                  {activeCustomerName} · {activeCustomerCountry}
                </span>
              </div>

              <h3
                className="mt-4 text-[22px] sm:text-[26px] font-bold tracking-[-0.02em] text-slate-950"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {isKo ? 'B2C 글로벌 Visa 1초 동적 결제 앱' : 'Global Visa 1-Second Dynamic Mobile App'}
              </h3>

              <p className="mt-3 text-[15px] leading-relaxed text-slate-600 max-w-[54ch]">
                {isKo
                  ? '3초 패스키 생체인증과 Zero-Touch 담보 연결로 STUSD 잔액이 부족해도 결제 순간 필요한 금액만큼만 SRET 부동산 지분을 자동 유동화합니다. ZK 프라이버시 영수증 보관함과 월별 임대 배당 시뮬레이터가 함께 동작합니다.'
                  : 'With 3-second passkey verification and Zero-Touch collateral, only the exact STUSD shortfall is liquidated from SRET real estate equity at checkout, backed by ZK receipt archiving and monthly yield simulation.'}
              </p>

              {/* 라이브 세션 데이터 요약 (언박스드 수평 메트릭) */}
              <div className="mt-7 pt-6 border-t border-slate-200/90 grid grid-cols-3 gap-4">
                <div>
                  <div className="text-[12px] text-slate-500">{isKo ? '활성 보유 SRET' : 'Active SRET'}</div>
                  <div className="mt-1 text-[18px] sm:text-[20px] font-bold font-mono tabular-nums text-slate-950">
                    ₩{(totalSretKrw / 10_000).toLocaleString()}만
                  </div>
                </div>
                <div>
                  <div className="text-[12px] text-slate-500">{isKo ? '결제 대기 STUSD' : 'STUSD Balance'}</div>
                  <div className="mt-1 text-[18px] sm:text-[20px] font-bold font-mono tabular-nums text-slate-950">
                    ${stusdBalance.toFixed(2)}
                  </div>
                </div>
                <div>
                  <div className="text-[12px] text-slate-500">{isKo ? '임대 수익권 보존' : 'Yield Preserved'}</div>
                  <div className="mt-1 text-[18px] sm:text-[20px] font-bold font-mono tabular-nums text-emerald-700">
                    99.4%+
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onLaunchMobileTab('pay')}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-slate-950 text-white hover:bg-slate-800 text-[13.5px] font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Smartphone className="w-4 h-4" />
                <span>{isKo ? 'Visa 1초 결제 실행' : 'Open Visa Checkout'}</span>
              </button>
              <button
                type="button"
                onClick={() => onLaunchMobileTab('market')}
                className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 text-slate-800 hover:bg-white text-[13.5px] font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>{isKo ? 'SRET 마켓 · 배당 시뮬레이터' : 'SRET Market & Yield Sim'}</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
          </article>

          {/* Module 02 (col-span-5): Three.js 관제 3D뷰 & 2D NOC */}
          <article className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white overflow-hidden flex flex-col justify-between">
            <div className="aspect-[16/10] w-full overflow-hidden bg-slate-950">
              <ResilientEditorialImage
                src={ZERO_IP_CORE_IMG}
                alt="KCAT Zero-IP optical security appliance and 3D NOC"
                fallbackTitle="4-Zone 12-Node 3D NOC"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between">
              <div>
                <p className="text-[12.5px] text-slate-500">
                  {isKo ? '02 · Three.js 3D 디지털 트윈 · 9대 심층 방어' : '02 · Three.js 3D Digital Twin · 9-Layer Defense'}
                </p>
                <h3
                  className="mt-2.5 text-[21px] font-bold tracking-[-0.02em] text-slate-950"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {isKo ? '4-Zone 12-Node 3D 관제실' : '4-Zone 12-Node 3D NOC Twin'}
                </h3>
                <p className="mt-2.5 text-[14px] leading-relaxed text-slate-600">
                  {isKo
                    ? '12개 인프라 노드를 하드웨어·소프트웨어 3D 가상 디바이스로 구현하고, 아치형 광케이블 흐름과 DDoS·MEV 방어를 입체 관제합니다.'
                    : 'Inspect 12 procedural HW/SW 3D devices, arched optical conduits, Visa 7-hop trace packets, and live DDoS/MEV shockwave defenses.'}
                </p>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onLaunchAdminView('noc3d')}
                  className="min-h-[42px] px-4 py-2 rounded-xl iridescent-gradient text-white text-[13px] font-semibold inline-flex items-center gap-1.5 hover:opacity-95 transition-opacity whitespace-nowrap cursor-pointer"
                >
                  <Boxes className="w-4 h-4" />
                  <span>{isKo ? '관제 3D뷰 열기' : 'Launch 3D NOC'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onLaunchAdminView('noc')}
                  className="min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Radar className="w-3.5 h-3.5" />
                  <span>{isKo ? '2D 관제' : '2D NOC'}</span>
                </button>
              </div>
            </div>
          </article>

          {/* Module 03 (col-span-5): 기관 신탁 RWA & AMM 유동성 · SOLARTI 소각 */}
          <article className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white overflow-hidden flex flex-col justify-between">
            <div className="aspect-[16/10] w-full overflow-hidden bg-slate-900">
              <ResilientEditorialImage
                src={RWA_TOWER_IMG}
                alt="Prime real estate landmark backing SRET RWA tokens"
                fallbackTitle="Institutional SRET Real Estate Trust"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between">
              <div>
                <p className="text-[12.5px] text-slate-500">
                  {isKo ? '03 · 실물 부동산 신탁 · 멀티스왑 AMM · 자동 소각' : '03 · Real Estate Trust · Multi-Swap AMM · Auto Burn'}
                </p>
                <h3
                  className="mt-2.5 text-[21px] font-bold tracking-[-0.02em] text-slate-950"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {isKo ? '유동성(AMM) · MM · 토큰 소각' : 'AMM Liquidity & SOLARTI Auto-Burn'}
                </h3>
                <p className="mt-2.5 text-[14px] leading-relaxed text-slate-600">
                  {isKo
                    ? '0.1% 미만 슬리피지로 KRW·USD·STUSD를 즉시 스왑하고, 모든 Visa 결제 수수료의 일부를 SOLARTI 바이백 및 온체인 영구 소각으로 직결합니다.'
                    : 'Maintains sub-0.1% slippage across KRW/USD/STUSD liquidity pools while routing Visa checkout fees into automated SOLARTI buyback and permanent burn.'}
                </p>
              </div>

              <div className="mt-6">
                <button
                  type="button"
                  onClick={() => onLaunchAdminView('liquidity')}
                  className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-300 text-slate-900 hover:bg-slate-50 text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Flame className="w-4 h-4 text-indigo-600" />
                  <span>{isKo ? '유동성 · 소각 엔진 열기' : 'Open Liquidity & Burn'}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </article>

          {/* Module 04 (col-span-7): 보안 대사 · 실시간 모니터링 · 글로벌 16개국 고객 DB */}
          <article className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-7 sm:p-8 flex flex-col justify-between">
            <div>
              <p className="text-[12.5px] text-slate-500">
                {isKo ? '04 · 기관 거버넌스 & 글로벌 운영 워크스페이스' : '04 · Institutional Governance & Global Operations'}
              </p>
              <h3
                className="mt-2.5 text-[22px] sm:text-[26px] font-bold tracking-[-0.02em] text-slate-950"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {isKo ? '보안 대사, 텔레메트리, 글로벌 고객 원장' : 'Reconciliation, Telemetry & Global Customer Ledger'}
              </h3>

              {/* 3개 직결 워크스페이스 행 (카드 중첩 없이 깔끔한 헤어라인 구분선) */}
              <div className="mt-6 divide-y divide-slate-200">
                <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-[15px] font-bold text-slate-950">
                      <ShieldCheck className="w-4 h-4 text-indigo-600 shrink-0" />
                      <span>{isKo ? '보안 · 3자 대사 · 멀티시그' : 'Security · 3-Party Reconciliation · Multisig'}</span>
                    </div>
                    <p className="mt-1 text-[13.5px] text-slate-600">
                      {isKo
                        ? `서킷 브레이커 ${circuitBreakerActive ? '경보 발동 중' : '정상 ($0.00 오차)'} · 배치 정산 대기 ${pendingBatchCount}건 · 48h 타임락`
                        : `Circuit Breaker ${circuitBreakerActive ? 'Triggered' : 'Healthy ($0.00 variance)'} · ${pendingBatchCount} pending batch txs`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onLaunchAdminView('security')}
                    className="min-h-[40px] px-4 py-2 rounded-lg text-[13px] font-semibold text-indigo-700 hover:bg-indigo-50 inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>{isKo ? '열기' : 'Open'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-[15px] font-bold text-slate-950">
                      <Activity className="w-4 h-4 text-indigo-600 shrink-0" />
                      <span>{isKo ? '실시간 통합 모니터링 & 8대 특허 헬스체크' : 'Live Telemetry & 8-Module Patent Health'}</span>
                    </div>
                    <p className="mt-1 text-[13.5px] text-slate-600">
                      {isKo
                        ? `Visa 응답 지연 추이 · AI-FDS 300ms 임계선 · 누적 위협 차단 ${blockedThreats.toLocaleString()}건`
                        : `Real-time SLA latency charts · AI-FDS 300ms guard · ${blockedThreats.toLocaleString()} threats blocked`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onLaunchMode('monitor')}
                    className="min-h-[40px] px-4 py-2 rounded-lg text-[13px] font-semibold text-indigo-700 hover:bg-indigo-50 inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>{isKo ? '열기' : 'Open'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-[15px] font-bold text-slate-950">
                      <Users className="w-4 h-4 text-indigo-600 shrink-0" />
                      <span>{isKo ? '글로벌 16개국 고객 DB & B2C 실시간 제어' : 'Global 16-Country Customer DB & B2C Sync'}</span>
                    </div>
                    <p className="mt-1 text-[13.5px] text-slate-600">
                      {isKo
                        ? `글로벌 등록 회원 ${customerCount}명 · ERC-3643 KYC 화이트리스트 · 계정 동결 시 모바일 즉시 차단`
                        : `${customerCount} global accounts · ERC-3643 KYC whitelist · Instant mobile freeze sync`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onLaunchMode('customers')}
                    className="min-h-[40px] px-4 py-2 rounded-lg text-[13px] font-semibold text-indigo-700 hover:bg-indigo-50 inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>{isKo ? '열기' : 'Open'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </article>
        </div>
      </section>

      {/* =====================================================================
          SECTION 3: MODULAR 4-LAYER ARCHITECTURE (Celestia 다크 아키텍처 탐색기)
      ===================================================================== */}
      <section id="architecture" className="bg-[#080B16] text-white py-20 lg:py-28 border-y border-white/10">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-[660px]">
              <p className="text-[13px] font-semibold text-indigo-300">
                {isKo ? '02. 모듈러 4-Zone 아키텍처' : '02. Modular 4-Zone Architecture'}
              </p>
              <h2
                className="mt-2.5 text-[28px] sm:text-[38px] font-bold tracking-[-0.025em] leading-[1.16] text-white"
                style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
              >
                {isKo
                  ? '네 개의 독립 보안 계층이 0.78초 안에 결제를 완결합니다.'
                  : 'Four isolated security zones settling every transaction in 0.78 seconds.'}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => onLaunchAdminView('noc3d')}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/16 border border-white/15 text-white text-[13.5px] font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap self-start lg:self-auto cursor-pointer"
            >
              <Boxes className="w-4 h-4 text-indigo-300" />
              <span>{isKo ? '3D 디지털 트윈에서 전체 계층 보기' : 'Inspect All Zones in 3D NOC'}</span>
            </button>
          </div>

          <div className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* 좌측 4계층 스택 선택 버튼 */}
            <div className="lg:col-span-5 space-y-2.5" role="tablist" aria-label="4-Zone Architecture Layers">
              {ARCH_LAYERS.map((layer) => {
                const selected = layer.id === activeLayer.id;
                return (
                  <button
                    key={layer.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveLayerId(layer.id)}
                    className={`w-full text-left px-5 py-4 rounded-xl border transition-all cursor-pointer ${
                      selected
                        ? 'bg-white/[0.08] border-indigo-400/70 text-white'
                        : 'bg-white/[0.02] border-white/10 text-slate-400 hover:text-slate-200 hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[12px] font-mono tabular-nums text-indigo-300">
                        {layer.index} · {layer.zoneTag}
                      </span>
                      <span className="text-[12px] font-mono tabular-nums text-amber-300/90">
                        {layer.latencyLabel}
                      </span>
                    </div>
                    <p className={`mt-1.5 text-[15.5px] font-bold ${selected ? 'text-white' : 'text-slate-300'}`}>
                      {isKo ? layer.nameKo : layer.nameEn}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* 우측 선택 계층 상세 명세 패널 */}
            <div className="lg:col-span-7 rounded-2xl border border-white/12 bg-white/[0.04] p-7 sm:p-9">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[12.5px] font-mono text-indigo-300">
                <span>LAYER {activeLayer.index} · {activeLayer.zoneTag}</span>
                <span className="text-amber-300">{activeLayer.latencyLabel}</span>
              </div>

              <h3
                className="mt-3 text-[23px] sm:text-[26px] font-bold text-white tracking-[-0.02em]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {isKo ? activeLayer.nameKo : activeLayer.nameEn}
              </h3>

              <p className="mt-3.5 text-[15px] leading-[1.7] text-slate-300">
                {isKo ? activeLayer.summaryKo : activeLayer.summaryEn}
              </p>

              <div className="mt-7 pt-6 border-t border-white/10">
                <p className="text-[12.5px] font-semibold text-slate-400">
                  {isKo ? '구성 하드웨어 · 소프트웨어 노드' : 'Hardware & Software Nodes'}
                </p>
                <ul className="mt-3.5 space-y-2.5">
                  {(isKo ? activeLayer.nodesKo : activeLayer.nodesEn).map((nodeText, idx) => (
                    <li
                      key={nodeText}
                      className="flex items-start gap-3 text-[14.5px] text-slate-100"
                    >
                      <span className="font-mono text-[12px] text-indigo-300 mt-0.5 tabular-nums">
                        0{idx + 1}
                      </span>
                      <span>{nodeText}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-7 pt-6 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-[12px] text-slate-400">{isKo ? '보안 · 성능 보증' : 'Security & SLA Guarantee'}</p>
                  <p className="mt-1 text-[14px] font-semibold text-emerald-300">
                    {isKo ? activeLayer.guaranteeKo : activeLayer.guaranteeEn}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onLaunchAdminView('noc')}
                  className="min-h-[40px] px-4 py-2 rounded-lg bg-white text-slate-950 hover:bg-indigo-50 text-[13px] font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>{isKo ? '관제 시뮬레이션 실행' : 'Run Live Simulation'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 4: BRAND IDENTITY & SOLTI CHARACTER SHOWCASE
      ===================================================================== */}
      <section id="solti" className="bg-[#F8F9FB] py-20 lg:py-28 border-b border-slate-200/80">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
          <div className="max-w-[680px]">
            <p className="text-[13px] font-semibold text-indigo-600">
              {isKo ? '03. 브랜드 아이덴티티 & 솔티(SOLTI) 컴패니언' : '03. Brand System & SOLTI Companion'}
            </p>
            <h2
              className="mt-2.5 text-[28px] sm:text-[38px] font-bold tracking-[-0.025em] text-slate-950 leading-[1.18]"
              style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
            >
              {isKo
                ? '복잡한 금융 인프라를 직관적인 경험으로 번역하는 로고와 캐릭터.'
                : 'A geometric emblem and intelligent companion guiding every transaction.'}
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* 좌측: 고품격 스튜디오 SOLTI 아트워크 */}
            <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white overflow-hidden flex flex-col">
              <div className="aspect-square w-full overflow-hidden bg-slate-100">
                <ResilientEditorialImage
                  src={SOLTI_STUDIO_IMG}
                  alt="SOLTI — Global Solartique minimalist porcelain and gold-halo companion mascot"
                  fallbackTitle="SOLTI Brand Mascot"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <p className="text-[12.5px] text-slate-500">
                    {isKo ? 'SOLTI (솔티) · 플랫폼 공식 마스코트' : 'SOLTI · Official Platform Companion'}
                  </p>
                  <p className="mt-2 text-[14px] leading-relaxed text-slate-600">
                    {isKo
                      ? '매트 포슬린 오브 바디, 황금 태양 헤일로, 다크 옵시디언 바이저로 완성된 솔티는 지갑 동기화·Visa 1초 선승인·KCAT 보안 스캔·Gemini 백서 집필의 모든 순간을 사용자 곁에서 안내합니다.'
                      : 'Crafted with a matte porcelain orb shell, brushed gold solar halo, and dark obsidian visor, SOLTI guides users across wallet sync, Visa 1-second checkout, KCAT security scans, and whitepaper drafting.'}
                  </p>
                </div>
              </div>
            </div>

            {/* 우측: 인터랙티브 라이브 솔티 모션 체험 + 기하학 로고 시스템 */}
            <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-7 sm:p-9 flex flex-col justify-between gap-8">
              {/* 상단: 라이브 인터랙티브 SOLTI 상태 시연 */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3
                      className="text-[19px] font-bold text-slate-950"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      {isKo ? 'SOLTI 실시간 상태 모션 체험' : 'Interactive SOLTI Motion States'}
                    </h3>
                    <p className="text-[13px] text-slate-500 mt-0.5">
                      {isKo ? '상태를 눌러 플랫폼 전 구간에 적용된 솔티 애니메이션을 확인하세요.' : 'Switch states to preview live SOLTI choreography across the platform.'}
                    </p>
                  </div>
                </div>

                {/* 기능적 상태 선택 세그먼트 버튼 */}
                <div className="mt-5 inline-flex flex-wrap items-center gap-1 p-1 bg-[#F4F5F7] rounded-xl">
                  {SOLTI_MODES.map((item) => {
                    const active = soltiDemoMode === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSoltiDemoMode(item.id)}
                        className={`px-3.5 py-2 rounded-lg text-[12.5px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          active
                            ? 'bg-slate-950 text-white shadow-sm'
                            : 'text-slate-600 hover:text-slate-950'
                        }`}
                      >
                        {isKo ? item.ko : item.en}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-6 flex flex-col sm:flex-row items-center gap-6 py-5 px-6 rounded-2xl bg-[#F8F9FB] border border-slate-200/80">
                  <SoltiCharacter mode={soltiDemoMode} size="lg" />
                  <div className="text-center sm:text-left">
                    <p className="text-[12px] font-mono text-indigo-600 font-semibold">
                      SOLTI · {isKo ? activeSoltiInfo.ko : activeSoltiInfo.en}
                    </p>
                    <p className="mt-1.5 text-[15px] font-bold text-slate-950">
                      {isKo ? activeSoltiInfo.descKo : activeSoltiInfo.descEn}
                    </p>
                    <button
                      type="button"
                      onClick={() => onLaunchMobileTab('pay')}
                      className="mt-3 text-[13px] font-semibold text-indigo-700 hover:text-indigo-900 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span>{isKo ? '결제 화면에서 솔티 만나기' : 'See SOLTI in Live Checkout'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* 하단: Global Solartique 기하학 오비탈 로고 시스템 */}
              <div className="pt-7 border-t border-slate-200">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h4
                    className="text-[17px] font-bold text-slate-950"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {isKo ? 'Global Solartique 오비탈 심볼 시스템' : 'Orbital Solar Mark System'}
                  </h4>
                  <span className="text-[12px] text-slate-500">
                    {isKo ? '황금 태양 코어(RWA 가치) · 인디고 궤도 링(Zero-IP 결제망)' : 'Gold Solar Core (RWA) · Indigo Orbit (Zero-IP Rail)'}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="rounded-xl border border-slate-200 bg-white px-5 py-6 flex flex-col items-center justify-center gap-2">
                    <SolartiqueLogo theme="light" size="md" />
                    <span className="text-[11.5px] text-slate-400">Light Canvas Lockup</span>
                  </div>
                  <div className="rounded-xl bg-[#060714] px-5 py-6 flex flex-col items-center justify-center gap-2">
                    <SolartiqueLogo theme="dark" size="md" />
                    <span className="text-[11.5px] text-slate-500">Obsidian Cosmos Lockup</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 5: IR RESOURCES, DEMO TOUR & INSTITUTIONAL INQUIRY
      ===================================================================== */}
      <section id="resources" className="max-w-[1280px] mx-auto px-5 sm:px-8 py-20 lg:py-28">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* 좌측: 투자자 IR 데모 투어 · Gemini 백서 · 핵심 지표 리포트 */}
          <div className="lg:col-span-6 space-y-8">
            <div>
              <p className="text-[13px] font-semibold text-indigo-600">
                {isKo ? '04. 투자자 IR · 공식 백서 · 데모 가이드' : '04. Investor IR, Whitepaper & Guided Tour'}
              </p>
              <h2
                className="mt-2.5 text-[28px] sm:text-[34px] font-bold tracking-[-0.025em] text-slate-950 leading-[1.2]"
                style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
              >
                {isKo
                  ? '실시간 수치로 검증된 백서와 6단계 투자자 투어를 바로 시작하세요.'
                  : 'Verify architecture with live whitepapers and our 6-step investor tour.'}
              </h2>
            </div>

            <div className="divide-y divide-slate-200 border-y border-slate-200">
              <button
                type="button"
                onClick={onStartTour}
                className="w-full py-5 text-left flex items-center justify-between gap-4 group cursor-pointer"
              >
                <div>
                  <div className="flex items-center gap-2 text-[15.5px] font-bold text-slate-950 group-hover:text-indigo-700 transition-colors">
                    <Compass className="w-4 h-4 text-indigo-600" />
                    <span>{isKo ? '6단계 투자자 IR 데모 투어 시작' : 'Start 6-Step Investor Demo Tour'}</span>
                  </div>
                  <p className="mt-1 text-[13.5px] text-slate-600">
                    {isKo
                      ? 'SRET 청약 → Visa 1초 결제 → AI-FDS 고액 차단 → 서킷브레이커 → 고객 DB 실시간 연동까지 단계별 시연'
                      : 'Walk through SRET checkout, AI-FDS Fail-Closed, Circuit Breaker, and live global customer control.'}
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 shrink-0 transition-colors" />
              </button>

              <button
                type="button"
                onClick={onOpenWhitepaper}
                className="w-full py-5 text-left flex items-center justify-between gap-4 group cursor-pointer"
              >
                <div>
                  <div className="flex items-center gap-2 text-[15.5px] font-bold text-slate-950 group-hover:text-indigo-700 transition-colors">
                    <BookOpen className="w-4 h-4 text-indigo-600" />
                    <span>{isKo ? '공식 백서 & 플랫폼 사용설명서 (PDF 인쇄)' : 'Official Whitepaper & Manual (PDF Export)'}</span>
                  </div>
                  <p className="mt-1 text-[13.5px] text-slate-600">
                    {isKo
                      ? '4-Zone 12-Node 아키텍처와 9대 심층 방어 전략이 반영된 최신 공식 백서를 생성하고 A4 PDF로 저장합니다.'
                      : 'Generate and export the latest A4 PDF whitepaper incorporating live telemetry and 9-layer defense.'}
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 shrink-0 transition-colors" />
              </button>

              <button
                type="button"
                onClick={onOpenIrReport}
                className="w-full py-5 text-left flex items-center justify-between gap-4 group cursor-pointer"
              >
                <div>
                  <div className="flex items-center gap-2 text-[15.5px] font-bold text-slate-950 group-hover:text-indigo-700 transition-colors">
                    <FileBarChart2 className="w-4 h-4 text-indigo-600" />
                    <span>{isKo ? 'IR 발표용 핵심 지표 요약 리포트' : 'Executive IR Metrics Brief'}</span>
                  </div>
                  <p className="mt-1 text-[13.5px] text-slate-600">
                    {isKo
                      ? '현재 시연 세션의 결제·소각·보안·유동성 지표를 한 페이지 IR 요약 리포트로 출력·복사합니다.'
                      : 'Export or copy a one-page executive snapshot of live session payments, burns, and security metrics.'}
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 shrink-0 transition-colors" />
              </button>
            </div>
          </div>

          {/* 우측: 기관 파트너십 & 파일럿 도입 문의 폼 */}
          <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-[#F8F9FB] p-7 sm:p-9">
            <h3
              className="text-[21px] font-bold text-slate-950 tracking-[-0.02em]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {isKo ? '기관 파일럿 · 기술 파트너십 문의' : 'Request Institutional Pilot Access'}
            </h3>
            <p className="mt-2 text-[14px] text-slate-600 leading-relaxed">
              {isKo
                ? '카드 발급사, 부동산 신탁사, 글로벌 커스터디 및 기업 결제 레일 연동을 위한 전용 샌드박스 계정을 안내해 드립니다.'
                : 'Connect with our architecture team for Visa BIN rails, SRET real estate trust issuance, or MPC-HSM custody pilots.'}
            </p>

            {formSubmitted ? (
              <div className="mt-7 rounded-xl bg-white border border-emerald-200 p-6 space-y-3">
                <div className="flex items-center gap-2 text-emerald-700 font-bold text-[15px]">
                  <CheckCircle2 className="w-5 h-5" />
                  <span>{isKo ? '파일럿 도입 문의가 정상 접수되었습니다.' : 'Pilot inquiry received.'}</span>
                </div>
                <p className="text-[13.5px] text-slate-600 leading-relaxed">
                  {isKo
                    ? `${orgName} 담당자(${contactEmail})님께 영업일 기준 24시간 이내에 전용 샌드박스 키와 아키텍처 브리핑 일정을 회신드립니다.`
                    : `We have registered ${orgName} (${contactEmail}) and will respond within 24 business hours with sandbox onboarding details.`}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setFormSubmitted(false);
                    setOrgName('');
                    setContactEmail('');
                  }}
                  className="text-[13px] font-semibold text-indigo-700 hover:text-indigo-900 cursor-pointer"
                >
                  {isKo ? '추가 문의 작성하기' : 'Submit another inquiry'}
                </button>
              </div>
            ) : (
              <form onSubmit={handleInquirySubmit} noValidate className="mt-6 space-y-4">
                <div>
                  <label htmlFor="home-org-name" className="block text-[12.5px] font-semibold text-slate-700">
                    {isKo ? '기관 / 기업명' : 'Organization Name'}
                  </label>
                  <input
                    id="home-org-name"
                    type="text"
                    value={orgName}
                    onChange={(e) => setOrgName(e.target.value)}
                    placeholder={isKo ? '예: 한국신탁자산운용 / Global Pay Corp' : 'e.g. Zurich Real Estate Trust'}
                    className="mt-1.5 w-full h-11 px-3.5 rounded-xl bg-white border border-slate-300 text-[14px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100"
                  />
                </div>

                <div>
                  <label htmlFor="home-work-email" className="block text-[12.5px] font-semibold text-slate-700">
                    {isKo ? '업무용 이메일' : 'Work Email'}
                  </label>
                  <input
                    id="home-work-email"
                    type="email"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="name@institution.com"
                    className="mt-1.5 w-full h-11 px-3.5 rounded-xl bg-white border border-slate-300 text-[14px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100"
                  />
                </div>

                <div>
                  <span className="block text-[12.5px] font-semibold text-slate-700">
                    {isKo ? '관심 도입 트랙' : 'Integration Track'}
                  </span>
                  <div className="mt-1.5 grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'visa', ko: 'Visa 1초 레일', en: 'Visa Rail' },
                        { id: 'rwa', ko: 'RWA 신탁 발행', en: 'RWA Trust' },
                        { id: 'custody', ko: 'Zero-IP·관제', en: 'Zero-IP NOC' },
                      ] as const
                    ).map((tr) => (
                      <button
                        key={tr.id}
                        type="button"
                        onClick={() => setInquiryTrack(tr.id)}
                        className={`min-h-[40px] px-2.5 py-2 rounded-xl text-[12.5px] font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                          inquiryTrack === tr.id
                            ? 'bg-slate-950 text-white border-slate-950'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        {isKo ? tr.ko : tr.en}
                      </button>
                    ))}
                  </div>
                </div>

                {formError && (
                  <p role="alert" className="text-[12.5px] font-medium text-rose-600">
                    {formError}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full min-h-[46px] px-5 py-3 rounded-xl bg-slate-950 hover:bg-slate-800 text-white text-[14px] font-bold transition-colors cursor-pointer"
                >
                  {isKo ? '샌드박스 파일럿 브리핑 신청' : 'Request Sandbox Briefing'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 6: QUIET STRUCTURED INSTITUTIONAL FOOTER
      ===================================================================== */}
      <footer className="bg-[#060714] text-slate-400 border-t border-white/10">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-14">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-white/10">
            <div className="md:col-span-5 space-y-4">
              <SolartiqueLogo theme="dark" size="md" />
              <p className="text-[13.5px] leading-relaxed text-slate-400 max-w-[38ch]">
                {isKo
                  ? 'Zero-IP 객체 통신(KCAT OT-OCN)과 동적 부동산 RWA 부분 유동화 기반의 글로벌 1초 Visa 결제 인프라 플랫폼.'
                  : 'Global 1-second Visa settlement infrastructure powered by KCAT Zero-IP networking and dynamic real estate RWA liquidation.'}
              </p>
            </div>

            <div className="md:col-span-2 space-y-2.5 text-[13px]">
              <p className="font-semibold text-white">{isKo ? '서비스 앱' : 'Applications'}</p>
              <ul className="space-y-2">
                <li>
                  <button type="button" onClick={() => onLaunchMobileTab('home')} className="hover:text-white transition-colors cursor-pointer">
                    {isKo ? 'B2C 모바일 홈' : 'B2C Mobile Home'}
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => onLaunchMobileTab('market')} className="hover:text-white transition-colors cursor-pointer">
                    {isKo ? 'SRET 부동산 마켓' : 'SRET RWA Market'}
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => onLaunchMobileTab('pay')} className="hover:text-white transition-colors cursor-pointer">
                    {isKo ? 'Visa 1초 결제' : 'Visa 1-Sec Checkout'}
                  </button>
                </li>
              </ul>
            </div>

            <div className="md:col-span-3 space-y-2.5 text-[13px]">
              <p className="font-semibold text-white">{isKo ? 'B2B · 관제 · 원장' : 'Operations & NOC'}</p>
              <ul className="space-y-2">
                <li>
                  <button type="button" onClick={() => onLaunchAdminView('noc3d')} className="hover:text-white transition-colors cursor-pointer">
                    {isKo ? '관제 3D뷰 (Three.js)' : '3D NOC Digital Twin'}
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => onLaunchAdminView('noc')} className="hover:text-white transition-colors cursor-pointer">
                    {isKo ? '관제 2D (NOC)' : '2D NOC Topology'}
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => onLaunchAdminView('security')} className="hover:text-white transition-colors cursor-pointer">
                    {isKo ? '보안 · 3자 대사 · 멀티시그' : 'Security & Reconciliation'}
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => onLaunchAdminView('liquidity')} className="hover:text-white transition-colors cursor-pointer">
                    {isKo ? 'AMM 유동성 · SOLARTI 소각' : 'AMM Liquidity & Burn'}
                  </button>
                </li>
              </ul>
            </div>

            <div className="md:col-span-2 space-y-2.5 text-[13px]">
              <p className="font-semibold text-white">{isKo ? '데이터 · 문서' : 'Resources'}</p>
              <ul className="space-y-2">
                <li>
                  <button type="button" onClick={() => onLaunchMode('monitor')} className="hover:text-white transition-colors cursor-pointer">
                    {isKo ? '실시간 모니터링' : 'Live Monitoring'}
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => onLaunchMode('customers')} className="hover:text-white transition-colors cursor-pointer">
                    {isKo ? '글로벌 고객 DB' : 'Global Customer DB'}
                  </button>
                </li>
                <li>
                  <button type="button" onClick={onOpenWhitepaper} className="hover:text-white transition-colors cursor-pointer">
                    {isKo ? '공식 백서 · 매뉴얼' : 'Whitepaper & Manual'}
                  </button>
                </li>
                <li>
                  <button type="button" onClick={onOpenIrReport} className="hover:text-white transition-colors cursor-pointer">
                    {isKo ? 'IR 핵심 리포트' : 'Executive IR Brief'}
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[12px] text-slate-500">
            <p>© 2026 Global Solartique (SOLARTI). All rights reserved.</p>
            <div className="flex items-center gap-4">
              <span>Zero-IP Object Network · ERC-3643 RWA · Visa Rail</span>
              <button
                type="button"
                onClick={onToggleLang}
                className="font-mono font-semibold text-slate-300 hover:text-white transition-colors cursor-pointer"
              >
                {isKo ? 'English' : '한국어'}
              </button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
