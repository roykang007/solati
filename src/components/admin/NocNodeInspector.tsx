/**
 * ============================================================================
 * Global Solartique — NOC 노드 상세 인스펙터 & 다크 슬레이트 관제 이벤트 터미널
 * ============================================================================
 * [주요 기능]
 * - 좌측 SVG 토폴로지에서 선택한 12개 노드 중 하나의 역할·실시간 CPU·응답 지연·
 *   HW 구성·SW 스택·장애 대응(Failover) 전략을 즉시 조회합니다.
 * - 시나리오 상태(정상 / Visa 7단계 / DDoS 방어 / 오토스케일 ×2.4 / 오라클·분할·MEV 방어)에
 *   맞춰 노드별 상태 배지와 부하 지표를 실시간 반영합니다.
 * - 하단 다크 슬레이트(#0F172A) 터미널에서 OpenTelemetry(PII 마스킹 완료) · ClickHouse WORM
 *   관제 로그를 '전체 | 결제 | 보안' 필터로 실시간 추적합니다.
 */
import { useState } from 'react';
import { Cpu, Layers, ShieldAlert, ShieldCheck, Terminal, Wrench } from 'lucide-react';
import {
  NOC_NODE_MAP,
  type NocLogEntry,
  type NocNodeId,
  type NocScale,
  type NocScenario,
} from '../../data/nocTopology';

interface NocNodeInspectorProps {
  selectedNodeId: NocNodeId;
  scale: NocScale;
  scenario: NocScenario;
  logs: NocLogEntry[];
}

export function NocNodeInspector({
  selectedNodeId,
  scale,
  scenario,
  logs,
}: NocNodeInspectorProps) {
  const [logFilter, setLogFilter] = useState<'all' | 'payment' | 'security'>('all');
  const node = NOC_NODE_MAP[selectedNodeId];

  // 규모 및 5가지 시나리오에 따른 실시간 CPU · 응답 지연 계산
  const scaleCpuBonus = scale === '100m' ? 14 : scale === '1m' ? 7 : 0;
  const isUnderAttack =
    scenario === 'ddos_defense' && (node.id === 'waf-ddos' || node.id === 'kcat-gw');
  const isScaling = scenario === 'autoscale_surge' && Boolean(node.autoScalable);
  const isDeepDefenseActive =
    scenario === 'oracle_mev_defense' &&
    (node.id === 'visa-engine' ||
      node.id === 'ai-fds' ||
      node.id === 'redis' ||
      node.id === 'l2-rpc' ||
      node.id === 'mpc-hsm');

  const liveCpuPct = Math.min(
    94,
    node.baseCpuPct +
      scaleCpuBonus +
      (isUnderAttack ? 34 : 0) +
      (isDeepDefenseActive ? 22 : 0) +
      (scenario === 'autoscale_surge' ? (isScaling ? 18 : 11) : 0),
  );

  const liveLatencyMs = isUnderAttack
    ? Math.round(node.baseLatencyMs * 1.18)
    : isDeepDefenseActive
      ? Math.round(node.baseLatencyMs * 1.12)
      : scenario === 'autoscale_surge'
        ? Math.round(node.baseLatencyMs * (isScaling ? 1.1 : 1.06))
        : node.baseLatencyMs;

  const filteredLogs =
    logFilter === 'all' ? logs : logs.filter((entry) => entry.category === logFilter);

  return (
    <div className="space-y-4">
      {/* 상단: 선택된 노드 상세 인스펙터 */}
      <section className="bg-[#F4F5F7] rounded-[24px] p-5 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] font-mono font-bold text-indigo-600">{node.zoneTitle}</p>
            <h2 className="text-[17px] font-bold text-slate-950 mt-0.5 truncate">
              {node.indexLabel} {node.name}
            </h2>
          </div>
          <span
            className={`text-[11px] font-mono font-bold px-2.5 py-1 rounded-lg shrink-0 ${
              isUnderAttack
                ? 'bg-rose-100 text-rose-700'
                : isDeepDefenseActive
                  ? 'bg-violet-100 text-violet-700'
                  : isScaling
                    ? 'bg-indigo-100 text-indigo-700'
                    : 'bg-emerald-100 text-emerald-700'
            }`}
          >
            {isUnderAttack
              ? 'DDoS 방어 중'
              : isDeepDefenseActive
                ? 'DEFENSE ACTIVE'
                : isScaling
                  ? 'AUTO ×2.4'
                  : 'HEALTHY'}
          </span>
        </div>

        {/* 역할 요약 */}
        <div className="bg-white rounded-2xl p-3.5 text-[12.5px] leading-relaxed text-slate-700">
          {node.roleSummary}
        </div>

        {/* 실시간 CPU · 응답 지연 게이지 */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="bg-white rounded-2xl p-3.5 space-y-2">
            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span className="font-semibold">실시간 CPU</span>
              <span className="font-mono font-bold text-slate-900 tabular-nums">{liveCpuPct}%</span>
            </div>
            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  liveCpuPct >= 75
                    ? 'bg-rose-500'
                    : liveCpuPct >= 55
                      ? 'bg-amber-500'
                      : 'iridescent-gradient'
                }`}
                style={{ width: `${liveCpuPct}%` }}
              />
            </div>
          </div>

          <div className="bg-white rounded-2xl p-3.5 space-y-2">
            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span className="font-semibold">응답 지연</span>
              <span className="font-mono font-bold text-indigo-600 tabular-nums">
                {liveLatencyMs} ms
              </span>
            </div>
            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(8, Math.round((liveLatencyMs / 260) * 100)))}%` }}
              />
            </div>
          </div>
        </div>

        {/* HW / SW / Failover 3단 스펙 */}
        <div className="space-y-2 text-[12px]">
          <div className="bg-white rounded-2xl p-3.5 space-y-1">
            <p className="font-bold text-slate-900 flex items-center gap-1.5 text-[11.5px]">
              <Cpu className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
              <span>하드웨어(HW) 구성</span>
            </p>
            <p className="text-slate-600 leading-snug">{node.hwSpec}</p>
          </div>

          <div className="bg-white rounded-2xl p-3.5 space-y-1">
            <p className="font-bold text-slate-900 flex items-center gap-1.5 text-[11.5px]">
              <Layers className="w-3.5 h-3.5 text-violet-600 shrink-0" />
              <span>소프트웨어(SW) 스택</span>
            </p>
            <p className="text-slate-600 leading-snug">{node.swStack}</p>
          </div>

          <div className="bg-white rounded-2xl p-3.5 space-y-1">
            <p className="font-bold text-slate-900 flex items-center gap-1.5 text-[11.5px]">
              {isUnderAttack ? (
                <ShieldAlert className="w-3.5 h-3.5 text-rose-600 shrink-0" />
              ) : (
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              )}
              <span>장애 대응(Failover) 전략</span>
            </p>
            <p className="text-slate-600 leading-snug">{node.failoverStrategy}</p>
          </div>
        </div>
      </section>

      {/* 하단: 다크 슬레이트(#0F172A) 터미널 실시간 관제 이벤트 스트림 */}
      <section className="bg-[#0F172A] text-slate-200 rounded-[24px] p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Terminal className="w-4 h-4 text-indigo-400 shrink-0" />
            <h3 className="text-[13px] font-bold text-white truncate">실시간 관제 이벤트 스트림</h3>
          </div>

          <div className="flex items-center gap-1 bg-slate-800/90 p-0.5 rounded-lg text-[11px] font-semibold shrink-0">
            {(
              [
                { id: 'all', label: '전체' },
                { id: 'payment', label: '결제' },
                { id: 'security', label: '보안' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setLogFilter(tab.id)}
                className={`px-2 py-1 rounded-md transition-colors cursor-pointer ${
                  logFilter === tab.id
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="font-mono text-[11px] space-y-2 max-h-[250px] overflow-y-auto pr-1 phone-scroll">
          {filteredLogs.map((log) => (
            <div
              key={log.id}
              className="rounded-xl bg-slate-900/90 border border-slate-800/90 px-3 py-2 space-y-0.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span
                    className={`font-bold ${
                      log.level === 'BLOCK'
                        ? 'text-rose-400'
                        : log.level === 'SCALE'
                          ? 'text-amber-400'
                          : log.level === 'WARN'
                            ? 'text-amber-300'
                            : 'text-emerald-400'
                    }`}
                  >
                    [{log.level}]
                  </span>
                  <span className="text-indigo-300 font-semibold">{log.nodeTag}</span>
                </div>
                <span className="text-slate-500 tabular-nums">{log.timestamp}</span>
              </div>
              <p className="text-slate-300 leading-relaxed break-words">{log.message}</p>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between pt-1 border-t border-slate-800 text-[10.5px] font-mono text-slate-400">
          <span className="inline-flex items-center gap-1">
            <Wrench className="w-3 h-3 text-slate-500" />
            ClickHouse WORM · OpenTelemetry
          </span>
          <span className="tabular-nums">{filteredLogs.length} events</span>
        </div>
      </section>
    </div>
  );
}
