/**
 * ============================================================================
 * Global Solartique — 글로벌 결제·보안 통합 관제(NOC) 메인 대시보드 뷰
 * ============================================================================
 * [구성 요소]
 * 1. 상단 제어 바: 글로벌 규모 전환('10만 명' | '100만 명' | '1억 명') + 애니메이션 일시정지/재생
 * 2. 실시간 KPI 4종: TPS/오토스케일 여유율/DB 원가(6.2원), Visa 선승인(0.78s), KCAT Zero-IP 차단 건수,
 *    복식부기 ACID 원장 정합성 & 1원 서킷브레이커
 * 3. 5가지 인터랙티브 시나리오 버튼:
 *    ① 정상 글로벌 운영 ② Visa 1초 결제 7단계 추적 ③ DDoS·침입 방어
 *    ④ 트래픽 폭주 오토스케일(×2.4) ⑤ 오라클·분할결제·MEV 심층 방어
 * 4. 4-Zone 12-Node 실시간 SVG 토폴로지 + 우측 노드 상세 인스펙터 & 다크 터미널
 * 5. 하단 9대 심층 방어(Defense-in-Depth) 보안 보강 매트릭스 & 어드민 2인 교차 승인(Four-Eyes)
 */
import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Lock,
  Pause,
  Play,
  Radar,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
  Zap,
} from 'lucide-react';
import {
  INITIAL_NOC_LOGS,
  NOC_SCALES,
  VISA_TRACE_STEPS,
  type NocLogEntry,
  type NocNodeId,
  type NocScale,
  type NocScenario,
} from '../../data/nocTopology';
import type { ZkComplianceReceipt } from '../../types/solartique';
import { NocNodeInspector } from './NocNodeInspector';
import { NocSecurityHardeningPanel } from './NocSecurityHardeningPanel';
import { NocTopologySvg } from './NocTopologySvg';

interface NocDashboardViewProps {
  circuitBreakerActive: boolean;
  otOcnAvgSec: number;
  activeScenario: NocScenario;
  onScenarioChange: (scenario: NocScenario) => void;
  traceTriggerKey: number;
  lastB2cReceipt: ZkComplianceReceipt | null;
  fourEyesVerified: boolean;
  onFourEyesChange: (verified: boolean) => void;
  onTelemetrySync?: (telemetry: {
    scaleLabel: string;
    blockedThreats: number;
    lastChaosAuditAt: string;
  }) => void;
}

function nowTimeString(): string {
  return new Date().toTimeString().slice(0, 8);
}

const SCENARIO_BUTTONS: {
  id: NocScenario;
  num: string;
  title: string;
  desc: string;
  icon: typeof Activity;
  activeClass: string;
}[] = [
  {
    id: 'normal',
    num: '1',
    title: '정상 글로벌 운영',
    desc: '결제·원장·정산 패킷 전 구간 순환',
    icon: Activity,
    activeClass: 'bg-indigo-600 text-white shadow-[0_10px_22px_-10px_rgba(99,102,241,0.65)]',
  },
  {
    id: 'visa_trace',
    num: '2',
    title: 'Visa 1초 결제 추적',
    desc: '단일 골드 패킷 7단계 추적 (0.78s)',
    icon: Zap,
    activeClass: 'bg-amber-500 text-white shadow-[0_10px_22px_-10px_rgba(245,158,11,0.65)]',
  },
  {
    id: 'ddos_defense',
    num: '3',
    title: 'DDoS · 해킹 침입 방어',
    desc: 'ZONE 1 WAF·KCAT 즉시 소멸',
    icon: ShieldAlert,
    activeClass: 'bg-rose-600 text-white shadow-[0_10px_22px_-10px_rgba(225,29,72,0.65)]',
  },
  {
    id: 'autoscale_surge',
    num: '4',
    title: '트래픽 폭주 오토스케일',
    desc: 'TPS ×2.4 폭증 · 0.86s SLA 방어',
    icon: TrendingUp,
    activeClass: 'bg-violet-600 text-white shadow-[0_10px_22px_-10px_rgba(139,92,246,0.65)]',
  },
  {
    id: 'oracle_mev_defense',
    num: '5',
    title: '오라클·분할·MEV 방어',
    desc: '±2% CB · Velocity Cap · 0.1% Revert',
    icon: Lock,
    activeClass: 'bg-emerald-600 text-white shadow-[0_10px_22px_-10px_rgba(16,185,129,0.65)]',
  },
];

export function NocDashboardView({
  circuitBreakerActive,
  otOcnAvgSec,
  activeScenario,
  onScenarioChange,
  traceTriggerKey,
  lastB2cReceipt,
  fourEyesVerified,
  onFourEyesChange,
  onTelemetrySync,
}: NocDashboardViewProps) {
  const [scale, setScale] = useState<NocScale>('100m');
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [selectedNodeId, setSelectedNodeId] = useState<NocNodeId>('kcat-gw');
  const [activeTraceStep, setActiveTraceStep] = useState<number>(0);
  const [liveTpsJitter, setLiveTpsJitter] = useState<number>(0);
  const [blockedThreats, setBlockedThreats] = useState<number>(128_492);
  const [lastChaosAuditAt, setLastChaosAuditAt] = useState<string>('09:12:04');
  const [logs, setLogs] = useState<NocLogEntry[]>(INITIAL_NOC_LOGS);

  const scaleSpec = NOC_SCALES[scale];
  const surgeMultiplier = activeScenario === 'autoscale_surge' ? 2.4 : 1;
  const displayedTps = Math.round(scaleSpec.baseTps * surgeMultiplier + liveTpsJitter);
  const displayedHeadroom =
    activeScenario === 'autoscale_surge'
      ? Math.max(42, scaleSpec.headroomPct - 16)
      : scaleSpec.headroomPct;
  const displayedLatencySec = activeScenario === 'autoscale_surge' ? 0.86 : 0.78;

  // 상위 앱(백서 생성 컨텍스트)과 실시간 NOC 방어 지표를 동기화
  useEffect(() => {
    onTelemetrySync?.({
      scaleLabel: scaleSpec.label,
      blockedThreats,
      lastChaosAuditAt,
    });
  }, [scaleSpec.label, blockedThreats, lastChaosAuditAt, onTelemetrySync]);

  const pushLog = useCallback(
    (
      category: 'payment' | 'security',
      level: NocLogEntry['level'],
      nodeTag: string,
      message: string,
    ) => {
      setLogs((prev) => [
        {
          id: `NOC-${Date.now()}-${Math.floor(Math.random() * 999)}`,
          timestamp: nowTimeString(),
          category,
          level,
          nodeTag,
          message,
        },
        ...prev.slice(0, 34),
      ]);
    },
    [],
  );

  // 실시간 TPS 변동 및 5가지 시나리오별 터미널 관제 로그 스트리밍
  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      const jitterRange = Math.max(12, Math.round(scaleSpec.baseTps * 0.025));
      setLiveTpsJitter(Math.round((Math.random() - 0.5) * jitterRange));

      if (activeScenario === 'normal') {
        const isSec = Math.random() > 0.62;
        if (isSec) {
          pushLog(
            'security',
            'INFO',
            'KCAT-GW',
            `Zero-IP OT-OCN heartbeat OK · ${otOcnAvgSec.toFixed(3)}s · DPoP & App Attest verified`,
          );
        } else {
          pushLog(
            'payment',
            'INFO',
            'VISA-ENG',
            `Global batch stream ${displayedTps.toLocaleString('en-US')} TPS · Home-Region Leaseholder & ACID OK`,
          );
        }
      } else if (activeScenario === 'ddos_defense') {
        const dropped = Math.floor(420 + Math.random() * 880);
        pushLog(
          'security',
          'BLOCK',
          Math.random() > 0.45 ? 'WAF-L7' : 'KCAT-GW',
          `Mitigated ${dropped} malformed L7/SYN attack packets at ZONE 1 · ZONE 2~4 unaffected (0.78s)`,
        );
      } else if (activeScenario === 'autoscale_surge') {
        const nextPods = Math.round(scaleSpec.activePods * 2.4);
        pushLog(
          'payment',
          'SCALE',
          'K8S-HPA',
          `Traffic ×2.4 surge (${displayedTps.toLocaleString('en-US')} TPS) · Scaled Visa/Redis/CRDB to ${nextPods.toLocaleString('en-US')} pods (0.86s SLA defended)`,
        );
      } else if (activeScenario === 'oracle_mev_defense') {
        const roll = Math.random();
        if (roll < 0.34) {
          pushLog(
            'security',
            'BLOCK',
            'ORACLE-CB',
            'Rejected +3.8% outlier oracle tick · 3-of-5 Median consensus locked & ±2% Price CB held stable',
          );
        } else if (roll < 0.67) {
          pushLog(
            'security',
            'BLOCK',
            'FDS-VELOC',
            'Blocked split-payment smurfing burst (6 tx/10s) via Fallback Velocity Cap ($200/3m) · GPU queue isolated',
          );
        } else {
          pushLog(
            'security',
            'BLOCK',
            'MEV-GUARD',
            'Reverted sandwich MEV attempt (>0.10% slippage) on Flashbots Private RPC · 1-Block Pause Guardian armed',
          );
        }
      }
    }, 2200);

    return () => window.clearInterval(timer);
  }, [activeScenario, displayedTps, isPlaying, otOcnAvgSec, pushLog, scaleSpec.activePods, scaleSpec.baseTps]);

  // B2C에서 추적 요청 또는 시나리오 전환 시 자동 노드 포커스 & 로그 기록
  useEffect(() => {
    if (activeScenario === 'visa_trace') {
      setSelectedNodeId('visa-engine');
      setIsPlaying(true);
      const txBanner = lastB2cReceipt
        ? `${lastB2cReceipt.txId} (${lastB2cReceipt.merchantName} · $${lastB2cReceipt.usdEquivalent.toFixed(2)})`
        : 'Global Visa Sample TX ($120.00)';
      pushLog(
        'payment',
        'INFO',
        'TRACE-7',
        `Started 7-step Visa 1-sec packet trace for ${txBanner}`,
      );
    } else if (activeScenario === 'ddos_defense') {
      setSelectedNodeId('kcat-gw');
      pushLog(
        'security',
        'BLOCK',
        'WAF+KCAT',
        'DDoS simulation engaged: L7 WAF & KCAT Zero-IP blocking hostile traffic at ZONE 1 perimeter',
      );
    } else if (activeScenario === 'autoscale_surge') {
      setSelectedNodeId('visa-engine');
      pushLog(
        'payment',
        'SCALE',
        'K8S-HPA',
        `Autoscaling triggered: Visa Engine, Redis L1 & CockroachDB expanded ×2.4 (target < 1.0s)`,
      );
    } else if (activeScenario === 'oracle_mev_defense') {
      setSelectedNodeId('redis');
      pushLog(
        'security',
        'BLOCK',
        'DEF-02/03/05',
        'Deep Defense active: Multi-Oracle ±2% CB · AI-FDS Fallback Velocity Cap · MEV 0.1% Hard-Cap Revert armed',
      );
    }
  }, [activeScenario, traceTriggerKey, lastB2cReceipt, pushLog]);

  const handleTraceStepChange = useCallback(
    (stepIdx: number) => {
      setActiveTraceStep(stepIdx);
      const spec = VISA_TRACE_STEPS[stepIdx];
      if (spec) {
        setSelectedNodeId(spec.to);
        pushLog(
          spec.step <= 3 ? 'security' : 'payment',
          'INFO',
          `STEP-${spec.step}`,
          `${spec.title} (+${spec.hopSec}s · 누적 ${spec.cumulativeSec.toFixed(2)}s)`,
        );
      }
    },
    [pushLog],
  );

  const handleDdosBlockedIncrement = useCallback((count: number) => {
    setBlockedThreats((prev) => prev + count);
  }, []);

  const currentTraceSpec = VISA_TRACE_STEPS[activeTraceStep] ?? VISA_TRACE_STEPS[0];

  return (
    <div className="space-y-6">
      {/* 1. 상단 타이틀 + 규모 전환 토글('10만 명'|'100만 명'|'1억 명') + 일시정지/다시재생 */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
        <div>
          <p className="text-[12.5px] font-medium text-slate-500">
            Global Solartique Network Operations Center · 4-Zone 12-Node 실시간 인프라 관제
          </p>
          <h1 className="text-[24px] sm:text-[27px] font-bold tracking-[-0.025em] text-slate-950 mt-1 flex items-center gap-2">
            <Radar className="w-6 h-6 text-indigo-600 shrink-0" />
            <span>글로벌 결제·보안 통합 관제 (NOC)</span>
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {/* 규모 전환 세그먼트 토글 */}
          <div
            role="group"
            aria-label="글로벌 사용자 규모 전환"
            className="flex items-center p-1 bg-[#F4F5F7] rounded-xl text-[12px] font-semibold"
          >
            {(['100k', '1m', '100m'] as NocScale[]).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setScale(s)}
                className={`px-3 py-1.5 rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                  scale === s
                    ? 'bg-white text-slate-950 shadow-[0_1px_3px_rgba(15,23,42,0.08)]'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {NOC_SCALES[s].label}
              </button>
            ))}
          </div>

          {/* 애니메이션 일시정지 / 다시재생 */}
          <button
            type="button"
            onClick={() => setIsPlaying((prev) => !prev)}
            className={`min-h-[38px] px-3.5 rounded-xl text-[12px] font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
              isPlaying
                ? 'bg-slate-950 text-white hover:bg-slate-800'
                : 'iridescent-gradient text-white hover:opacity-95'
            }`}
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isPlaying ? '일시정지' : '다시재생'}</span>
          </button>
        </div>
      </div>

      {/* 상단 4개 실시간 KPI 카드 */}
      <section aria-label="NOC 핵심 실시간 지표" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        {/* KPI 1: 실시간 처리량(TPS) */}
        <div className="bg-[#F4F5F7] rounded-[22px] p-4.5 space-y-1.5">
          <div className="flex items-center justify-between text-[11.5px] text-slate-500">
            <span className="font-semibold">실시간 처리량 (TPS)</span>
            <span className="font-mono font-bold text-indigo-600">{scaleSpec.label}</span>
          </div>
          <p className="text-[24px] font-bold text-slate-950 font-mono tabular-nums leading-tight">
            {displayedTps.toLocaleString('en-US')}
            <span className="text-[12.5px] font-medium text-slate-500 ml-1">TPS</span>
          </p>
          <p className="text-[11.5px] text-slate-600 tabular-nums">
            오토스케일 여유율 <strong className="text-emerald-700">{displayedHeadroom}%</strong> · 월 DB 원가{' '}
            <strong className="text-slate-900">{scaleSpec.dbCostPerUserKrw}원/유저</strong>
          </p>
        </div>

        {/* KPI 2: Visa 선승인 지연시간 */}
        <div className="bg-[#F4F5F7] rounded-[22px] p-4.5 space-y-1.5">
          <div className="flex items-center justify-between text-[11.5px] text-slate-500">
            <span className="font-semibold">Visa 선승인 지연시간</span>
            <span className="font-mono font-bold text-emerald-700">목표 &lt; 1.0s</span>
          </div>
          <p
            className={`text-[24px] font-bold font-mono tabular-nums leading-tight ${
              activeScenario === 'autoscale_surge' ? 'text-violet-700' : 'iridescent-text'
            }`}
          >
            {displayedLatencySec.toFixed(2)}s
          </p>
          <p className="text-[11px] font-mono text-slate-600 tabular-nums">
            Redis 0.01s · FDS 0.15s · KCAT {otOcnAvgSec.toFixed(3)}s
          </p>
        </div>

        {/* KPI 3: KCAT Zero-IP 보안 */}
        <div className="bg-[#F4F5F7] rounded-[22px] p-4.5 space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-[11.5px] text-slate-500">
            <span className="font-semibold">KCAT Zero-IP 보안</span>
            <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-mono text-[10.5px] font-bold whitespace-nowrap">
              IP 노출 0건
            </span>
          </div>
          <p className="text-[24px] font-bold text-slate-950 font-mono tabular-nums leading-tight">
            {blockedThreats.toLocaleString('en-US')}
            <span className="text-[12px] font-medium text-slate-500 ml-1">건 차단</span>
          </p>
          <p
            className={`text-[11.5px] font-medium ${
              activeScenario === 'ddos_defense' ? 'text-rose-600 font-semibold' : 'text-slate-600'
            }`}
          >
            {activeScenario === 'ddos_defense'
              ? 'ZONE 1 공격 패킷 실시간 격리·소멸 중'
              : 'HW 전용 보안 어플라이언스 정상 가동'}
          </p>
        </div>

        {/* KPI 4: 원장 정합성 & 서킷브레이커 */}
        <div className="bg-[#F4F5F7] rounded-[22px] p-4.5 space-y-1.5">
          <div className="flex items-center justify-between text-[11.5px] text-slate-500">
            <span className="font-semibold">원장 정합성 &amp; 서킷브레이커</span>
            {circuitBreakerActive ? (
              <ShieldAlert className="w-4 h-4 text-rose-600" />
            ) : (
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
            )}
          </div>
          <p
            className={`text-[21px] font-bold tabular-nums leading-tight ${
              circuitBreakerActive ? 'text-rose-600' : 'text-emerald-700'
            }`}
          >
            {circuitBreakerActive ? '-$0.01 경보 발동' : '0원 오차'}
          </p>
          <p className="text-[11.5px] text-slate-600">
            {circuitBreakerActive
              ? '1원 서킷브레이커 작동 (출금·발행 잠금)'
              : '복식부기 ACID 정상 · 3자 대사 일치'}
          </p>
        </div>
      </section>

      {/* 2. 5가지 인터랙티브 시나리오 시뮬레이션 버튼 */}
      <section aria-label="NOC 시나리오 시뮬레이션" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
        {SCENARIO_BUTTONS.map((btn) => {
          const Icon = btn.icon;
          const active = activeScenario === btn.id;
          return (
            <button
              key={btn.id}
              type="button"
              onClick={() => onScenarioChange(btn.id)}
              className={`text-left rounded-2xl px-3.5 py-3.5 transition-all cursor-pointer flex items-start gap-2.5 ${
                active
                  ? btn.activeClass
                  : 'bg-[#F4F5F7] text-slate-800 hover:bg-slate-200/75'
              }`}
            >
              <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${active ? 'text-white' : 'text-indigo-600'}`} />
              <div className="min-w-0">
                <p className="text-[12.5px] font-bold leading-snug">
                  {btn.num}) {btn.title}
                </p>
                <p className={`text-[11px] mt-0.5 leading-snug ${active ? 'text-white/85' : 'text-slate-500'}`}>
                  {btn.desc}
                </p>
              </div>
            </button>
          );
        })}
      </section>

      {/* 시나리오 특화 상단 실시간 진행 배너 */}
      {activeScenario === 'visa_trace' && (
        <div className="bg-amber-50 border border-amber-200/80 rounded-[22px] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-600 shrink-0" />
              <p className="text-[13.5px] font-bold text-slate-950">
                Visa 1초 결제 7단계 실시간 패킷 추적
                {lastB2cReceipt && (
                  <span className="ml-2 font-mono text-[12px] text-amber-800">
                    ({lastB2cReceipt.txId} · {lastB2cReceipt.merchantName} · $
                    {lastB2cReceipt.usdEquivalent.toFixed(2)})
                  </span>
                )}
              </p>
            </div>
            <span className="font-mono tabular-nums text-[12.5px] font-bold text-amber-700">
              단계 {currentTraceSpec.step}/7 · 누적 {currentTraceSpec.cumulativeSec.toFixed(2)}s / 0.78s
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-1.5">
            {VISA_TRACE_STEPS.map((st, idx) => {
              const isCurrent = idx === activeTraceStep;
              const isPassed = idx < activeTraceStep;
              return (
                <div
                  key={st.step}
                  className={`rounded-xl px-2.5 py-2 text-[11px] transition-all ${
                    isCurrent
                      ? 'bg-amber-500 text-white shadow-sm'
                      : isPassed
                        ? 'bg-white text-emerald-700'
                        : 'bg-white/60 text-slate-500'
                  }`}
                >
                  <div className="flex items-center justify-between font-mono font-bold">
                    <span>S{st.step}</span>
                    <span>+{st.hopSec}s</span>
                  </div>
                  <p className="font-semibold truncate mt-0.5">{st.shortLabel}</p>
                </div>
              );
            })}
          </div>

          <p className="text-[12px] text-amber-950/90 font-medium">{currentTraceSpec.detail}</p>
        </div>
      )}

      {activeScenario === 'ddos_defense' && (
        <div className="bg-rose-50 border border-rose-200 rounded-[22px] px-4 py-3.5 flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
          <div className="flex items-center gap-2 text-rose-800 font-bold">
            <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
            <span>
              ZONE 1 침입 방어 가동: WAF(L7) · KCAT Zero-IP GW에서 악성 패킷 100% 차단·소멸 중
            </span>
          </div>
          <span className="text-emerald-700 font-semibold inline-flex items-center gap-1">
            <CheckCircle2 className="w-4 h-4" />
            내부 ZONE 2~4 정상 결제 무영향 (0.78s 유지)
          </span>
        </div>
      )}

      {activeScenario === 'autoscale_surge' && (
        <div className="bg-violet-50 border border-violet-200 rounded-[22px] px-4 py-3.5 flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
          <div className="flex items-center gap-2 text-violet-900 font-bold">
            <TrendingUp className="w-4 h-4 text-violet-600 shrink-0" />
            <span>
              글로벌 트래픽 ×2.4 급증 감지 → K8s Visa 엔진 · Redis L1 · CockroachDB 자동 확장 완료
            </span>
          </div>
          <span className="font-mono font-bold text-indigo-700 tabular-nums">
            지연시간 0.86s (&lt; 1.0s SLA 방어)
          </span>
        </div>
      )}

      {activeScenario === 'oracle_mev_defense' && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-[22px] px-4 py-3.5 flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
          <div className="flex items-center gap-2 text-emerald-950 font-bold">
            <Lock className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              심층 방어 가동: 다중 오라클 3-of-5 ±2% CB · AI-FDS 분할결제 Velocity Cap · MEV 0.1% 슬리피지 하드캡 &amp; 1블록 Pause 가디언
            </span>
          </div>
          <span className="font-mono font-bold text-violet-700">
            DEF-02 · DEF-03 · DEF-05 ACTIVE
          </span>
        </div>
      )}

      {/* 3 & 4. 좌측 메인 4-Zone 12-Node SVG 토폴로지 + 우측 노드 인스펙터 & 터미널 */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-8">
          <NocTopologySvg
            scenario={activeScenario}
            isPlaying={isPlaying}
            selectedNodeId={selectedNodeId}
            onSelectNode={setSelectedNodeId}
            traceTriggerKey={traceTriggerKey}
            activeTraceStep={activeTraceStep}
            onTraceStepChange={handleTraceStepChange}
            onDdosBlockedIncrement={handleDdosBlockedIncrement}
          />
        </div>

        <div className="xl:col-span-4">
          <NocNodeInspector
            selectedNodeId={selectedNodeId}
            scale={scale}
            scenario={activeScenario}
            logs={logs}
          />
        </div>
      </div>

      {/* 5. 9대 심층 방어(Defense-in-Depth) 보안 보강 매트릭스 & 어드민 2인 교차 승인 */}
      <NocSecurityHardeningPanel
        selectedNodeId={selectedNodeId}
        onFocusNode={setSelectedNodeId}
        onPushLog={pushLog}
        fourEyesVerified={fourEyesVerified}
        onFourEyesChange={onFourEyesChange}
        onChaosAuditComplete={setLastChaosAuditAt}
      />
    </div>
  );
}
