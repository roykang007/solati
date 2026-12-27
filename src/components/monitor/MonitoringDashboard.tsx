import { useMemo, useState } from 'react';
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Pause,
  Play,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { SOLARTI_COIN_IMG } from '../../data/initialState';
import type {
  AsyncAuditItem,
  BatchSettlementTx,
  MonitorEvent,
  MonitorEventCategory,
  MultisigRequest,
  RwaProperty,
  TelemetryPoint,
} from '../../types/solartique';
import { SoltiLoader } from '../SoltiLoader';

interface MonitoringDashboardProps {
  telemetry: TelemetryPoint[];
  events: MonitorEvent[];
  isStreaming: boolean;
  onToggleStreaming: () => void;
  circuitBreakerActive: boolean;
  otOcnAvgSec: number;
  properties: RwaProperty[];
  pendingBatchTxs: BatchSettlementTx[];
  asyncAudits: AsyncAuditItem[];
  multisigRequests: MultisigRequest[];
  cumulativeBurnedSolarti: number;
  pendingBuybackUsd: number;
  fdsStats: {
    normalCount: number;
    fallbackCount: number;
    blockedCount: number;
    avgScore: number;
  };
  onJumpToB2cPay: () => void;
  onJumpToAdminSecurity: () => void;
  onJumpToAdminLiquidity: () => void;
  onRecordHealthCheckEvent: (summary: string) => void;
}

type TimeRange = '1m' | '1h' | '24h';

interface SubsystemCheck {
  id: string;
  name: string;
  category: string;
  status: 'healthy' | 'warning' | 'critical';
  latencyMs: number;
  metric: string;
  lastChecked: string;
}

export function MonitoringDashboard({
  telemetry,
  events,
  isStreaming,
  onToggleStreaming,
  circuitBreakerActive,
  otOcnAvgSec,
  properties,
  pendingBatchTxs,
  asyncAudits,
  multisigRequests,
  cumulativeBurnedSolarti,
  pendingBuybackUsd,
  fdsStats,
  onJumpToB2cPay,
  onJumpToAdminSecurity,
  onJumpToAdminLiquidity,
  onRecordHealthCheckEvent,
}: MonitoringDashboardProps) {
  const [timeRange, setTimeRange] = useState<TimeRange>('1m');
  const [eventFilter, setEventFilter] = useState<'all' | MonitorEventCategory>('all');
  const [checkFilter, setCheckFilter] = useState<'all' | 'issues'>('all');
  const [runningHealthCheck, setRunningHealthCheck] = useState(false);
  const [lastCheckTime, setLastCheckTime] = useState('방금 전');
  const [recheckedId, setRecheckedId] = useState<string | null>(null);
  const [coinImgError, setCoinImgError] = useState(false);

  const latestPoint = telemetry[telemetry.length - 1];
  const queuedAuditCount = asyncAudits.filter((a) => a.status === 'queued').length;
  const waitingMultisigCount = multisigRequests.filter((m) => m.status === 'awaiting_sig').length;
  const totalSretKrw = properties.reduce((acc, p) => acc + p.myHoldingKrw, 0);
  const initialTotalSretKrw = properties.reduce((acc, p) => acc + p.initialHoldingKrw, 0);
  const preservedPct =
    initialTotalSretKrw > 0 ? Math.min(100, (totalSretKrw / initialTotalSretKrw) * 100) : 100;

  // 시간 범위에 따라 표시되는 차트 데이터 스케일링
  const chartData = useMemo(() => {
    if (timeRange === '1m') return telemetry;
    return telemetry.map((pt, idx) => {
      const offsetLabel =
        timeRange === '1h'
          ? `${String(14).padStart(2, '0')}:${String(Math.max(0, 59 - (telemetry.length - 1 - idx) * 5)).padStart(2, '0')}`
          : `${String((idx * 2) % 24).padStart(2, '0')}:00`;
      const scale = timeRange === '24h' ? 1.04 : 1.01;
      return {
        ...pt,
        time: offsetLabel,
        stusdVolumeUsd: Math.round(pt.stusdVolumeUsd * (timeRange === '24h' ? 12 : 3)),
        sretLiquidatedUsd: Math.round(pt.sretLiquidatedUsd * (timeRange === '24h' ? 12 : 3)),
        totalLatencyMs: Math.round(pt.totalLatencyMs * scale),
      };
    });
  }, [telemetry, timeRange]);

  const fdsDistributionData = useMemo(
    () => [
      {
        name: '정상 AI 승인',
        count: fdsStats.normalCount,
        fill: '#6366F1',
      },
      {
        name: '소액 Fallback 우회',
        count: fdsStats.fallbackCount,
        fill: '#F59E0B',
      },
      {
        name: '고액 Fail-Closed 차단',
        count: fdsStats.blockedCount,
        fill: '#DC2626',
      },
    ],
    [fdsStats],
  );

  // 8대 핵심 특허·인프라 실시간 헬스체크 목록
  const subsystemChecks: SubsystemCheck[] = useMemo(
    () => [
      {
        id: 'kcat-zero-ip',
        name: 'KCAT Zero-IP (OT-OCN) 격벽 통신',
        category: '네트워크 보안',
        status: 'healthy',
        latencyMs: Math.round(otOcnAvgSec * 1000),
        metric: '외부 IP 노출 0건 · 터널 정상',
        lastChecked: lastCheckTime,
      },
      {
        id: 'reconciliation-cb',
        name: '3자 자동 대사 & 1원 서킷 브레이커',
        category: '원장 무결성',
        status: circuitBreakerActive ? 'critical' : 'healthy',
        latencyMs: 14,
        metric: circuitBreakerActive ? '오차 -$0.01 감지 · 발행/출금 정지' : '온체인·DB·은행 오차 $0.00 일치',
        lastChecked: lastCheckTime,
      },
      {
        id: 'ai-fds-cluster',
        name: 'AI-FDS 이상거래 탐지 & Fallback 엔진',
        category: '리스크 관제',
        status: queuedAuditCount > 0 ? 'warning' : 'healthy',
        latencyMs: latestPoint?.aiFdsMs ?? 148,
        metric:
          queuedAuditCount > 0
            ? `사후 감사 대기 ${queuedAuditCount}건 · 위험점수 ${fdsStats.avgScore.toFixed(1)}점`
            : `추론 < 300ms · 평균 위험점수 ${fdsStats.avgScore.toFixed(1)}점`,
        lastChecked: lastCheckTime,
      },
      {
        id: 'sret-collateral',
        name: 'SRET 동적 부분 유동화 & 배당 보존 엔진',
        category: 'RWA 담보',
        status: 'healthy',
        latencyMs: 136,
        metric: `배당 권리 ${preservedPct.toFixed(1)}% 보존 · Zero-Touch 연동`,
        lastChecked: lastCheckTime,
      },
      {
        id: 'pg-idempotency',
        name: 'PostgreSQL 행 잠금 & 멱등성 키 검증',
        category: '트랜잭션 DB',
        status: 'healthy',
        latencyMs: 96,
        metric: '이중 결제 0건 · 데드락 0건',
        lastChecked: lastCheckTime,
      },
      {
        id: 'erc3643-zk',
        name: 'ERC-3643 KYC & ZK-Compliance 증명 노드',
        category: '규제 컴플라이언스',
        status: 'healthy',
        latencyMs: 42,
        metric: 'ZK-SNARK Valid · 연간 한도 실시간 검증',
        lastChecked: lastCheckTime,
      },
      {
        id: 'cold-multisig',
        name: '콜드월렛 20:80 격리 & 3-of-5 멀티시그',
        category: '수탁 거버넌스',
        status: waitingMultisigCount > 0 ? 'warning' : 'healthy',
        latencyMs: 28,
        metric: `콜드월렛 82% · 서명 대기 ${waitingMultisigCount}건`,
        lastChecked: lastCheckTime,
      },
      {
        id: 'amm-batch-burn',
        name: '24h AMM · 배치 정산 · SOLARTI 소각 파이프',
        category: '유동성·정산',
        status: 'healthy',
        latencyMs: 64,
        metric: `슬리피지 ${(latestPoint?.ammSlippagePct ?? 0.04).toFixed(2)}% · 배치 대기 ${pendingBatchTxs.length}건`,
        lastChecked: lastCheckTime,
      },
    ],
    [
      circuitBreakerActive,
      fdsStats.avgScore,
      lastCheckTime,
      latestPoint?.aiFdsMs,
      latestPoint?.ammSlippagePct,
      otOcnAvgSec,
      pendingBatchTxs.length,
      preservedPct,
      queuedAuditCount,
      waitingMultisigCount,
    ],
  );

  const visibleChecks =
    checkFilter === 'issues'
      ? subsystemChecks.filter((c) => c.status !== 'healthy')
      : subsystemChecks;

  const filteredEvents =
    eventFilter === 'all' ? events : events.filter((e) => e.category === eventFilter);

  const totalExecutions = fdsStats.normalCount + fdsStats.fallbackCount + fdsStats.blockedCount;
  const approvalRatePct =
    totalExecutions > 0
      ? (((fdsStats.normalCount + fdsStats.fallbackCount) / totalExecutions) * 100).toFixed(2)
      : '99.94';

  const handleRunFullHealthCheck = () => {
    if (runningHealthCheck) return;
    setRunningHealthCheck(true);
    window.setTimeout(() => {
      const now = new Date().toTimeString().slice(0, 8);
      setLastCheckTime(now);
      setRunningHealthCheck(false);
      const issueCount = subsystemChecks.filter((c) => c.status !== 'healthy').length;
      onRecordHealthCheckEvent(
        issueCount === 0
          ? '8대 핵심 특허·인프라 일괄 헬스체크 통과 (이상 0건)'
          : `8대 핵심 모듈 일괄 점검 완료 (주의·경보 ${issueCount}건 확인 필요)`,
      );
    }, 1350);
  };

  const handleSingleRecheck = (check: SubsystemCheck) => {
    setRecheckedId(check.id);
    window.setTimeout(() => {
      setLastCheckTime(new Date().toTimeString().slice(0, 8));
      setRecheckedId(null);
    }, 350);
  };

  return (
    <main className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* 상단 타이틀 & 실시간 스트림 제어 바 */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-[12.5px] font-medium text-slate-500">
            Zero-IP(OT-OCN) · 동적 RWA 유동화 · AI-FDS · 3자 대사 · SOLARTI 소각 통합 관제
          </p>
          <h1 className="text-[24px] sm:text-[28px] font-bold tracking-[-0.025em] text-slate-950 mt-1">
            실시간 통합 모니터링 시스템
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* 시간 범위 세그먼트 */}
          <div className="flex items-center p-1 bg-[#F4F5F7] rounded-xl text-[12px] font-semibold">
            {(
              [
                { id: '1m', label: '실시간 (1분)' },
                { id: '1h', label: '1시간' },
                { id: '24h', label: '24시간' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTimeRange(opt.id)}
                className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  timeRange === opt.id
                    ? 'bg-white text-slate-950 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* 실시간 수집 일시정지 / 재개 */}
          <button
            type="button"
            onClick={onToggleStreaming}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#F4F5F7] hover:bg-slate-200/70 text-slate-800 text-[12.5px] font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
          >
            {isStreaming ? (
              <>
                <Pause className="w-3.5 h-3.5 text-indigo-600" />
                <span>실시간 수집 중 (일시정지)</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 text-slate-600" />
                <span>수집 일시정지됨 (재개)</span>
              </>
            )}
          </button>

          {/* 긴급 일괄 헬스체크 */}
          <button
            type="button"
            disabled={runningHealthCheck}
            onClick={handleRunFullHealthCheck}
            className="min-h-[40px] px-4 py-2 rounded-xl iridescent-gradient text-white text-[12.5px] font-semibold flex items-center gap-1.5 hover:opacity-95 active:scale-[0.98] disabled:opacity-60 transition-all whitespace-nowrap cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${runningHealthCheck ? 'animate-spin' : ''}`} />
            <span>{runningHealthCheck ? '8대 모듈 점검 중...' : '전체 헬스체크 실행'}</span>
          </button>
        </div>
      </div>

      {/* 솔티(SOLTI) KCAT Zero-IP 8대 모듈 보안 스캔 애니메이션 */}
      {runningHealthCheck && (
        <SoltiLoader
          mode="security"
          label="KCAT Zero-IP 비가시화 보안 터널 및 8대 핵심 모듈 일괄 스캔 중 (0.219s)"
          sublabel="3자 원장 대사, AI-FDS, SRET 부분 유동화, 3-of-5 멀티시그 무결성을 검증하고 있습니다."
          className="bg-[#F4F5F7] shadow-none"
        />
      )}

      {/* 서킷 브레이커 연동 경보 (발동 중일 때 최상단 즉시 표시) */}
      {circuitBreakerActive && (
        <div className="bg-red-600 text-white rounded-[22px] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertOctagon className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <p className="text-[14.5px] font-bold">
                3자 원장 대사 오차(-$0.01) 감지 — 서킷 브레이커 발동 중
              </p>
              <p className="text-[12.5px] text-red-100 mt-0.5">
                신규 토큰 발행, SRET 동적 유동화 및 멀티시그 출금이 자동 잠금 상태입니다. 어드민 관제에서 정합성을 복구하세요.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onJumpToAdminSecurity}
            className="px-4 py-2 rounded-xl bg-white text-red-700 text-[12.5px] font-bold hover:bg-red-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-center"
          >
            어드민에서 복구 →
          </button>
        </div>
      )}

      {/* 상단 실시간 텔레메트리 KPI 4개 */}
      <section aria-label="실시간 핵심 텔레메트리" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-[#F4F5F7] rounded-[22px] p-5 space-y-1.5">
          <div className="flex items-center justify-between text-[12px] text-slate-500">
            <span className="font-medium">Visa 총 응답 / OT-OCN</span>
            <span className="font-mono text-indigo-600 font-semibold">SLA &lt; 1,000ms</span>
          </div>
          <p className="text-[26px] font-bold text-slate-950 font-mono tabular-nums leading-tight">
            {latestPoint?.totalLatencyMs ?? 800}
            <span className="text-[13px] font-medium text-slate-500 ml-1">ms</span>
            <span className="text-[14px] font-semibold text-indigo-600 ml-2">
              / {Math.round(otOcnAvgSec * 1000)}ms
            </span>
          </p>
          <p className="text-[12px] text-emerald-700 font-medium">외부 IP 노출 0건 유지</p>
        </div>

        <div className="bg-[#F4F5F7] rounded-[22px] p-5 space-y-1.5">
          <div className="flex items-center justify-between text-[12px] text-slate-500">
            <span className="font-medium">실시간 처리량 / 승인률</span>
            <span className="font-mono text-slate-600">{totalExecutions}건 누적</span>
          </div>
          <p className="text-[26px] font-bold text-slate-950 font-mono tabular-nums leading-tight">
            {latestPoint?.tps ?? 142}
            <span className="text-[13px] font-medium text-slate-500 ml-1">TPS</span>
            <span className="text-[14px] font-semibold text-emerald-700 ml-2">
              · {approvalRatePct}%
            </span>
          </p>
          <p className="text-[12px] text-slate-500">
            Fallback {fdsStats.fallbackCount}건 · Fail-Closed {fdsStats.blockedCount}건
          </p>
        </div>

        <div className="bg-[#F4F5F7] rounded-[22px] p-5 space-y-1.5">
          <div className="flex items-center justify-between text-[12px] text-slate-500">
            <span className="font-medium">SRET 배당 권리 보존율</span>
            <span className="font-mono text-slate-600">Zero-Touch</span>
          </div>
          <p className="text-[26px] font-bold iridescent-text font-mono tabular-nums leading-tight">
            {preservedPct.toFixed(2)}%
          </p>
          <p className="text-[12px] text-slate-600 tabular-nums">
            잔여 담보 평가액 ₩{totalSretKrw.toLocaleString('ko-KR')}
          </p>
        </div>

        <div className="bg-[#F4F5F7] rounded-[22px] p-5 space-y-1.5">
          <div className="flex items-center justify-between text-[12px] text-slate-500">
            <span className="font-medium">SOLARTI 누적 소각 / 슬리피지</span>
            <div className="w-5 h-5 rounded-full overflow-hidden shrink-0">
              {!coinImgError ? (
                <img
                  src={SOLARTI_COIN_IMG}
                  alt="SOLARTI"
                  referrerPolicy="no-referrer"
                  onError={() => setCoinImgError(true)}
                  className="w-full h-full object-contain"
                />
              ) : (
                <Activity className="w-4 h-4 text-indigo-600" />
              )}
            </div>
          </div>
          <p className="text-[24px] font-bold text-slate-950 font-mono tabular-nums leading-tight">
            {cumulativeBurnedSolarti.toLocaleString('en-US', { maximumFractionDigits: 1 })}
            <span className="text-[12px] font-medium text-slate-500 ml-1">SL</span>
          </p>
          <p className="text-[12px] text-emerald-700 font-medium tabular-nums">
            AMM 슬리피지 {(latestPoint?.ammSlippagePct ?? 0.04).toFixed(3)}% · 대기 ${pendingBuybackUsd.toFixed(2)}
          </p>
        </div>
      </section>

      {/* 2x2 인터랙티브 실시간 차트 그리드 */}
      <section aria-label="핵심 지표 실시간 차트" className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 차트 1: 5단계 결제 응답시간 & OT-OCN 지연 추이 */}
        <div className="bg-[#F4F5F7] rounded-[24px] p-6 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-[16px] font-bold text-slate-950">
                Visa 5단계 총 응답속도 &amp; KCAT OT-OCN 지연 추이
              </h2>
              <p className="text-[12px] text-slate-500 mt-0.5">
                1,000ms SLA 기준선 대비 전체 파이프라인(인디고) 및 Zero-IP 격벽(스카이블루) 실측치
              </p>
            </div>
            <button
              type="button"
              onClick={onJumpToB2cPay}
              className="text-[12px] font-semibold text-indigo-600 hover:text-indigo-800 inline-flex items-center gap-0.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>결제 테스트</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="bg-white rounded-2xl p-4 h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 12, left: -14, bottom: 0 }}>
                <defs>
                  <linearGradient id="totalLatencyGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#6366F1" stopOpacity={0.28} />
                    <stop offset="100%" stopColor="#6366F1" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="otOcnGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3B82F6" stopOpacity={0.25} />
                    <stop offset="100%" stopColor="#3B82F6" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                <XAxis
                  dataKey="time"
                  tick={{ fontSize: 11, fill: '#94A3B8', fontFamily: 'var(--font-mono)' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 1100]}
                  tick={{ fontSize: 11, fill: '#94A3B8', fontFamily: 'var(--font-mono)' }}
                  axisLine={false}
                  tickLine={false}
                  unit="ms"
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '14px',
                    border: '1px solid #E2E8F0',
                    boxShadow: '0 10px 24px -10px rgba(15,23,42,0.12)',
                    fontSize: '12px',
                  }}
                  formatter={(value, name) => [
                    `${value} ms`,
                    name === 'totalLatencyMs' ? '5단계 총 승인 시간' : 'OT-OCN 객체 통신',
                  ]}
                />
                <ReferenceLine
                  y={1000}
                  stroke="#DC2626"
                  strokeDasharray="4 4"
                  label={{
                    value: 'SLA 1,000ms',
                    position: 'insideTopRight',
                    fill: '#DC2626',
                    fontSize: 10.5,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="totalLatencyMs"
                  stroke="#6366F1"
                  strokeWidth={2.2}
                  fill="url(#totalLatencyGrad)"
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="otOcnMs"
                  stroke="#3B82F6"
                  strokeWidth={2}
                  fill="url(#otOcnGrad)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 차트 2: 동적 SRET 부분 유동화 vs STUSD 결제 비중 및 배당 보존율 */}
        <div className="bg-[#F4F5F7] rounded-[24px] p-6 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-[16px] font-bold text-slate-950">
                STUSD 우선 차감 vs SRET 동적 부분 유동화 &amp; 배당 보존율
              </h2>
              <p className="text-[12px] text-slate-500 mt-0.5">
                결제 재원 분해(USD 막대) 및 잔여 부동산 RWA 배당 권리 보존 곡선(%)
              </p>
            </div>
            <span className="text-[12px] font-mono tabular-nums font-bold text-indigo-600 shrink-0">
              보존 {preservedPct.toFixed(1)}%
            </span>
          </div>

          <div className="bg-white rounded-2xl p-4 h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData} margin={{ top: 10, right: 6, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                <XAxis
                  dataKey="time"
                  tick={{ fontSize: 11, fill: '#94A3B8', fontFamily: 'var(--font-mono)' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="left"
                  tick={{ fontSize: 11, fill: '#94A3B8', fontFamily: 'var(--font-mono)' }}
                  axisLine={false}
                  tickLine={false}
                  unit="$"
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  domain={[90, 100]}
                  tick={{ fontSize: 11, fill: '#8B5CF6', fontFamily: 'var(--font-mono)' }}
                  axisLine={false}
                  tickLine={false}
                  unit="%"
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '14px',
                    border: '1px solid #E2E8F0',
                    boxShadow: '0 10px 24px -10px rgba(15,23,42,0.12)',
                    fontSize: '12px',
                  }}
                  formatter={(value, name) => {
                    if (name === 'stusdVolumeUsd') return [`$${Number(value).toLocaleString()}`, 'STUSD 차감'];
                    if (name === 'sretLiquidatedUsd')
                      return [`$${Number(value).toLocaleString()}`, 'SRET 부분 유동화'];
                    return [`${Number(value).toFixed(2)}%`, '잔여 SRET 배당 보존율'];
                  }}
                />
                <Bar
                  yAxisId="left"
                  dataKey="stusdVolumeUsd"
                  stackId="fund"
                  fill="#3B82F6"
                  radius={[0, 0, 4, 4]}
                  maxBarSize={24}
                  isAnimationActive={false}
                />
                <Bar
                  yAxisId="left"
                  dataKey="sretLiquidatedUsd"
                  stackId="fund"
                  fill="#6366F1"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={24}
                  isAnimationActive={false}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="preservedRatioPct"
                  stroke="#8B5CF6"
                  strokeWidth={2.4}
                  dot={{ r: 2.5, fill: '#8B5CF6' }}
                  isAnimationActive={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 차트 3: AI-FDS 추론 응답(300ms 임계치) & 분기 처리 현황 */}
        <div className="bg-[#F4F5F7] rounded-[24px] p-6 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-[16px] font-bold text-slate-950">
                AI-FDS 추론 지연(300ms 임계선) &amp; Fallback·차단 분기
              </h2>
              <p className="text-[12px] text-slate-500 mt-0.5">
                300ms 초과 시 소액은 무중단 우회(Fallback), 고액은 백엔드 자동 차단(Fail-Closed)
              </p>
            </div>
            <span className="text-[12px] font-mono tabular-nums font-semibold text-slate-600 shrink-0">
              평균 {fdsStats.avgScore.toFixed(1)}점 / 100
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-7 bg-white rounded-2xl p-4 h-[240px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 8, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="aiFdsGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#8B5CF6" stopOpacity={0.3} />
                      <stop offset="100%" stopColor="#8B5CF6" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                  <XAxis
                    dataKey="time"
                    tick={{ fontSize: 10.5, fill: '#94A3B8', fontFamily: 'var(--font-mono)' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[0, 380]}
                    tick={{ fontSize: 10.5, fill: '#94A3B8', fontFamily: 'var(--font-mono)' }}
                    axisLine={false}
                    tickLine={false}
                    unit="ms"
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '14px',
                      border: '1px solid #E2E8F0',
                      fontSize: '12px',
                    }}
                    formatter={(value) => [`${value} ms`, 'AI-FDS 추론 시간']}
                  />
                  <ReferenceLine
                    y={300}
                    stroke="#D97706"
                    strokeDasharray="4 4"
                    label={{
                      value: '지연 임계 300ms',
                      position: 'insideTopRight',
                      fill: '#D97706',
                      fontSize: 10,
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="aiFdsMs"
                    stroke="#8B5CF6"
                    strokeWidth={2.2}
                    fill="url(#aiFdsGrad)"
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="sm:col-span-5 bg-white rounded-2xl p-4 h-[240px] flex flex-col justify-between">
              <p className="text-[12px] font-bold text-slate-800">AI-FDS 누적 분기 건수</p>
              <div className="flex-1 min-h-0 mt-1">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={fdsDistributionData}
                    layout="vertical"
                    margin={{ top: 4, right: 16, left: 0, bottom: 0 }}
                  >
                    <XAxis type="number" hide />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={96}
                      tick={{ fontSize: 11, fill: '#475569' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #E2E8F0',
                        fontSize: '12px',
                      }}
                      formatter={(value) => [`${value}건`, '처리 건수']}
                    />
                    <Bar dataKey="count" radius={[0, 6, 6, 0]} barSize={18} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11.5px] font-mono tabular-nums text-slate-600">
                <span>정상 {fdsStats.normalCount}</span>
                <span className="text-amber-700">우회 {fdsStats.fallbackCount}</span>
                <span className="text-red-600">차단 {fdsStats.blockedCount}</span>
              </div>
            </div>
          </div>
        </div>

        {/* 차트 4: AMM 슬리피지(<0.1%) & SOLARTI 누적 소각 추이 */}
        <div className="bg-[#F4F5F7] rounded-[24px] p-6 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-[16px] font-bold text-slate-950">
                AMM 슬리피지(&lt;0.1%) &amp; SOLARTI 누적 소각 추이
              </h2>
              <p className="text-[12px] text-slate-500 mt-0.5">
                24시간 멀티스왑 슬리피지 방어선(0.10%) 및 결제 수수료 연동 SOLARTI 소각 곡선
              </p>
            </div>
            <button
              type="button"
              onClick={onJumpToAdminLiquidity}
              className="text-[12px] font-semibold text-indigo-600 hover:text-indigo-800 inline-flex items-center gap-0.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>소각 풀 상세</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="bg-white rounded-2xl p-4 h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="burnAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#6366F1" stopOpacity={0.24} />
                    <stop offset="100%" stopColor="#6366F1" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                <XAxis
                  dataKey="time"
                  tick={{ fontSize: 11, fill: '#94A3B8', fontFamily: 'var(--font-mono)' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="left"
                  domain={[0, 0.12]}
                  tick={{ fontSize: 11, fill: '#3B82F6', fontFamily: 'var(--font-mono)' }}
                  axisLine={false}
                  tickLine={false}
                  unit="%"
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  domain={['dataMin - 20', 'dataMax + 20']}
                  tick={{ fontSize: 11, fill: '#6366F1', fontFamily: 'var(--font-mono)' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '14px',
                    border: '1px solid #E2E8F0',
                    boxShadow: '0 10px 24px -10px rgba(15,23,42,0.12)',
                    fontSize: '12px',
                  }}
                  formatter={(value, name) =>
                    name === 'ammSlippagePct'
                      ? [`${Number(value).toFixed(3)}%`, 'AMM 슬리피지']
                      : [`${Number(value).toLocaleString('en-US', { maximumFractionDigits: 2 })} SOLARTI`, '누적 소각량']
                  }
                />
                <ReferenceLine
                  yAxisId="left"
                  y={0.1}
                  stroke="#16A34A"
                  strokeDasharray="4 4"
                  label={{
                    value: '목표 상한 0.10%',
                    position: 'insideTopLeft',
                    fill: '#16A34A',
                    fontSize: 10,
                  }}
                />
                <Area
                  yAxisId="right"
                  type="monotone"
                  dataKey="burnedSolartiCumulative"
                  stroke="#6366F1"
                  strokeWidth={2.2}
                  fill="url(#burnAreaGrad)"
                  isAnimationActive={false}
                />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="ammSlippagePct"
                  stroke="#3B82F6"
                  strokeWidth={2}
                  dot={{ r: 2.5, fill: '#3B82F6' }}
                  isAnimationActive={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* 하단 2단: 8대 특허·인프라 실시간 헬스체크 매트릭스 + 실시간 통합 이벤트 스트림 */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* 좌측(7칸): 8대 핵심 모듈 실시간 체크리스트 */}
        <section className="xl:col-span-7 bg-[#F4F5F7] rounded-[24px] p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-[17px] font-bold text-slate-950">
                8대 핵심 특허·인프라 실시간 상태 체크
              </h2>
              <p className="text-[12.5px] text-slate-600 mt-0.5">
                각 모듈별 응답 지연과 보안 무결성을 개별 재점검하거나 이상 항목만 필터링할 수 있습니다.
              </p>
            </div>

            <div className="flex items-center p-1 bg-white rounded-xl text-[12px] font-semibold shrink-0 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setCheckFilter('all')}
                className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                  checkFilter === 'all' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                전체 ({subsystemChecks.length})
              </button>
              <button
                type="button"
                onClick={() => setCheckFilter('issues')}
                className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                  checkFilter === 'issues'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                주의·경보 ({subsystemChecks.filter((c) => c.status !== 'healthy').length})
              </button>
            </div>
          </div>

          {visibleChecks.length === 0 ? (
            <div className="bg-white rounded-2xl p-8 text-center space-y-1.5">
              <CheckCircle2 className="w-6 h-6 text-emerald-600 mx-auto" />
              <p className="text-[14px] font-bold text-slate-900">주의 또는 경보 항목이 없습니다</p>
              <p className="text-[12.5px] text-slate-500">
                8대 핵심 보안·결제·유동성 모듈이 모두 정상 가동 중입니다.
              </p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl divide-y divide-slate-100">
              {visibleChecks.map((check) => {
                const isRechecking = recheckedId === check.id;
                return (
                  <div
                    key={check.id}
                    className="px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="mt-0.5 shrink-0">
                        {check.status === 'critical' ? (
                          <ShieldAlert className="w-4 h-4 text-red-600" />
                        ) : check.status === 'warning' ? (
                          <AlertTriangle className="w-4 h-4 text-amber-600" />
                        ) : (
                          <ShieldCheck className="w-4 h-4 text-emerald-600" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <h3 className="text-[13.5px] font-bold text-slate-950">{check.name}</h3>
                          <span className="text-[11.5px] text-slate-400">· {check.category}</span>
                        </div>
                        <p
                          className={`text-[12px] mt-0.5 ${
                            check.status === 'critical'
                              ? 'text-red-600 font-semibold'
                              : check.status === 'warning'
                                ? 'text-amber-700 font-medium'
                                : 'text-slate-600'
                          }`}
                        >
                          {check.metric}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pl-7 sm:pl-0">
                      <div className="text-right font-mono tabular-nums">
                        <p className="text-[12.5px] font-semibold text-slate-900">{check.latencyMs} ms</p>
                        <p className="text-[10.5px] text-slate-400">{check.lastChecked}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSingleRecheck(check)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#F4F5F7] hover:bg-slate-200/80 text-[11.5px] font-semibold text-slate-700 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {isRechecking ? '점검 중...' : '재점검'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* 우측(5칸): 실시간 통합 이벤트 & 감사 스트림 */}
        <section className="xl:col-span-5 bg-[#F4F5F7] rounded-[24px] p-6 space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-[17px] font-bold text-slate-950">실시간 통합 이벤트 로그</h2>
                <p className="text-[12.5px] text-slate-600 mt-0.5">
                  모바일 결제, 서킷 브레이커, 배치 정산, 소각 이벤트가 즉시 기록됩니다.
                </p>
              </div>
              <span className="text-[12px] font-mono tabular-nums font-semibold text-slate-500 shrink-0">
                {filteredEvents.length}건
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1 p-1 bg-white rounded-xl text-[11.5px] font-semibold">
              {(
                [
                  { id: 'all', label: '전체' },
                  { id: 'payment', label: '결제·파이프라인' },
                  { id: 'security', label: '보안·대사' },
                  { id: 'liquidity', label: '유동성·소각' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setEventFilter(tab.id)}
                  className={`flex-1 min-w-[64px] px-2.5 py-1.5 rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    eventFilter === tab.id
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl divide-y divide-slate-100 max-h-[520px] overflow-y-auto phone-scroll">
            {filteredEvents.map((ev) => (
              <div key={ev.id} className="p-4 space-y-1.5 hover:bg-slate-50/70 transition-colors">
                <div className="flex items-center justify-between gap-2 text-[11.5px]">
                  <span
                    className={`font-semibold ${
                      ev.severity === 'critical'
                        ? 'text-red-600'
                        : ev.severity === 'warning'
                          ? 'text-amber-700'
                          : 'text-indigo-600'
                    }`}
                  >
                    {ev.category === 'payment'
                      ? '결제·파이프라인'
                      : ev.category === 'security'
                        ? '보안·대사'
                        : '유동성·소각'}
                    {ev.severity === 'critical'
                      ? ' · 경보'
                      : ev.severity === 'warning'
                        ? ' · 주의'
                        : ' · 정상'}
                  </span>
                  <span className="font-mono tabular-nums text-slate-400">{ev.timestamp}</span>
                </div>

                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-[13.5px] font-bold text-slate-950">{ev.title}</p>
                  {ev.metric && (
                    <span className="font-mono tabular-nums text-[12px] font-semibold text-slate-800 shrink-0">
                      {ev.metric}
                    </span>
                  )}
                </div>

                <p className="text-[12px] text-slate-600 leading-relaxed">{ev.detail}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
