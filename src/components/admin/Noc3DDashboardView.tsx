/**
 * ============================================================================
 * Global Solartique — 관제3D뷰 (Three.js 기반 4-Zone 12-Node 디지털 트윈 관제)
 * ============================================================================
 * [주요 구성]
 * 1. 상단 3D 관제 헤더: 글로벌 규모 전환('10만 명' | '100만 명' | '1억 명') + 2D 관제 전환
 * 2. 상단 4종 실시간 핵심 KPI 바:
 *    - 실시간 처리량(TPS) · 오토스케일 여유율 · 유저당 월 DB 원가 6.2원
 *    - Visa 선승인 지연시간(0.78s · 목표 < 1.0s)
 *    - KCAT Zero-IP 보안 누적 차단 건수 + IP 노출 0건
 *    - 원장 정합성 & 1원 서킷브레이커
 * 3. 전면 Three.js 3D 뷰포트(Noc3DViewport):
 *    - 12개 노드를 하드웨어(HW) / 소프트웨어(SW) / 하이브리드(HW+SW) 가상 3D 디바이스로 구현
 *    - 14개 아치형 광케이블 튜브, 발광 패킷+꼬리 궤적, 방어 충격파, 계층 분리(Exploded), 카메라 프리셋
 *    - 하단 접이식 컨트롤 독(H 단축키)으로 중앙 3D 시야 무간섭 보장
 * 4. 하단 12-디바이스 빠른 전환 바 + 선택 디바이스 HW/SW 상세 인스펙터 + 다크 관제 이벤트 터미널
 */
import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Boxes,
  CheckCircle2,
  Cpu,
  HardDrive,
  Layers,
  Radar,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  Zap,
} from 'lucide-react';
import {
  INITIAL_NOC_LOGS,
  NOC_NODE_MAP,
  NOC_NODES,
  NOC_SCALES,
  VISA_TRACE_STEPS,
  type NocLogEntry,
  type NocNodeId,
  type NocScale,
  type NocScenario,
} from '../../data/nocTopology';
import type { ZkComplianceReceipt } from '../../types/solartique';
import { DEVICE_3D_META, type DeviceKind } from './noc3d/deviceBuilders';
import { Noc3DViewport } from './noc3d/Noc3DViewport';

interface Noc3DDashboardViewProps {
  circuitBreakerActive: boolean;
  otOcnAvgSec: number;
  activeScenario: NocScenario;
  onScenarioChange: (scenario: NocScenario) => void;
  traceTriggerKey: number;
  lastB2cReceipt: ZkComplianceReceipt | null;
  onSwitchTo2dNoc: () => void;
  onTelemetrySync?: (telemetry: {
    scaleLabel: string;
    blockedThreats: number;
    lastChaosAuditAt: string;
  }) => void;
}

type LogFilter = 'all' | 'payment' | 'security';

function nowTimeString(): string {
  return new Date().toTimeString().slice(0, 8);
}

const KIND_BADGE_STYLES: Record<DeviceKind, string> = {
  HW: 'bg-amber-50 text-amber-800 border-amber-200',
  SW: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'HW+SW': 'bg-violet-50 text-violet-700 border-violet-200',
};

const KIND_SHORT_TAG: Record<DeviceKind, string> = {
  HW: 'HW',
  SW: 'SW',
  'HW+SW': 'HW+SW',
};

export function Noc3DDashboardView({
  circuitBreakerActive,
  otOcnAvgSec,
  activeScenario,
  onScenarioChange,
  traceTriggerKey,
  lastB2cReceipt,
  onSwitchTo2dNoc,
  onTelemetrySync,
}: Noc3DDashboardViewProps) {
  const [scale, setScale] = useState<NocScale>('100m');
  const [isPlaying, setIsPlaying] = useState(true);
  const [selectedNodeId, setSelectedNodeId] = useState<NocNodeId>('kcat-gw');
  const [activeTraceStep, setActiveTraceStep] = useState(0);
  const [tpsJitter, setTpsJitter] = useState(0);
  const [blockedCount, setBlockedCount] = useState(14829);
  const [logs, setLogs] = useState<NocLogEntry[]>(INITIAL_NOC_LOGS);
  const [logFilter, setLogFilter] = useState<LogFilter>('all');

  const scaleSpec = NOC_SCALES[scale];
  const selectedNode = NOC_NODE_MAP[selectedNodeId];
  const selectedMeta = DEVICE_3D_META[selectedNodeId];

  // 실시간 TPS 지터 및 규모·시나리오 기반 텔레메트리 계산
  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      const span = Math.max(8, Math.round(scaleSpec.baseTps * 0.032));
      setTpsJitter(Math.round((Math.random() - 0.45) * span));
      if (activeScenario === 'normal') {
        setBlockedCount((prev) => prev + (Math.random() > 0.65 ? 1 : 0));
      } else if (activeScenario === 'oracle_mev_defense') {
        setBlockedCount((prev) => prev + Math.floor(Math.random() * 2) + 1);
      }
    }, 1500);
    return () => window.clearInterval(timer);
  }, [isPlaying, scaleSpec.baseTps, activeScenario]);

  // 상위 앱(백서 등)과 텔레메트리 동기화
  useEffect(() => {
    if (!onTelemetrySync) return;
    onTelemetrySync({
      scaleLabel: scaleSpec.label,
      blockedThreats: blockedCount,
      lastChaosAuditAt: nowTimeString(),
    });
  }, [scaleSpec.label, blockedCount, onTelemetrySync]);

  // 시나리오 변경 시 실시간 3D 관제 로그 생성
  useEffect(() => {
    if (!isPlaying) return;
    const intervalMs =
      activeScenario === 'ddos_defense' || activeScenario === 'oracle_mev_defense'
        ? 1700
        : activeScenario === 'autoscale_surge'
          ? 2000
          : 2600;

    const timer = window.setInterval(() => {
      const ts = nowTimeString();
      const id = `noc3d-log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      let entry: NocLogEntry;

      if (activeScenario === 'ddos_defense') {
        const samples: Omit<NocLogEntry, 'id' | 'timestamp'>[] = [
          {
            category: 'security',
            level: 'BLOCK',
            nodeTag: 'WAF·DDoS',
            message: 'L7 SYN/HTTP Flood 3D 엣지 방어막에서 즉시 차단 · ZONE 2~4 무영향',
          },
          {
            category: 'security',
            level: 'BLOCK',
            nodeTag: 'KCAT-GW',
            message: 'Zero-IP 비가시화 터널 외부 포트 스캔 드롭 · 원점 IP 노출 0건 유지',
          },
          {
            category: 'payment',
            level: 'INFO',
            nodeTag: 'VISA-ENG',
            message: '격리 결제 레일 정상 통과 · Visa 선승인 0.78s SLA 유지',
          },
        ];
        entry = { id, timestamp: ts, ...samples[Math.floor(Math.random() * samples.length)] };
      } else if (activeScenario === 'autoscale_surge') {
        const samples: Omit<NocLogEntry, 'id' | 'timestamp'>[] = [
          {
            category: 'payment',
            level: 'SCALE',
            nodeTag: 'VISA-ENG',
            message: `트래픽 ×2.4 폭주 감지 · K8s 오토스케일 워커 파드 동적 증설 완료 (0.86s 방어)`,
          },
          {
            category: 'payment',
            level: 'SCALE',
            nodeTag: 'REDIS-L1',
            message: 'Redis Enterprise 메모리 샤드 자동 확장 · 0.012s 캐시 적중률 99.94%',
          },
          {
            category: 'payment',
            level: 'INFO',
            nodeTag: 'COCKROACH',
            message: 'Geo-Partitioned ACID 커밋 분산 처리 정상 · 복식부기 0원 오차',
          },
        ];
        entry = { id, timestamp: ts, ...samples[Math.floor(Math.random() * samples.length)] };
      } else if (activeScenario === 'oracle_mev_defense') {
        const samples: Omit<NocLogEntry, 'id' | 'timestamp'>[] = [
          {
            category: 'security',
            level: 'BLOCK',
            nodeTag: 'L2-RPC',
            message: 'Flashbots Protect 프라이빗 RPC 적용 · 샌드위치 MEV 봇 트랜잭션 차단',
          },
          {
            category: 'security',
            level: 'WARN',
            nodeTag: 'AI-FDS',
            message: '다중 오라클 중앙값 2% 이탈 탐지 + 분할결제 Velocity Cap 자동 개입',
          },
          {
            category: 'security',
            level: 'INFO',
            nodeTag: 'MPC-HSM',
            message: 'FIPS 140-3 물리 격리 금고 3-of-5 임계 서명 무결성 검증 완료',
          },
        ];
        entry = { id, timestamp: ts, ...samples[Math.floor(Math.random() * samples.length)] };
      } else if (activeScenario === 'visa_trace') {
        const step = VISA_TRACE_STEPS[activeTraceStep] ?? VISA_TRACE_STEPS[0];
        entry = {
          id,
          timestamp: ts,
          category: 'payment',
          level: 'INFO',
          nodeTag: `STEP ${step.step}/7`,
          message: `${step.title} (${step.hopSec.toFixed(3)}s · 누적 ${step.cumulativeSec.toFixed(2)}s)`,
        };
      } else {
        const samples: Omit<NocLogEntry, 'id' | 'timestamp'>[] = [
          {
            category: 'payment',
            level: 'INFO',
            nodeTag: 'VISA-BIN',
            message: 'ISO 8583 전용선 선승인 완료 · 0.78s (SRET 수익권 100% 유지)',
          },
          {
            category: 'security',
            level: 'INFO',
            nodeTag: 'KCAT-GW',
            message: `OT-OCN 동적 비가시화 터널 키 회전 완료 (${otOcnAvgSec.toFixed(3)}s)`,
          },
          {
            category: 'payment',
            level: 'INFO',
            nodeTag: 'CLICKHOUSE',
            message: 'WORM 불변 감사 원장 스트림 동기화 · 3자 대사 오차 $0.00 확인',
          },
        ];
        entry = { id, timestamp: ts, ...samples[Math.floor(Math.random() * samples.length)] };
      }

      setLogs((prev) => [entry, ...prev].slice(0, 32));
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [activeScenario, isPlaying, activeTraceStep, otOcnAvgSec]);

  const handleDdosBlockedIncrement = useCallback((count: number) => {
    setBlockedCount((prev) => prev + count);
  }, []);

  // 규모 및 시나리오에 따른 KPI 수치 계산
  const isSurge = activeScenario === 'autoscale_surge';
  const currentTps = Math.max(
    120,
    Math.round(scaleSpec.baseTps * (isSurge ? 2.4 : 1) + tpsJitter),
  );
  const effectiveHeadroom = isSurge
    ? Math.max(38, scaleSpec.headroomPct - 18)
    : scaleSpec.headroomPct;
  const effectiveVisaLatency = isSurge
    ? 0.86
    : activeScenario === 'oracle_mev_defense'
      ? 0.81
      : 0.78;
  const activePodsCount = isSurge
    ? Math.round(scaleSpec.activePods * 2.35)
    : scaleSpec.activePods;

  // 선택된 3D 디바이스 실시간 CPU / 응답지연 계산
  const scaleCpuBonus = scale === '100m' ? 14 : scale === '1m' ? 6 : 0;
  const scenarioCpuDelta =
    activeScenario === 'autoscale_surge' && selectedNode.autoScalable
      ? 22
      : activeScenario === 'ddos_defense' &&
          (selectedNode.id === 'waf-ddos' || selectedNode.id === 'kcat-gw')
        ? 26
        : activeScenario === 'oracle_mev_defense' &&
            (selectedNode.id === 'l2-rpc' ||
              selectedNode.id === 'ai-fds' ||
              selectedNode.id === 'cockroach')
          ? 18
          : 0;
  const liveCpuPct = Math.min(94, selectedNode.baseCpuPct + scaleCpuBonus + scenarioCpuDelta);
  const liveLatencyMs = Number(
    (
      selectedNode.baseLatencyMs *
      (activeScenario === 'autoscale_surge'
        ? 1.12
        : activeScenario === 'ddos_defense' && selectedNode.zone === 1
          ? 1.15
          : 1)
    ).toFixed(selectedNode.baseLatencyMs < 20 ? 1 : 0),
  );

  const filteredLogs = logs.filter((entry) =>
    logFilter === 'all' ? true : entry.category === logFilter,
  );
  const currentTraceStepSpec = VISA_TRACE_STEPS[activeTraceStep] ?? VISA_TRACE_STEPS[0];

  return (
    <div className="space-y-5">
      {/* 1. 상단 3D 관제 헤더 + 글로벌 규모 토글 + 2D 관제 전환 */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="w-8 h-8 rounded-xl iridescent-gradient text-white flex items-center justify-center shadow-sm">
              <Boxes className="w-4 h-4" />
            </div>
            <h2 className="text-[20px] sm:text-[22px] font-extrabold tracking-tight text-slate-900">
              관제3D뷰 · 4-Zone 12-Node 3D 디지털 트윈
            </h2>
            <span className="text-[11px] font-bold tracking-wide text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-md border border-indigo-200/80">
              Three.js WebGL · HW/SW 가상 디바이스
            </span>
          </div>
          <p className="text-[12.5px] text-slate-500 mt-1">
            12개 인프라 노드를 물리 하드웨어 어플라이언스(HW)와 소프트웨어 클러스터(SW) 3D 장비로 구현하고, 아치형 광케이블 데이터 흐름을 실시간 추적합니다.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* 글로벌 규모 전환 */}
          <div
            role="group"
            aria-label="글로벌 사용자 규모 전환"
            className="inline-flex items-center bg-[#F4F5F7] p-1 rounded-xl border border-slate-200/80"
          >
            {(['100k', '1m', '100m'] as NocScale[]).map((sc) => {
              const active = scale === sc;
              return (
                <button
                  key={sc}
                  type="button"
                  onClick={() => setScale(sc)}
                  className={`px-3 py-1.5 rounded-lg text-[12px] font-bold transition-all cursor-pointer ${
                    active
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {NOC_SCALES[sc].label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onSwitchTo2dNoc}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[12px] font-bold bg-[#F4F5F7] text-slate-700 hover:bg-slate-200/80 border border-slate-200/80 transition-colors cursor-pointer"
          >
            <Radar className="w-3.5 h-3.5 text-indigo-600" />
            2D 관제 (NOC)로 보기
          </button>
        </div>
      </div>

      {/* 2. 상단 4종 실시간 KPI 바 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        {/* KPI 1: 실시간 TPS */}
        <div className="bg-[#F4F5F7] rounded-[20px] p-4 border border-slate-200/70">
          <div className="flex items-center justify-between text-[11.5px] font-semibold text-slate-500">
            <span>실시간 처리량 (TPS)</span>
            <Activity className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-[24px] font-extrabold font-mono tabular-nums text-slate-900">
              {currentTps.toLocaleString()}
            </span>
            <span className="text-[11.5px] font-bold text-indigo-600">
              {isSurge ? '×2.4 오토스케일' : 'TPS'}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1.5 tabular-nums">
            여유율 <strong className="text-slate-800">{effectiveHeadroom}%</strong> · 파드{' '}
            <strong className="text-slate-800">{activePodsCount}</strong> · 월 DB{' '}
            <strong className="text-emerald-700">{scaleSpec.dbCostPerUserKrw}원</strong>/명
          </p>
        </div>

        {/* KPI 2: Visa 선승인 지연 */}
        <div className="bg-[#F4F5F7] rounded-[20px] p-4 border border-slate-200/70">
          <div className="flex items-center justify-between text-[11.5px] font-semibold text-slate-500">
            <span>Visa 선승인 지연시간</span>
            <Zap className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-[24px] font-extrabold font-mono tabular-nums text-slate-900">
              {effectiveVisaLatency.toFixed(2)}s
            </span>
            <span className="text-[11.5px] font-bold text-emerald-700">목표 &lt; 1.0s</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1.5 font-mono tabular-nums">
            Redis 0.01s · FDS 0.15s · KCAT {otOcnAvgSec.toFixed(3)}s
          </p>
        </div>

        {/* KPI 3: KCAT Zero-IP 보안 */}
        <div className="bg-[#F4F5F7] rounded-[20px] p-4 border border-slate-200/70">
          <div className="flex items-center justify-between text-[11.5px] font-semibold text-slate-500">
            <span>KCAT Zero-IP 보안 방어</span>
            <ShieldCheck className="w-4 h-4 text-violet-600" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-[24px] font-extrabold font-mono tabular-nums text-slate-900">
              {blockedCount.toLocaleString()}
            </span>
            <span className="text-[11.5px] font-bold text-rose-600">누적 차단</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1.5">
            외부 원점 <strong className="text-emerald-700">IP 노출 0건</strong> · 9대 심층 방어 활성
          </p>
        </div>

        {/* KPI 4: 원장 정합성 & 서킷브레이커 */}
        <div
          className={`rounded-[20px] p-4 border ${
            circuitBreakerActive
              ? 'bg-rose-50 border-rose-200'
              : 'bg-[#F4F5F7] border-slate-200/70'
          }`}
        >
          <div className="flex items-center justify-between text-[11.5px] font-semibold text-slate-500">
            <span>원장 정합성 &amp; 서킷브레이커</span>
            {circuitBreakerActive ? (
              <ShieldAlert className="w-4 h-4 text-rose-600" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            )}
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span
              className={`text-[21px] font-extrabold tracking-tight ${
                circuitBreakerActive ? 'text-rose-700' : 'text-slate-900'
              }`}
            >
              {circuitBreakerActive ? '1원 오차 · 정지' : '0원 오차'}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1.5">
            {circuitBreakerActive
              ? '신규 발행·출금 자동 차단(Fail-Closed) 중'
              : `복식부기 ACID 정상 · ${scaleSpec.regionsLabel}`}
          </p>
        </div>
      </div>

      {/* Visa 1초 결제 7단계 실시간 추적 배너 (visa_trace 활성화 시) */}
      {activeScenario === 'visa_trace' && (
        <div className="bg-amber-50/90 border border-amber-200 rounded-[20px] p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-600" />
              <span className="text-[13px] font-extrabold text-slate-900">
                3D 골드 패킷 실시간 추적 · STEP {currentTraceStepSpec.step}/7 —{' '}
                {currentTraceStepSpec.title}
              </span>
            </div>
            <div className="flex items-center gap-3 text-[12px] font-mono tabular-nums">
              <span className="text-amber-800 font-bold">
                구간 +{currentTraceStepSpec.hopSec.toFixed(3)}s
              </span>
              <span className="text-slate-900 font-extrabold">
                누적 {currentTraceStepSpec.cumulativeSec.toFixed(2)}s / 0.78s
              </span>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {VISA_TRACE_STEPS.map((st, idx) => {
              const reached = idx <= activeTraceStep;
              const isCurrent = idx === activeTraceStep;
              return (
                <div
                  key={st.step}
                  className={`rounded-lg px-2 py-1.5 text-[10.5px] font-bold transition-colors border ${
                    isCurrent
                      ? 'bg-amber-500 text-white border-amber-600'
                      : reached
                        ? 'bg-amber-100 text-amber-900 border-amber-200'
                        : 'bg-white/80 text-slate-400 border-amber-100'
                  }`}
                >
                  <div className="truncate">
                    {st.step}. {st.shortLabel}
                  </div>
                  <div className="font-mono tabular-nums text-[10px] opacity-85">
                    {st.cumulativeSec.toFixed(2)}s
                  </div>
                </div>
              );
            })}
          </div>

          {lastB2cReceipt && (
            <p className="text-[11.5px] text-amber-900/90">
              최근 B2C 연동 결제: <strong>{lastB2cReceipt.merchantName}</strong> (
              <span className="font-mono tabular-nums">
                ${lastB2cReceipt.usdEquivalent.toFixed(2)}
              </span>
              , 승인번호 <span className="font-mono">{lastB2cReceipt.approvalCode}</span>) — SRET
              임대 수익권 {lastB2cReceipt.preservedDividendRatioPct.toFixed(1)}% 보존
            </p>
          )}
        </div>
      )}

      {/* 3. 메인 Three.js 3D 디지털 트윈 뷰포트 (전면 무간섭 시야 + 하단 접이식 독) */}
      <Noc3DViewport
        scenario={activeScenario}
        onScenarioChange={onScenarioChange}
        isPlaying={isPlaying}
        onTogglePlaying={() => setIsPlaying((prev) => !prev)}
        selectedNodeId={selectedNodeId}
        onSelectNode={setSelectedNodeId}
        traceTriggerKey={traceTriggerKey}
        activeTraceStep={activeTraceStep}
        onTraceStepChange={setActiveTraceStep}
        onDdosBlockedIncrement={handleDdosBlockedIncrement}
      />

      {/* 4. 12개 3D HW/SW 가상 디바이스 빠른 선택 리본 */}
      <div className="bg-[#F4F5F7] rounded-[22px] p-4 border border-slate-200/70 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-indigo-600" />
            <h3 className="text-[13.5px] font-extrabold text-slate-900">
              12-Node 3D 하드웨어 · 소프트웨어 디바이스 디렉토리
            </h3>
          </div>
          <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-500">
            <span>
              <strong className="text-amber-700">HW</strong> 전용 어플라이언스·HSM·단말
            </span>
            <span>·</span>
            <span>
              <strong className="text-indigo-700">SW</strong> K8s·DB·RPC 클러스터
            </span>
            <span>·</span>
            <span>
              <strong className="text-violet-700">HW+SW</strong> GPU·인메모리 하이브리드
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-2">
          {NOC_NODES.map((node) => {
            const meta = DEVICE_3D_META[node.id];
            const isSelected = selectedNodeId === node.id;
            return (
              <button
                key={node.id}
                type="button"
                onClick={() => setSelectedNodeId(node.id)}
                className={`text-left rounded-xl px-3 py-2.5 transition-all cursor-pointer border ${
                  isSelected
                    ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                    : 'bg-white text-slate-800 border-slate-200/80 hover:border-indigo-300'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={`text-[11px] font-extrabold ${
                      isSelected ? 'text-indigo-300' : 'text-slate-500'
                    }`}
                  >
                    {node.indexLabel} Z{node.zone}
                  </span>
                  <span
                    className={`text-[9.5px] font-bold px-1.5 py-0.5 rounded border ${
                      isSelected
                        ? 'bg-white/15 text-white border-white/20'
                        : KIND_BADGE_STYLES[meta.kind]
                    }`}
                  >
                    {KIND_SHORT_TAG[meta.kind]}
                  </span>
                </div>
                <p className="text-[12px] font-bold mt-1 truncate">{node.name}</p>
                <p
                  className={`text-[10px] truncate mt-0.5 ${
                    isSelected ? 'text-slate-300' : 'text-slate-500'
                  }`}
                >
                  {meta.deviceFormFactor}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* 5. 하단 2단 패널: 좌측 선택 3D 디바이스 HW/SW 인스펙터 + 우측 실시간 다크 관제 터미널 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* 좌측: 3D 디바이스 상세 인스펙터 */}
        <section className="lg:col-span-7 bg-[#F4F5F7] rounded-[24px] p-5 border border-slate-200/70 flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[11px] font-extrabold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-200">
                    ZONE {selectedNode.zone} · {selectedNode.zoneTitle}
                  </span>
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-md border ${KIND_BADGE_STYLES[selectedMeta.kind]}`}
                  >
                    {selectedMeta.kindLabel}
                  </span>
                </div>
                <h3 className="text-[18px] font-extrabold text-slate-900 mt-1.5">
                  {selectedNode.indexLabel} {selectedNode.name}
                </h3>
                <p className="text-[12px] font-semibold text-indigo-700 mt-0.5">
                  3D 모델 폼팩터: {selectedMeta.deviceFormFactor}
                </p>
              </div>

              <div className="text-right font-mono tabular-nums">
                <div className="text-[11px] text-slate-500">핵심 지표</div>
                <div className="text-[13px] font-extrabold text-slate-900 mt-0.5">
                  {selectedNode.metricBadge}
                </div>
              </div>
            </div>

            <p className="text-[12.5px] leading-relaxed text-slate-700 bg-white rounded-2xl p-3.5 border border-slate-200/70">
              {selectedNode.roleSummary}
            </p>

            {/* 실시간 CPU & 응답지연 게이지 */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-white rounded-2xl p-3.5 border border-slate-200/70">
                <div className="flex items-center justify-between text-[11.5px]">
                  <span className="font-semibold text-slate-500 flex items-center gap-1.5">
                    <Cpu className="w-3.5 h-3.5 text-indigo-600" />
                    실시간 부하 (CPU / TPU)
                  </span>
                  <span className="font-mono tabular-nums font-extrabold text-slate-900">
                    {liveCpuPct}%
                  </span>
                </div>
                <div className="mt-2 h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      liveCpuPct > 80
                        ? 'bg-rose-500'
                        : liveCpuPct > 62
                          ? 'bg-amber-500'
                          : 'bg-indigo-600'
                    }`}
                    style={{ width: `${liveCpuPct}%` }}
                  />
                </div>
              </div>

              <div className="bg-white rounded-2xl p-3.5 border border-slate-200/70">
                <div className="flex items-center justify-between text-[11.5px]">
                  <span className="font-semibold text-slate-500 flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-emerald-600" />
                    노드 처리 지연 (Latency)
                  </span>
                  <span className="font-mono tabular-nums font-extrabold text-slate-900">
                    {liveLatencyMs} ms
                  </span>
                </div>
                <div className="mt-2 h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                    style={{ width: `${Math.min(100, Math.max(8, (liveLatencyMs / 250) * 100))}%` }}
                  />
                </div>
              </div>
            </div>

            {/* HW / SW / Failover 3단 명세 */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[11.5px]">
              <div className="bg-white rounded-2xl p-3.5 border border-slate-200/70 space-y-1">
                <div className="font-extrabold text-amber-800 flex items-center gap-1.5">
                  <HardDrive className="w-3.5 h-3.5" />
                  하드웨어 (HW) 구성
                </div>
                <p className="text-slate-600 leading-relaxed">{selectedNode.hwSpec}</p>
              </div>
              <div className="bg-white rounded-2xl p-3.5 border border-slate-200/70 space-y-1">
                <div className="font-extrabold text-indigo-700 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5" />
                  소프트웨어 (SW) 스택
                </div>
                <p className="text-slate-600 leading-relaxed">{selectedNode.swStack}</p>
              </div>
              <div className="bg-white rounded-2xl p-3.5 border border-slate-200/70 space-y-1">
                <div className="font-extrabold text-emerald-700 flex items-center gap-1.5">
                  <RefreshCw className="w-3.5 h-3.5" />
                  장애 대응 (Failover)
                </div>
                <p className="text-slate-600 leading-relaxed">{selectedNode.failoverStrategy}</p>
              </div>
            </div>
          </div>
        </section>

        {/* 우측: 실시간 다크 슬레이트(#0F172A) 관제 이벤트 스트림 */}
        <section className="lg:col-span-5 bg-[#0F172A] text-slate-100 rounded-[24px] p-4 sm:p-5 flex flex-col border border-slate-800">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <Terminal className="w-4 h-4 text-indigo-400" />
              <h3 className="text-[13px] font-extrabold tracking-tight text-white">
                실시간 3D 관제 이벤트 스트림
              </h3>
            </div>
            <div className="inline-flex items-center bg-slate-800/90 p-0.5 rounded-lg">
              {(
                [
                  { id: 'all', label: '전체' },
                  { id: 'payment', label: '결제' },
                  { id: 'security', label: '보안' },
                ] as { id: LogFilter; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setLogFilter(tab.id)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                    logFilter === tab.id
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-3 flex-1 max-h-[300px] overflow-y-auto space-y-2 pr-1 font-mono text-[11.5px]">
            {filteredLogs.map((item) => {
              const levelStyle =
                item.level === 'BLOCK'
                  ? 'text-rose-400 bg-rose-950/80 border-rose-800/70'
                  : item.level === 'WARN'
                    ? 'text-amber-300 bg-amber-950/70 border-amber-800/70'
                    : item.level === 'SCALE'
                      ? 'text-violet-300 bg-violet-950/70 border-violet-800/70'
                      : 'text-emerald-300 bg-emerald-950/60 border-emerald-800/60';
              return (
                <div
                  key={item.id}
                  className="rounded-xl bg-slate-900/90 border border-slate-800/90 px-3 py-2 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2 text-[10.5px]">
                    <div className="flex items-center gap-1.5">
                      <span className={`px-1.5 py-0.5 rounded border font-bold ${levelStyle}`}>
                        {item.level}
                      </span>
                      <span className="text-indigo-300 font-bold">[{item.nodeTag}]</span>
                    </div>
                    <span className="text-slate-500 tabular-nums">{item.timestamp}</span>
                  </div>
                  <p className="text-slate-200 leading-snug font-sans text-[11.5px]">
                    {item.message}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
