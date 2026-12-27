import { useState } from 'react';
import {
  AlertOctagon,
  CheckCircle2,
  Clock,
  KeyRound,
  Layers,
  RotateCcw,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import type {
  AsyncAuditItem,
  BatchRecord,
  BatchSettlementTx,
  MultisigRequest,
} from '../../types/solartique';

interface SecurityReconciliationViewProps {
  otOcnAvgSec: number;
  reconciliationBaseUsd: number;
  circuitBreakerActive: boolean;
  multisigRequests: MultisigRequest[];
  pendingBatchTxs: BatchSettlementTx[];
  batchRecords: BatchRecord[];
  asyncAudits: AsyncAuditItem[];
  onTriggerCircuitBreaker: () => void;
  onRecoverCircuitBreaker: () => void;
  onApproveMultisig: (id: string) => void;
  onExecuteBatchSettlement: (chain: 'Polygon' | 'BSC') => void;
  onClearAsyncAudit: (id: string) => void;
}

function formatCountdown(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function SecurityReconciliationView({
  otOcnAvgSec,
  reconciliationBaseUsd,
  circuitBreakerActive,
  multisigRequests,
  pendingBatchTxs,
  batchRecords,
  asyncAudits,
  onTriggerCircuitBreaker,
  onRecoverCircuitBreaker,
  onApproveMultisig,
  onExecuteBatchSettlement,
  onClearAsyncAudit,
}: SecurityReconciliationViewProps) {
  const [selectedChain, setSelectedChain] = useState<'Polygon' | 'BSC'>('Polygon');

  const onchainTotal = reconciliationBaseUsd;
  const offchainDbTotal = circuitBreakerActive ? reconciliationBaseUsd - 0.01 : reconciliationBaseUsd;
  const trustBankTotal = reconciliationBaseUsd;
  const diffUsd = onchainTotal - offchainDbTotal;

  const pendingVolumeUsd = pendingBatchTxs.reduce((acc, tx) => acc + tx.amountUsd, 0);
  const queuedAuditCount = asyncAudits.filter((a) => a.status === 'queued').length;

  return (
    <div className="space-y-8">
      {/* 페이지 헤더 */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-[12.5px] font-medium text-slate-500">
            Zero-IP 객체 통신 관제 · 3자 실시간 원장 대사 · 기관 멀티시그 거버넌스
          </p>
          <h1 className="text-[24px] sm:text-[28px] font-bold tracking-[-0.025em] text-slate-950 mt-1">
            보안 관제 · 3자 자동 대사 · 3-of-5 멀티시그
          </h1>
        </div>
        <div className="text-[12.5px] font-semibold">
          {circuitBreakerActive ? (
            <span className="inline-flex items-center gap-1.5 text-red-700 bg-red-50 px-3.5 py-2 rounded-xl">
              <AlertOctagon className="w-4 h-4 shrink-0" />
              서킷 브레이커 발동 중 (발행·출금 정지)
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-emerald-700 bg-emerald-50 px-3.5 py-2 rounded-xl">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              전 구간 무결성 정상 가동
            </span>
          )}
        </div>
      </div>

      {/* 상단 핵심 KPI 4개 */}
      <section aria-label="보안 관제 핵심 지표" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-[#F4F5F7] rounded-[22px] p-5 space-y-1.5">
          <p className="text-[12px] font-medium text-slate-500">KCAT 외부 IP 노출</p>
          <p className="text-[28px] font-bold tracking-tight text-slate-950 font-mono tabular-nums">
            0건
          </p>
          <p className="text-[12px] text-emerald-700 font-medium">Zero-IP OT-OCN 격벽 격리</p>
        </div>

        <div className="bg-[#F4F5F7] rounded-[22px] p-5 space-y-1.5">
          <p className="text-[12px] font-medium text-slate-500">OT-OCN 평균 응답</p>
          <p className="text-[28px] font-bold tracking-tight text-slate-950 font-mono tabular-nums">
            {otOcnAvgSec.toFixed(3)}초
          </p>
          <p className="text-[12px] text-slate-500">목표 SLA 1.000초 대비 78% 단축</p>
        </div>

        <div className="bg-[#F4F5F7] rounded-[22px] p-5 space-y-1.5">
          <p className="text-[12px] font-medium text-slate-500">콜드월렛 격리 비율</p>
          <p className="text-[28px] font-bold tracking-tight text-slate-950 font-mono tabular-nums">
            82%
          </p>
          <p className="text-[12px] text-slate-500">20:80 핫/콜드 분리 원칙 준수</p>
        </div>

        <div className="bg-[#F4F5F7] rounded-[22px] p-5 space-y-1.5">
          <p className="text-[12px] font-medium text-slate-500">배치 정산 가스비 절감률</p>
          <p className="text-[28px] font-bold tracking-tight iridescent-text font-mono tabular-nums">
            99%
          </p>
          <p className="text-[12px] text-slate-500">10분·1시간 머클 루트 묶음 기록</p>
        </div>
      </section>

      {/* 3자 자동 대사(Reconciliation) & 1원 오차 서킷 브레이커 */}
      <section
        className={`rounded-[24px] p-6 space-y-5 transition-colors duration-200 ${
          circuitBreakerActive ? 'bg-red-50/90 ring-1 ring-red-200' : 'bg-[#F4F5F7]'
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-[18px] font-bold text-slate-950">
              3자 자동 대사(Reconciliation) &amp; 1원 오차 서킷 브레이커
            </h2>
            <p className="text-[13px] text-slate-600">
              온체인 발행량·오프체인 DB·은행 신탁 예치금을 초 단위로 대조하여 1원($0.01) 오차만 감지돼도 즉시 차단합니다.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {!circuitBreakerActive ? (
              <button
                type="button"
                onClick={onTriggerCircuitBreaker}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-[13px] font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <AlertOctagon className="w-4 h-4 shrink-0" />
                <span>1원($0.01) 오차 주입 테스트</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onRecoverCircuitBreaker}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-white text-[13px] font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4 shrink-0" />
                <span>원장 정합성 검증 및 정상 복구</span>
              </button>
            )}
          </div>
        </div>

        {/* 서킷 브레이커 경보 배너 */}
        {circuitBreakerActive && (
          <div className="bg-red-600 text-white rounded-2xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <AlertOctagon className="w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <p className="text-[14.5px] font-bold">
                  서킷 브레이커 경보 발동 — 신규 토큰 발행·대량 출금 자동 정지
                </p>
                <p className="text-[12.5px] text-red-100 mt-0.5">
                  오프체인 DB 회원 잔액 총합에서 정확히 $0.01 (1원 상당) 불일치가 탐지되어 B2C 동적 유동화 및 멀티시그 출금 파이프라인을 자동 잠금했습니다.
                </p>
              </div>
            </div>
            <span className="font-mono tabular-nums text-[14px] font-bold bg-white/15 px-3 py-1.5 rounded-lg shrink-0 self-start sm:self-center">
              오차 -$0.01 감지
            </span>
          </div>
        )}

        {/* 3자 잔액 비교 카드 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl p-5 space-y-2">
            <div className="flex items-center justify-between text-[12px] text-slate-500">
              <span className="font-semibold text-slate-700">1. 온체인 STUSD 총 발행량</span>
              <span>Polygon + BSC</span>
            </div>
            <p className="text-[22px] font-bold text-slate-950 font-mono tabular-nums">
              ${onchainTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
            <p className="text-[12px] text-emerald-700 font-medium">스마트 컨트랙트 총공급량 기준</p>
          </div>

          <div
            className={`rounded-2xl p-5 space-y-2 ${
              circuitBreakerActive ? 'bg-white ring-2 ring-red-500' : 'bg-white'
            }`}
          >
            <div className="flex items-center justify-between text-[12px] text-slate-500">
              <span className="font-semibold text-slate-700">2. 오프체인 DB 회원 잔액 총합</span>
              <span className={circuitBreakerActive ? 'text-red-600 font-bold' : ''}>
                {circuitBreakerActive ? '불일치 탐지' : 'PostgreSQL 원장'}
              </span>
            </div>
            <p
              className={`text-[22px] font-bold font-mono tabular-nums ${
                circuitBreakerActive ? 'text-red-600' : 'text-slate-950'
              }`}
            >
              ${offchainDbTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
            <p
              className={`text-[12px] font-medium ${
                circuitBreakerActive ? 'text-red-600' : 'text-emerald-700'
              }`}
            >
              {circuitBreakerActive
                ? `온체인 대비 -$${diffUsd.toFixed(2)} 오차 발생 (서킷 브레이커 트리거)`
                : '온체인 발행량과 오차 $0.00 일치'}
            </p>
          </div>

          <div className="bg-white rounded-2xl p-5 space-y-2">
            <div className="flex items-center justify-between text-[12px] text-slate-500">
              <span className="font-semibold text-slate-700">3. 은행·신탁사 예치금 API 잔액</span>
              <span>실시간 펌뱅킹</span>
            </div>
            <p className="text-[22px] font-bold text-slate-950 font-mono tabular-nums">
              ${trustBankTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
            <p className="text-[12px] text-emerald-700 font-medium">법정화폐·신탁 준비금 100% 담보</p>
          </div>
        </div>
      </section>

      {/* 3-of-5 멀티시그 & 48시간 타임락 승인 큐 */}
      <section className="bg-[#F4F5F7] rounded-[24px] p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-[18px] font-bold text-slate-950">
              3-of-5 멀티시그 &amp; 48시간 타임락 승인 큐
            </h2>
            <p className="text-[13px] text-slate-600 mt-0.5">
              대량 출금 및 B2B 무역 정산은 5인 중 3인의 하드웨어 키 서명 완료 후 48시간 안전 대기(Timelock)를 거칩니다.
            </p>
          </div>
          <span className="text-[12px] font-medium text-slate-500 shrink-0">
            총 {multisigRequests.length}건 대기 중
          </span>
        </div>

        <div className="space-y-3">
          {multisigRequests.map((req) => {
            const isTimelock = req.status === 'timelock';
            return (
              <div
                key={req.id}
                className="bg-white rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] text-slate-500">
                    <span className="font-mono font-semibold text-slate-700">{req.id}</span>
                    <span aria-hidden="true">·</span>
                    <span>{req.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{req.counterparty}</span>
                  </div>
                  <h3 className="text-[15px] font-bold text-slate-950">{req.title}</h3>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-slate-600">
                    <span className="inline-flex items-center gap-1 font-medium text-indigo-700">
                      <KeyRound className="w-3.5 h-3.5" />
                      서명 현황 {req.signatures}/5
                    </span>
                    <span className="text-slate-400">({req.signers.join(', ')})</span>
                  </div>
                </div>

                <div className="flex flex-wrap sm:flex-nowrap items-center justify-between lg:justify-end gap-4 shrink-0">
                  <div className="text-left lg:text-right">
                    <p className="text-[18px] font-bold text-slate-950 font-mono tabular-nums">
                      ${req.amountUsd.toLocaleString('en-US')}
                    </p>
                    <p className="text-[11.5px] text-slate-500">
                      {isTimelock ? '48시간 타임락 카운트다운' : '추가 1인 서명 필요'}
                    </p>
                  </div>

                  {isTimelock ? (
                    <div className="px-4 py-2.5 rounded-xl bg-indigo-50 text-indigo-700 flex items-center gap-2 font-mono tabular-nums text-[13.5px] font-bold whitespace-nowrap">
                      <Clock className="w-4 h-4 shrink-0" />
                      <span>{formatCountdown(req.timelockSecondsRemaining)}</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={circuitBreakerActive}
                      onClick={() => onApproveMultisig(req.id)}
                      className="min-h-[42px] px-4 py-2 rounded-xl iridescent-gradient text-white text-[13px] font-semibold hover:opacity-95 active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer whitespace-nowrap"
                    >
                      {circuitBreakerActive ? '서킷 브레이커 정지' : '서명 승인 (2/5 → 3/5)'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 하단 2단 구성: 온체인 배치 정산 로그 & Async Audit 사후 감사 큐 */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* 좌측(7칸): 10분/1시간 온체인 배치 정산 로그 */}
        <section className="xl:col-span-7 bg-[#F4F5F7] rounded-[24px] p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-[17px] font-bold text-slate-950 flex items-center gap-2">
                <Layers className="w-4 h-4 text-indigo-600" />
                10분·1시간 온체인 배치 정산 로그
              </h2>
              <p className="text-[12.5px] text-slate-600 mt-0.5">
                모바일 Visa 결제 건이 실시간 적재되며 1회 온체인 묶음 정산으로 가스비를 99% 절감합니다.
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="flex p-0.5 bg-white rounded-lg text-[11.5px] font-semibold">
                {(['Polygon', 'BSC'] as const).map((chain) => (
                  <button
                    key={chain}
                    type="button"
                    onClick={() => setSelectedChain(chain)}
                    className={`px-2.5 py-1.5 rounded-md transition-colors cursor-pointer ${
                      selectedChain === chain
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    {chain}
                  </button>
                ))}
              </div>
              <button
                type="button"
                disabled={pendingBatchTxs.length === 0 || circuitBreakerActive}
                onClick={() => onExecuteBatchSettlement(selectedChain)}
                className="min-h-[38px] px-3.5 py-2 rounded-xl iridescent-gradient text-white text-[12.5px] font-semibold flex items-center gap-1.5 hover:opacity-95 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer whitespace-nowrap"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>배치 정산 실행 ({pendingBatchTxs.length}건)</span>
              </button>
            </div>
          </div>

          {/* 대기 중인 모바일 결제 큐 */}
          <div className="bg-white rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between text-[12px]">
              <span className="font-bold text-slate-800">정산 대기 큐 (실시간 모바일 연동)</span>
              <span className="font-mono tabular-nums text-indigo-600 font-semibold">
                합계 ${pendingVolumeUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>

            {pendingBatchTxs.length === 0 ? (
              <p className="text-[12.5px] text-slate-500 py-3 text-center">
                모든 결제 건이 온체인 배치 정산 완료되었습니다. B2C 모바일에서 추가 결제를 실행해 보세요.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-[12px]">
                  <thead>
                    <tr className="text-left text-slate-400 border-b border-slate-100">
                      <th className="py-2 font-medium">TX ID</th>
                      <th className="py-2 font-medium">가맹점</th>
                      <th className="py-2 font-medium text-right">결제액</th>
                      <th className="py-2 font-medium text-right">SRET 유동화</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {pendingBatchTxs.map((tx) => (
                      <tr key={tx.id} className="hover:bg-slate-50/80">
                        <td className="py-2.5 font-mono text-slate-700 whitespace-nowrap">
                          {tx.id}
                          <span className="text-slate-400 ml-1.5">{tx.timestamp}</span>
                        </td>
                        <td className="py-2.5 text-slate-800 font-medium truncate max-w-[160px]">
                          {tx.merchant}
                        </td>
                        <td className="py-2.5 text-right font-mono tabular-nums font-semibold text-slate-950 whitespace-nowrap">
                          ${tx.amountUsd.toFixed(2)}
                        </td>
                        <td className="py-2.5 text-right font-mono tabular-nums text-indigo-600 whitespace-nowrap">
                          {tx.sretLiquidatedKrw > 0
                            ? `₩${tx.sretLiquidatedKrw.toLocaleString('ko-KR')}`
                            : 'STUSD 전액'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* 완료된 온체인 배치 기록 */}
          <div className="bg-white rounded-2xl p-4 space-y-2">
            <p className="text-[12px] font-bold text-slate-800">완료된 온체인 배치 기록</p>
            <div className="divide-y divide-slate-100">
              {batchRecords.slice(0, 4).map((rec) => (
                <div
                  key={rec.batchId}
                  className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-[12px]"
                >
                  <div>
                    <p className="font-semibold text-slate-900">
                      {rec.batchId}{' '}
                      <span className="text-indigo-600 font-mono">({rec.chain})</span>
                    </p>
                    <p className="text-[11px] font-mono text-slate-400 truncate max-w-[260px]">
                      {rec.txHash}
                    </p>
                  </div>
                  <div className="text-right font-mono tabular-nums">
                    <p className="font-bold text-slate-950">
                      {rec.txCount}건 · ${rec.totalVolumeUsd.toLocaleString('en-US', { maximumFractionDigits: 2 })}
                    </p>
                    <p className="text-[11px] text-emerald-700 font-semibold">
                      가스비 {rec.gasSavedPct.toFixed(1)}% 절감
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 우측(5칸): Async Audit 사후 감사 큐 */}
        <section className="xl:col-span-5 bg-[#F4F5F7] rounded-[24px] p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[17px] font-bold text-slate-950">Async Audit 사후 감사 큐</h2>
              <p className="text-[12.5px] text-slate-600 mt-0.5">
                AI 지연(&gt;300ms) 소액 Fallback 우회 승인 건의 비동기 정밀 감사 내역입니다.
              </p>
            </div>
            <span className="text-[12px] font-bold font-mono tabular-nums text-amber-700 shrink-0">
              대기 {queuedAuditCount}건
            </span>
          </div>

          <div className="space-y-2.5">
            {asyncAudits.map((audit) => (
              <div key={audit.id} className="bg-white rounded-2xl p-4 space-y-2">
                <div className="flex items-center justify-between gap-2 text-[12px]">
                  <span className="font-mono font-semibold text-slate-800">
                    {audit.id} · {audit.txId}
                  </span>
                  <span
                    className={`font-semibold ${
                      audit.status === 'queued' ? 'text-amber-700' : 'text-emerald-700'
                    }`}
                  >
                    {audit.status === 'queued' ? '사후 감사 대기' : '이상 없음 · 종결'}
                  </span>
                </div>

                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-[13.5px] font-bold text-slate-950 truncate">{audit.merchant}</p>
                  <span className="font-mono tabular-nums font-bold text-slate-900 shrink-0">
                    ${audit.amountUsd.toFixed(2)}
                  </span>
                </div>

                <p className="text-[11.5px] text-slate-600 leading-relaxed">
                  {audit.reason} — {audit.fallbackRule}
                </p>

                <div className="pt-1 flex items-center justify-between text-[11.5px]">
                  <span className="font-mono text-slate-400">{audit.timestamp}</span>
                  {audit.status === 'queued' ? (
                    <button
                      type="button"
                      onClick={() => onClearAsyncAudit(audit.id)}
                      className="text-indigo-600 hover:text-indigo-800 font-semibold cursor-pointer"
                    >
                      정밀 감사 완료 처리 →
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      검증 완료
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
