import { useState } from 'react';
import { ArrowRightLeft, Flame, ShieldCheck, TrendingUp } from 'lucide-react';
import { FX_RATES, SOLARTI_COIN_IMG } from '../../data/initialState';
import type { AmmPool, BurnTransaction, CexMarketMakerRow } from '../../types/solartique';

interface LiquidityBurnViewProps {
  ammPools: AmmPool[];
  cexRows: CexMarketMakerRow[];
  cumulativeFeeUsd: number;
  pendingBuybackUsd: number;
  cumulativeBurnedSolarti: number;
  burnLogs: BurnTransaction[];
  circuitBreakerActive: boolean;
  onExecuteManualBurn: () => void;
}

export function LiquidityBurnView({
  ammPools,
  cexRows,
  cumulativeFeeUsd,
  pendingBuybackUsd,
  cumulativeBurnedSolarti,
  burnLogs,
  circuitBreakerActive,
  onExecuteManualBurn,
}: LiquidityBurnViewProps) {
  const [swapInputUsd, setSwapInputUsd] = useState(50_000);
  const [coinImgError, setCoinImgError] = useState(false);

  const totalPoolUsd = ammPools.reduce((acc, p) => acc + p.balanceUsd, 0);
  const estimatedSlippagePct = Math.min(0.09, Math.max(0.02, (swapInputUsd / totalPoolUsd) * 12));
  const convertedKrw = Math.round(swapInputUsd * FX_RATES.USD_TO_KRW * (1 - estimatedSlippagePct / 100));

  return (
    <div className="space-y-8">
      {/* 페이지 헤더 */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-[12.5px] font-medium text-slate-500">
            24시간 멀티스왑 AMM · Tier-1 CEX 유동성 방어 · Visa 수수료 연동 자동 소각
          </p>
          <h1 className="text-[24px] sm:text-[28px] font-bold tracking-[-0.025em] text-slate-950 mt-1">
            유동성 풀(AMM) · 마켓메이킹(MM) · SOLARTI 소각
          </h1>
        </div>

        <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-emerald-700 bg-emerald-50 px-3.5 py-2 rounded-xl self-start sm:self-auto">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          슬리피지 0.04% · 0.1% 미만 유지 중
        </span>
      </div>

      {/* 1. 24시간 멀티스왑 유동성 풀 현황 */}
      <section className="bg-[#F4F5F7] rounded-[24px] p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h2 className="text-[18px] font-bold text-slate-950">24시간 멀티스왑 유동성 풀 (KRW / USD / STUSD)</h2>
            <p className="text-[13px] text-slate-600 mt-0.5">
              실시간 환율 1 USD = 1,370.00 KRW · 1 STUSD = 1.0000 USD · 총 예치 유동성{' '}
              <strong className="text-slate-900 font-mono tabular-nums">
                ${totalPoolUsd.toLocaleString('en-US')}
              </strong>
            </p>
          </div>

          <div className="text-[12px] font-semibold text-indigo-700 bg-white px-3.5 py-2 rounded-xl self-start lg:self-auto font-mono tabular-nums">
            실시간 스왑 비율 KRW 30.4% · USD 32.9% · STUSD 36.7%
          </div>
        </div>

        {/* 3개 풀 카드 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {ammPools.map((pool) => (
            <div key={pool.id} className="bg-white rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between text-[12px]">
                <span className="font-bold text-slate-900">{pool.name}</span>
                <span className="font-mono tabular-nums text-indigo-600 font-semibold">
                  APY {pool.apy24h.toFixed(1)}%
                </span>
              </div>
              <p className="text-[22px] font-bold text-slate-950 font-mono tabular-nums">
                {pool.balanceDisplay}
              </p>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11.5px] text-slate-500">
                  <span>24시간 풀 가동률</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-800">
                    {pool.utilizationPct.toFixed(1)}%
                  </span>
                </div>
                <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full iridescent-gradient rounded-full"
                    style={{ width: `${pool.utilizationPct}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* 실시간 멀티스왑 슬리피지 견적 테스트 바 */}
        <div className="bg-white rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <ArrowRightLeft className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[13px] font-bold text-slate-950">기관 대량 스왑 슬리피지 시뮬레이션</p>
              <p className="text-[12px] text-slate-500">
                STUSD → KRW 즉시 정산 견적 (0.1% 미만 보장)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5 bg-[#F4F5F7] rounded-xl px-3 py-2">
              <span className="text-[12px] font-mono text-slate-500">STUSD</span>
              <input
                type="number"
                min={1000}
                max={1000000}
                step={10000}
                value={swapInputUsd}
                onChange={(e) => setSwapInputUsd(Math.max(1000, Number(e.target.value) || 1000))}
                aria-label="스왑 테스트 금액"
                className="w-24 text-right font-mono tabular-nums text-[13.5px] font-bold text-slate-950 bg-transparent focus:outline-none"
              />
            </div>
            <span className="text-slate-400">→</span>
            <div className="text-right font-mono tabular-nums">
              <p className="text-[14px] font-bold text-slate-950">
                ₩{convertedKrw.toLocaleString('ko-KR')}
              </p>
              <p className="text-[11px] text-emerald-700 font-semibold">
                예상 슬리피지 {estimatedSlippagePct.toFixed(3)}%
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Tier-1 CEX 마켓메이킹(MM) 모니터 */}
      <section className="bg-[#F4F5F7] rounded-[24px] p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-[18px] font-bold text-slate-950 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-indigo-600" />
              Tier-1 CEX 마켓메이킹(MM) 모니터
            </h2>
            <p className="text-[13px] text-slate-600 mt-0.5">
              글로벌 주요 거래소 호가 스프레드 및 ±2% 오더북 유동성 방어 상태를 실시간 점검합니다.
            </p>
          </div>
          <span className="text-[12px] font-semibold text-emerald-700 shrink-0">
            전 거래소 MM 봇 정상 가동
          </span>
        </div>

        <div className="bg-white rounded-2xl overflow-x-auto">
          <table className="w-full text-[13px]">
            <thead>
              <tr className="text-left text-[12px] text-slate-400 border-b border-slate-100">
                <th className="py-3.5 px-5 font-medium">거래소</th>
                <th className="py-3.5 px-4 font-medium">마켓 페어</th>
                <th className="py-3.5 px-4 font-medium text-right">호가 스프레드</th>
                <th className="py-3.5 px-4 font-medium text-right">24시간 거래량</th>
                <th className="py-3.5 px-4 font-medium text-right">±2% 호가 깊이</th>
                <th className="py-3.5 px-5 font-medium text-right">유동성 방어 상태</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {cexRows.map((row) => (
                <tr key={row.exchange} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3.5 px-5 font-bold text-slate-950 whitespace-nowrap">
                    {row.exchange}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-slate-600 whitespace-nowrap">
                    {row.pair}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-indigo-600 whitespace-nowrap">
                    {row.spreadPct.toFixed(2)}%
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-950 whitespace-nowrap">
                    ${row.volume24hUsd.toLocaleString('en-US')}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                    ${row.depth2PctUsd.toLocaleString('en-US')}
                  </td>
                  <td className="py-3.5 px-5 text-right font-semibold text-emerald-700 whitespace-nowrap">
                    {row.status}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 3. SOLARTI 자동 바이백 & 소각 트래커 */}
      <section className="bg-[#F4F5F7] rounded-[24px] p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-white p-1.5 shadow-[0_2px_8px_rgba(15,23,42,0.06)] flex items-center justify-center shrink-0">
              {!coinImgError ? (
                <img
                  src={SOLARTI_COIN_IMG}
                  alt="SOLARTI 토큰 엠블럼"
                  referrerPolicy="no-referrer"
                  onError={() => setCoinImgError(true)}
                  className="w-full h-full object-contain"
                />
              ) : (
                <Flame className="w-6 h-6 text-indigo-600" />
              )}
            </div>
            <div>
              <h2 className="text-[18px] font-bold text-slate-950">
                SOLARTI 자동 바이백 &amp; 소각 트래커
              </h2>
              <p className="text-[13px] text-slate-600 mt-0.5">
                모바일 앱 Visa 결제 수수료의 50%가 실시간 적립되어 시장가 바이백 및 온체인 영구 소각으로 직결됩니다.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={pendingBuybackUsd <= 0 || circuitBreakerActive}
            onClick={onExecuteManualBurn}
            className="min-h-[42px] px-4 py-2 rounded-xl iridescent-gradient text-white text-[13px] font-semibold flex items-center gap-2 hover:opacity-95 active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer whitespace-nowrap self-start lg:self-auto"
          >
            <Flame className="w-4 h-4 shrink-0" />
            <span>대기 풀 즉시 바이백·소각 실행</span>
          </button>
        </div>

        {/* 3개 실시간 동기화 KPI */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl p-5 space-y-1.5">
            <p className="text-[12px] font-medium text-slate-500">누적 Visa 결제 수수료 수익</p>
            <p className="text-[26px] font-bold text-slate-950 font-mono tabular-nums">
              ${cumulativeFeeUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
            <p className="text-[12px] text-slate-500">B2C 모바일 결제 시 실시간 증가</p>
          </div>

          <div className="bg-white rounded-2xl p-5 space-y-1.5">
            <p className="text-[12px] font-medium text-slate-500">자동 바이백 대기액 (수수료 50%)</p>
            <p className="text-[26px] font-bold iridescent-text font-mono tabular-nums">
              ${pendingBuybackUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
            <p className="text-[12px] text-indigo-600 font-medium font-mono tabular-nums">
              약 {Math.round(pendingBuybackUsd / FX_RATES.SOLARTI_PRICE_USD).toLocaleString('ko-KR')} SOLARTI 매입 예정
            </p>
          </div>

          <div className="bg-white rounded-2xl p-5 space-y-1.5">
            <p className="text-[12px] font-medium text-slate-500">누적 영구 소각 수량</p>
            <p className="text-[26px] font-bold text-slate-950 font-mono tabular-nums">
              {cumulativeBurnedSolarti.toLocaleString('en-US', { maximumFractionDigits: 2 })}{' '}
              <span className="text-[14px] font-semibold text-slate-500">SOLARTI</span>
            </p>
            <p className="text-[12px] text-emerald-700 font-medium">
              소각 주소(0x000...dEaD) 전송 완료
            </p>
          </div>
        </div>

        {/* 온체인 소각 트랜잭션 해시 로그 */}
        <div className="bg-white rounded-2xl overflow-x-auto">
          <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
            <p className="text-[13px] font-bold text-slate-900">온체인 소각 트랜잭션 해시 로그</p>
            <span className="text-[11.5px] font-mono text-slate-400">
              기준가 1 SOLARTI = ${FX_RATES.SOLARTI_PRICE_USD.toFixed(2)}
            </span>
          </div>
          <table className="w-full text-[12.5px]">
            <thead>
              <tr className="text-left text-[11.5px] text-slate-400 border-b border-slate-100">
                <th className="py-3 px-5 font-medium">시각</th>
                <th className="py-3 px-4 font-medium">유입 경로</th>
                <th className="py-3 px-4 font-medium">네트워크</th>
                <th className="py-3 px-4 font-medium text-right">소각 수량</th>
                <th className="py-3 px-4 font-medium text-right">바이백 금액</th>
                <th className="py-3 px-5 font-medium text-right">트랜잭션 해시</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {burnLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-5 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                    {log.timestamp}
                  </td>
                  <td className="py-3 px-4 text-slate-800 font-medium whitespace-nowrap">
                    {log.source}
                  </td>
                  <td className="py-3 px-4 font-mono font-semibold text-indigo-600 whitespace-nowrap">
                    {log.chain}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-slate-950 whitespace-nowrap">
                    {log.burnedSolarti.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}{' '}
                    SOLARTI
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                    ${log.usdValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  <td className="py-3 px-5 text-right font-mono text-slate-500 whitespace-nowrap">
                    {log.txHash.slice(0, 12)}...{log.txHash.slice(-6)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
