/**
 * ============================================================================
 * Global Solartique — 9대 심층 방어(Defense-in-Depth) 보안 보강 & 2인 교차 승인 패널
 * ============================================================================
 * [설계 목적]
 * - 4-Zone 12-Node 아키텍처에 대해 식별된 5대 외부 공격 벡터(DEF-01 ~ DEF-05)와
 *   4대 기관급 거버넌스·컴플라이언스 보강 레이어(GOV-06 ~ GOV-09)를 실시간으로 점검하고
 *   토폴로지 노드와 1:1 연동합니다.
 * - 주요 인터랙션:
 *   1) 필터링: '전체 9' | '5대 외부 공격 방어' | '4대 기관 보강 레이어'
 *   2) 정기 카오스 레드팀 일괄 점검: SOLTI(솔티) 보안 스캔 애니메이션과 함께 9개 레이어
 *      전수 무결성 검증을 실행하고 NOC 다크 터미널에 감사 로그를 기록합니다.
 *   3) 어드민 2인 교차 승인 (Four-Eyes Principle) FIDO2 시뮬레이터:
 *      서킷브레이커 해제·고객 동결 해제 등 고위험 어드민 조치 시 보안 책임자 A와
 *      준법 감시인 B의 물리 FIDO2 하드웨어 키 2인 서명을 요구하는 정책을 시연합니다.
 *   4) 방어 카드 클릭 시 해당 보안 통제가 적용된 핵심 인프라 노드로 토폴로지/인스펙터를 자동 포커스합니다.
 */
import { useState } from 'react';
import {
  CheckCircle2,
  Fingerprint,
  KeyRound,
  Lock,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  NOC_NODE_MAP,
  SECURITY_HARDENING_LAYERS,
  type NocLogEntry,
  type NocNodeId,
} from '../../data/nocTopology';
import { SoltiLoader } from '../SoltiLoader';

interface NocSecurityHardeningPanelProps {
  selectedNodeId: NocNodeId;
  onFocusNode: (nodeId: NocNodeId) => void;
  onPushLog: (
    category: 'payment' | 'security',
    level: NocLogEntry['level'],
    nodeTag: string,
    message: string,
  ) => void;
  fourEyesVerified: boolean;
  onFourEyesChange: (verified: boolean) => void;
  onChaosAuditComplete: (timestamp: string) => void;
}

export function NocSecurityHardeningPanel({
  selectedNodeId,
  onFocusNode,
  onPushLog,
  fourEyesVerified,
  onFourEyesChange,
  onChaosAuditComplete,
}: NocSecurityHardeningPanelProps) {
  const [filter, setFilter] = useState<'all' | 'attack_defense' | 'institutional_layer'>('all');
  const [isRunningChaos, setIsRunningChaos] = useState<boolean>(false);
  const [lastAuditTime, setLastAuditTime] = useState<string>('09:12:04');

  // Four-Eyes 2인 교차 승인 개별 FIDO2 서명자 상태
  const [signerA, setSignerA] = useState<boolean>(fourEyesVerified);
  const [signerB, setSignerB] = useState<boolean>(fourEyesVerified);

  const visibleLayers =
    filter === 'all'
      ? SECURITY_HARDENING_LAYERS
      : SECURITY_HARDENING_LAYERS.filter((layer) => layer.category === filter);

  /**
   * 9대 심층 방어 카오스 레드팀(Chaos Red-Team) 일괄 모의 침투 점검 실행
   * - 약 1.35초간 솔티(SOLTI) 레이더 스캔 애니메이션을 노출한 뒤,
   *   9개 방어 계층 전수 통과 결과를 NOC 감사 터미널과 백서 컨텍스트에 반영합니다.
   */
  const handleRunChaosAudit = () => {
    if (isRunningChaos) return;
    setIsRunningChaos(true);
    onPushLog(
      'security',
      'INFO',
      'RED-TEAM',
      'Chaos Red-Team 9-Layer automated penetration audit started (DPoP · Oracle CB · MEV · KMS)',
    );

    window.setTimeout(() => {
      const ts = new Date().toTimeString().slice(0, 8);
      setIsRunningChaos(false);
      setLastAuditTime(ts);
      onChaosAuditComplete(ts);
      onPushLog(
        'security',
        'INFO',
        'RED-TEAM',
        `Chaos Red-Team 9/9 PASSED (${ts}) · 0 bypasses · OTel PII scrubber & ZK PoR verified`,
      );
    }, 1350);
  };

  /** 보안 책임자 A(1차) 또는 준법 감시인 B(2차) FIDO2 물리 키 서명 핸들러 */
  const handleToggleSigner = (who: 'A' | 'B') => {
    const nextA = who === 'A' ? !signerA : signerA;
    const nextB = who === 'B' ? !signerB : signerB;
    setSignerA(nextA);
    setSignerB(nextB);

    const bothSigned = nextA && nextB;
    onFourEyesChange(bothSigned);

    if (bothSigned) {
      onPushLog(
        'security',
        'INFO',
        '4-EYES-FIDO2',
        'Admin Four-Eyes 2-of-2 FIDO2 quorum VERIFIED (보안 책임자 A + 준법 감시인 B) · High-risk action unlocked',
      );
    } else if (nextA || nextB) {
      onPushLog(
        'security',
        'WARN',
        '4-EYES-FIDO2',
        `Admin Four-Eyes partial signature (1/2: ${nextA ? '보안 책임자 A' : '준법 감시인 B'}) · Awaiting 2nd hardware key`,
      );
    } else {
      onPushLog(
        'security',
        'INFO',
        '4-EYES-FIDO2',
        'Admin Four-Eyes approval session reset to locked state (0/2)',
      );
    }
  };

  const handleResetFourEyes = () => {
    setSignerA(false);
    setSignerB(false);
    onFourEyesChange(false);
    onPushLog(
      'security',
      'INFO',
      '4-EYES-FIDO2',
      'Admin Four-Eyes quorum locked (0/2) · Privileged controls re-sealed',
    );
  };

  return (
    <section
      aria-label="9대 심층 방어 보안 보강 매트릭스"
      className="bg-[#F4F5F7] rounded-[26px] p-5 sm:p-6 space-y-5"
    >
      {/* 상단 헤더 & 필터 & 카오스 레드팀 일괄 점검 버튼 */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold px-2.5 py-1 rounded-lg bg-indigo-100 text-indigo-700">
              <ShieldCheck className="w-3.5 h-3.5" />
              DEFENSE-IN-DEPTH 9/9 ACTIVE
            </span>
            <span className="text-[11px] font-mono text-slate-500 tabular-nums">
              최근 카오스 레드팀 검증 {lastAuditTime}
            </span>
          </div>
          <h2 className="text-[19px] sm:text-[21px] font-bold tracking-[-0.02em] text-slate-950">
            9대 심층 방어(Defense-in-Depth) 보안 보강 매트릭스
          </h2>
          <p className="text-[12.5px] text-slate-600">
            외부 공격 경로 5대 방어책과 4대 기관급 거버넌스 보강 레이어가 12개 노드에 통합 적용되어 있으며,
            카드를 클릭하면 해당 인프라 노드의 상세 스펙을 즉시 확인할 수 있습니다.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* 필터 세그먼트 */}
          <div className="flex items-center p-1 bg-white rounded-xl text-[11.5px] font-semibold">
            {(
              [
                { id: 'all', label: '전체 9' },
                { id: 'attack_defense', label: '5대 공격 방어' },
                { id: 'institutional_layer', label: '4대 기관 보강' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-2.5 py-1.5 rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  filter === tab.id
                    ? 'bg-slate-950 text-white'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* 정기 카오스 레드팀 일괄 점검 트리거 */}
          <button
            type="button"
            onClick={handleRunChaosAudit}
            disabled={isRunningChaos}
            className="min-h-[38px] px-3.5 rounded-xl iridescent-gradient text-white text-[12px] font-semibold inline-flex items-center gap-1.5 hover:opacity-95 disabled:opacity-60 transition-opacity whitespace-nowrap cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isRunningChaos ? '레드팀 검증 중...' : '카오스 레드팀 일괄 점검'}</span>
          </button>
        </div>
      </div>

      {/* 솔티(SOLTI) 카오스 레드팀 실시간 검증 오버레이 배너 */}
      {isRunningChaos && (
        <div className="bg-white rounded-[22px] p-4 flex flex-col sm:flex-row items-center justify-between gap-4 border border-indigo-100">
          <SoltiLoader
            compact
            mode="security"
            label="솔티가 9대 심층 방어(DPoP · 오라클 CB · MEV · KMS)를 전수 모의 침투 검증하고 있어요..."
            sublabel="KCAT Zero-IP · App Attest · AI-FDS Velocity Cap · 1-Block Pause Guardian · OTel PII Scrubber"
            className="shadow-none bg-transparent p-0"
          />
          <span className="font-mono text-[11.5px] font-bold text-indigo-600 shrink-0">
            CHAOS AUDIT · 9 LAYERS
          </span>
        </div>
      )}

      {/* 인터랙티브 어드민 2인 교차 승인 (Four-Eyes Principle) FIDO2 검증 바 */}
      <div className="bg-white rounded-[22px] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold px-2 py-0.5 rounded-md bg-violet-100 text-violet-700">
              <Lock className="w-3 h-3" />
              GOV-06 · FOUR-EYES PRINCIPLE
            </span>
            <span
              className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded-md ${
                fourEyesVerified
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {fourEyesVerified ? '2/2 교차 승인 완료 (고위험 조치 인가)' : '단독 변경 차단 중 (2인 FIDO2 필수)'}
            </span>
          </div>
          <p className="text-[13.5px] font-bold text-slate-950">
            어드민 2인 교차 승인 (Four-Eyes) 물리 FIDO2 하드웨어 키 서명 시뮬레이터
          </p>
          <p className="text-[12px] text-slate-500">
            1원 서킷브레이커 해제·고객 계정 동결 해제·MPC 정책 변경 등 특권 작업은 단독 실행이 불가능하며
            서로 다른 2명의 하드웨어 보안 키 서명이 모두 충족되어야 인가됩니다.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleToggleSigner('A')}
            className={`min-h-[38px] px-3 rounded-xl text-[12px] font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
              signerA
                ? 'bg-emerald-600 text-white'
                : 'bg-[#F4F5F7] text-slate-800 hover:bg-slate-200'
            }`}
          >
            <Fingerprint className="w-3.5 h-3.5" />
            <span>{signerA ? '1차 서명 완료 · 보안 책임자 A' : '1차 FIDO2 · 보안 책임자 A'}</span>
          </button>

          <button
            type="button"
            onClick={() => handleToggleSigner('B')}
            className={`min-h-[38px] px-3 rounded-xl text-[12px] font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
              signerB
                ? 'bg-emerald-600 text-white'
                : 'bg-[#F4F5F7] text-slate-800 hover:bg-slate-200'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>{signerB ? '2차 서명 완료 · 준법 감시인 B' : '2차 FIDO2 · 준법 감시인 B'}</span>
          </button>

          {(signerA || signerB) && (
            <button
              type="button"
              onClick={handleResetFourEyes}
              title="서명 세션 잠금 초기화"
              className="min-h-[38px] px-2.5 rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900 transition-colors inline-flex items-center gap-1 text-[11.5px] font-semibold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>잠금</span>
            </button>
          )}
        </div>
      </div>

      {/* 9대 심층 방어 매트릭스 카드 그리드 (클릭 시 관련 NOC 노드 포커스) */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
        {visibleLayers.map((layer) => {
          const primaryNodeId = layer.relatedNodes[0];
          const isFocused = layer.relatedNodes.includes(selectedNodeId);
          const isAttackDefense = layer.category === 'attack_defense';

          return (
            <button
              key={layer.id}
              type="button"
              onClick={() => onFocusNode(primaryNodeId)}
              className={`text-left bg-white rounded-[20px] p-4 space-y-2.5 transition-all cursor-pointer border ${
                isFocused
                  ? 'border-indigo-500 ring-2 ring-indigo-500/15 shadow-[0_8px_20px_-12px_rgba(99,102,241,0.45)]'
                  : 'border-transparent hover:border-slate-200'
              }`}
            >
              {/* 상단 코드 + 카테고리 + 검증 상태 */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span
                    className={`font-mono text-[10.5px] font-bold px-2 py-0.5 rounded-md ${
                      isAttackDefense
                        ? 'bg-rose-50 text-rose-700'
                        : 'bg-indigo-50 text-indigo-700'
                    }`}
                  >
                    {layer.code}
                  </span>
                  <span className="text-[10.5px] font-semibold text-slate-400">
                    {layer.zoneLabel} · {isAttackDefense ? '외부 공격 방어' : '기관 보강 레이어'}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 text-[10.5px] font-mono font-bold text-emerald-700">
                  <CheckCircle2 className="w-3 h-3" />
                  ACTIVE
                </span>
              </div>

              {/* 제목 */}
              <h3 className="text-[14px] font-bold text-slate-950 leading-snug">{layer.title}</h3>

              {/* 위협 시나리오 요약 */}
              <div className="rounded-xl bg-[#F8FAFC] px-3 py-2 text-[11.5px] leading-relaxed text-slate-600">
                <span className="font-bold text-rose-600 inline-flex items-center gap-1 mr-1">
                  <ShieldAlert className="w-3 h-3 inline" />
                  위협:
                </span>
                {layer.threatVector}
              </div>

              {/* 적용된 방어 통제 */}
              <p className="text-[12px] leading-relaxed text-slate-700">
                <strong className="text-indigo-700">방어책:</strong> {layer.defenseMechanism}
              </p>

              {/* 하단 KPI 배지 + 연동 노드 */}
              <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
                <span className="font-mono font-bold text-emerald-700">{layer.policyMetric}</span>
                <div className="flex items-center gap-1">
                  {layer.relatedNodes.map((nid) => (
                    <span
                      key={nid}
                      className={`font-mono text-[10px] px-1.5 py-0.5 rounded-md ${
                        nid === selectedNodeId
                          ? 'bg-indigo-600 text-white font-bold'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {NOC_NODE_MAP[nid].indexLabel}
                    </span>
                  ))}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
