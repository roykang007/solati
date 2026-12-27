import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  EyeOff,
  Flame,
  Loader2,
  Lock,
  Radar,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type { PipelineStepState, ZkComplianceReceipt } from '../../types/solartique';
import { SoltiLoader, type SoltiLoaderMode } from '../SoltiLoader';

interface PatentPipelineMonitorProps {
  steps: PipelineStepState[];
  elapsedMs: number;
  isRunning: boolean;
  receipt: ZkComplianceReceipt | null;
  totalSretKrw: number;
  initialTotalSretKrw: number;
  pendingBatchCount: number;
  onJumpToAdminBurn: () => void;
  onJumpToAdminSecurity: () => void;
  onJumpToNocTrace: () => void;
}

export function PatentPipelineMonitor({
  steps,
  elapsedMs,
  isRunning,
  receipt,
  totalSretKrw,
  initialTotalSretKrw,
  pendingBatchCount,
  onJumpToAdminBurn,
  onJumpToAdminSecurity,
  onJumpToNocTrace,
}: PatentPipelineMonitorProps) {
  const preservedPct =
    initialTotalSretKrw > 0 ? Math.min(100, (totalSretKrw / initialTotalSretKrw) * 100) : 100;

  const isBlocked = receipt?.executionPath === 'fail_closed' && !isRunning;
  const isFallback = receipt?.executionPath === 'fallback' && !isRunning;
  const isApproved = receipt && receipt.executionPath !== 'fail_closed' && !isRunning;

  const activeRunningStep = steps.find((s) => s.status === 'running')?.stepNumber ?? null;
  const soltiLiveMode: SoltiLoaderMode = isRunning
    ? activeRunningStep !== null && activeRunningStep >= 4
      ? 'security'
      : 'pay'
    : isApproved
      ? 'success'
      : 'idle';

  return (
    <div className="space-y-6">
      {/* 헤더 + 밀리초 타이머 */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[12.5px] font-medium text-slate-500">
            Zero-IP 객체 통신(KCAT OT-OCN) · 동적 RWA 부분 유동화 엔진
          </p>
          <h1
            className="text-[24px] sm:text-[28px] font-bold tracking-[-0.025em] text-slate-950 mt-1"
            style={{ textWrap: 'balance' }}
          >
            실시간 5단계 특허 파이프라인 모니터
          </h1>
        </div>

        <div className="bg-[#F4F5F7] rounded-2xl px-4 py-3 flex items-center gap-4 shrink-0">
          <div>
            <p className="text-[11px] font-medium text-slate-500">총 처리 시간</p>
            <div className="flex items-baseline gap-1.5">
              <span
                className={`text-[24px] font-bold font-mono tabular-nums leading-none ${
                  isBlocked
                    ? 'text-red-600'
                    : isApproved
                      ? 'iridescent-text'
                      : 'text-slate-950'
                }`}
              >
                {elapsedMs}
              </span>
              <span className="text-[12px] font-mono text-slate-500">ms</span>
            </div>
          </div>
          <div className="h-8 w-px bg-slate-200" />
          <div className="text-right">
            <p className="text-[11px] font-medium text-slate-500">목표 SLA</p>
            <p className="text-[12.5px] font-semibold text-slate-900 tabular-nums">
              {isBlocked
                ? '안전 차단'
                : isRunning
                  ? '실행 중'
                  : isApproved
                    ? '1,000ms 이내 달성'
                    : '< 1,000ms'}
            </p>
          </div>
        </div>
      </div>

      {/* 5단계 특허 파이프라인 리스트 */}
      <div className="bg-[#F4F5F7] rounded-[24px] p-5 sm:p-6 space-y-3">
        <div className="flex items-center justify-between text-[12px] text-slate-500 pb-1">
          <span className="font-semibold text-slate-800">결제 승인 및 부분 유동화 실행 흐름</span>
          <span className="tabular-nums">
            배치 정산 대기 {pendingBatchCount}건 · 외부 IP 노출 0건
          </span>
        </div>

        <div className="space-y-2.5">
          {steps.map((step) => {
            const isActive = step.status === 'running';
            const isDone = step.status === 'success';
            const isStepFallback = step.status === 'fallback';
            const isStepBlocked = step.status === 'blocked';

            return (
              <div
                key={step.stepNumber}
                className={`rounded-2xl px-4 py-3.5 transition-all duration-200 ${
                  isActive
                    ? 'bg-white ring-2 ring-indigo-500/60 shadow-[0_10px_24px_-14px_rgba(99,102,241,0.45)]'
                    : isStepBlocked
                      ? 'bg-red-50 ring-1 ring-red-200'
                      : isStepFallback
                        ? 'bg-amber-50/90 ring-1 ring-amber-200'
                        : isDone
                          ? 'bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]'
                          : 'bg-white/60'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    {/* Step Index Circle */}
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-[12px] font-bold font-mono shrink-0 mt-0.5 transition-colors ${
                        isActive
                          ? 'iridescent-gradient text-white'
                          : isDone
                            ? 'bg-emerald-600 text-white'
                            : isStepFallback
                              ? 'bg-amber-600 text-white'
                              : isStepBlocked
                                ? 'bg-red-600 text-white'
                                : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {isActive ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : isDone ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : isStepBlocked ? (
                        <ShieldAlert className="w-3.5 h-3.5" />
                      ) : isStepFallback ? (
                        <AlertTriangle className="w-3.5 h-3.5" />
                      ) : (
                        step.stepNumber
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <h3 className="text-[14px] font-bold text-slate-950">{step.title}</h3>
                        <span
                          className={`text-[11.5px] font-semibold ${
                            isActive
                              ? 'text-indigo-600'
                              : isDone
                                ? 'text-emerald-700'
                                : isStepFallback
                                  ? 'text-amber-700'
                                  : isStepBlocked
                                    ? 'text-red-700'
                                    : 'text-slate-400'
                          }`}
                        >
                          {isActive
                            ? '실행 중'
                            : isDone
                              ? '완료'
                              : isStepFallback
                                ? 'Fallback 우회 승인'
                                : isStepBlocked
                                  ? 'Fail-Closed 차단'
                                  : '대기'}
                        </span>
                      </div>
                      <p className="text-[12px] text-slate-600 mt-0.5 leading-relaxed">
                        {step.detail}
                      </p>
                    </div>
                  </div>

                  {/* Step Timing */}
                  <div className="text-right shrink-0 font-mono tabular-nums">
                    <p
                      className={`text-[13px] font-semibold ${
                        isStepBlocked
                          ? 'text-red-700'
                          : isStepFallback
                            ? 'text-amber-700'
                            : isDone
                              ? 'text-slate-950'
                              : 'text-slate-400'
                      }`}
                    >
                      {step.actualMs !== null ? `${step.actualMs} ms` : `${step.targetMs} ms`}
                    </p>
                    <p className="text-[10.5px] text-slate-400">
                      {step.actualMs !== null ? '실측' : '기준'}
                    </p>
                  </div>
                </div>

                {/* Step 3 특화: 잔여 SRET 배당 권리 보존 실시간 표시 */}
                {step.stepNumber === 3 && (
                  <div className="mt-3 pt-2.5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11.5px]">
                    <div className="flex items-center gap-2 text-slate-600">
                      <span>잔여 SRET 배당 권리 보존율</span>
                      <span className="font-mono tabular-nums font-bold text-indigo-600">
                        {preservedPct.toFixed(2)}%
                      </span>
                    </div>
                    <div className="flex items-center gap-3 flex-1 sm:max-w-[220px]">
                      <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full iridescent-gradient rounded-full transition-all duration-300"
                          style={{ width: `${preservedPct}%` }}
                        />
                      </div>
                      <span className="font-mono tabular-nums text-slate-700 font-semibold shrink-0">
                        ₩{totalSretKrw.toLocaleString('ko-KR')}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ZK-Compliance 프라이버시 영수증 / Fail-Closed 차단 리포트 */}
      <div className="bg-[#F4F5F7] rounded-[24px] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-indigo-600" />
            <h2 className="text-[16px] font-bold text-slate-950">
              {isBlocked
                ? 'AI-FDS 고액 거래 Fail-Closed 차단 리포트'
                : 'ZK-Compliance 프라이버시 영수증'}
            </h2>
          </div>
          {receipt && !isRunning && (
            <span className="text-[12px] font-mono tabular-nums text-slate-500">
              {receipt.txId} · {receipt.timestamp}
            </span>
          )}
        </div>

        {isRunning ? (
          <SoltiLoader
            mode={soltiLiveMode}
            elapsedMs={elapsedMs}
            sublabel={
              soltiLiveMode === 'security'
                ? 'PostgreSQL 행 잠금 · KCAT OT-OCN 외부 IP 비노출 터널 검증을 수행 중입니다.'
                : 'STUSD 우선 차감 및 부족분 SRET 실시간 부분 유동화를 진행 중입니다.'
            }
          />
        ) : !receipt ? (
          <SoltiLoader
            mode="idle"
            interactivePreview
            sublabel="좌측 스마트폰에서 Visa 1초 결제를 실행하거나 아래 버튼으로 솔티의 4가지 상태별 모션을 미리 체험해 보세요."
          />
        ) : isBlocked ? (
          <div className="bg-white rounded-2xl p-5 space-y-4">
            <div className="flex items-start gap-3 text-red-700">
              <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-[14.5px] font-bold">
                  AI 추론 지연(&gt;300ms) + 고액 결제 감지 → 백엔드 자동 차단(Fail-Closed)
                </p>
                <p className="text-[12.5px] text-slate-600 leading-relaxed">
                  고액 거래(${receipt.usdEquivalent.toLocaleString('en-US', { maximumFractionDigits: 2 })})
                  승인 중 AI 위험 탐지기가 300ms 임계치를 초과하여 자산 보호 원칙에 따라 2단계에서 즉시
                  트랜잭션을 중단했습니다. STUSD 및 SRET 담보는 1원도 차감되지 않았습니다.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 text-[12px]">
              <span className="text-slate-500">
                보존된 SRET 담보: <strong className="text-slate-900 tabular-nums">₩{totalSretKrw.toLocaleString('ko-KR')} (100% 유지)</strong>
              </span>
              <button
                type="button"
                onClick={onJumpToAdminSecurity}
                className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer"
              >
                <span>어드민 보안 관제에서 확인</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <SoltiLoader
              compact
              mode="success"
              label={
                isFallback
                  ? `Fallback 무중단 승인 완료! 잔여 SRET 수익권 ${receipt.preservedDividendRatioPct.toFixed(1)}% 유지됩니다`
                  : `결제 완료! 잔여 SRET 수익권 ${receipt.preservedDividendRatioPct.toFixed(1)}% 유지됩니다`
              }
              sublabel={`총 ${receipt.totalDurationMs}ms 완료 · KCAT Zero-IP 외부 노출 0건`}
            />

            {/* 가맹점 뷰 vs 규제 노드 뷰 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* 가맹점 노출 영역 */}
              <div className="bg-white rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-bold text-slate-900 flex items-center gap-1.5">
                    <EyeOff className="w-3.5 h-3.5 text-slate-500" />
                    가맹점 수신 데이터
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500">개인정보 비노출</span>
                </div>
                <div className="space-y-1.5 text-[12px]">
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">일회성 익명 토큰</span>
                    <span className="font-mono font-semibold text-slate-900 truncate">
                      {receipt.anonymousToken}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">승인 금액</span>
                    <span className="font-mono tabular-nums font-semibold text-slate-900">
                      ${receipt.usdEquivalent.toFixed(2)} ({receipt.currency})
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Visa 승인 번호</span>
                    <span className="font-mono tabular-nums text-slate-800">
                      {receipt.approvalCode}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">고객 신원·지갑 주소</span>
                    <span className="font-medium text-slate-400">완전 마스킹 처리</span>
                  </div>
                </div>
              </div>

              {/* 규제 노드 검증 영역 */}
              <div className="bg-white rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-bold text-slate-900 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    규제 노드 ZK 검증
                  </span>
                  <span className="text-[11px] font-bold text-emerald-700">ZK-Proof Valid</span>
                </div>
                <div className="space-y-1.5 text-[12px]">
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">ERC-3643 KYC 충족</span>
                    <span className="font-semibold text-emerald-700">Valid (영지식 검증)</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">연간 투자·결제 한도</span>
                    <span className="font-semibold text-emerald-700">Valid (한도 이내)</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">부분 유동화 담보</span>
                    <span className="font-mono tabular-nums text-slate-900 font-semibold">
                      ₩{receipt.sretLiquidatedKrw.toLocaleString('ko-KR')}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">증명 해시</span>
                    <span className="font-mono text-slate-600 truncate max-w-[140px]">
                      {receipt.zkProofHash}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* 어드민 실시간 연동 피드 (SOLARTI 소각 & Async Audit) */}
            <div className="bg-white rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-[12px]">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                  <Flame className="w-3.5 h-3.5 text-indigo-600" />
                  결제 수수료 ${receipt.feeUsd.toFixed(2)} 중{' '}
                  <strong className="text-indigo-600 font-mono tabular-nums">
                    ${receipt.buybackAllocationUsd.toFixed(2)}
                  </strong>{' '}
                  SOLARTI 바이백·소각 풀 실시간 반영
                </span>
                {isFallback && (
                  <span className="inline-flex items-center gap-1 text-amber-700 font-semibold">
                    <Clock className="w-3.5 h-3.5" />
                    Async Audit 사후 감사 큐 적재됨
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onJumpToNocTrace}
                  className="inline-flex items-center gap-1 font-semibold text-amber-700 hover:text-amber-900 cursor-pointer whitespace-nowrap"
                >
                  <Radar className="w-3.5 h-3.5" />
                  <span>관제(NOC) 실시간 패킷 보기</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
                {isFallback && (
                  <button
                    type="button"
                    onClick={onJumpToAdminSecurity}
                    className="inline-flex items-center gap-1 font-semibold text-amber-700 hover:text-amber-900 cursor-pointer whitespace-nowrap"
                  >
                    <span>감사 큐 보기</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={onJumpToAdminBurn}
                  className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer whitespace-nowrap"
                >
                  <span>어드민 소각 풀 보기</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
