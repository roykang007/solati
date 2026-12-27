/**
 * ============================================================================
 * Global Solartique — 4-Zone 12-Node 실시간 NOC 데이터 흐름 SVG 토폴로지 엔진
 * ============================================================================
 * [아키텍처 설명]
 * - requestAnimationFrame(RAF) 기반의 3차 베지어 곡선(Cubic Bézier) 패킷 엔진으로
 *   결제(Indigo), 원장·DB(Emerald), 정산·추적(Gold), 공격 차단(Rose), 심층 방어(Violet)
 *   패킷이 4개 보안 Zone과 12개 인프라 노드 사이를 실시간으로 이동합니다.
 * - 5가지 시나리오 상태 머신:
 *   1) normal: 전 구간 정상 순환
 *   2) visa_trace: 단일 골드 결제 패킷 7단계 순차 추적 (0.78s)
 *   3) ddos_defense: ZONE 1(WAF·KCAT) 경계에서 공격 패킷 즉시 소멸 (내부 ZONE 2~4 무영향)
 *   4) autoscale_surge: TPS ×2.4 폭주 및 K8s/Redis/CockroachDB 자동 확장 시각화
 *   5) oracle_mev_defense: 분할결제 속도 제한(Velocity Cap)·다중 오라클 ±2% 서킷브레이커·
 *      MEV 0.1% 슬리피지 하드캡 & 온체인 1블록 자동 Pause 가디언 작동 시각화
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  NOC_EDGES,
  NOC_NODES,
  NOC_NODE_MAP,
  NOC_ZONES,
  NODE_H,
  NODE_W,
  VISA_TRACE_STEPS,
  type NocEdgeSpec,
  type NocNodeId,
  type NocScenario,
} from '../../data/nocTopology';

interface Point {
  x: number;
  y: number;
}

interface CubicCurve {
  p0: Point;
  p1: Point;
  p2: Point;
  p3: Point;
  d: string;
}

interface AnimatedPacket {
  id: string;
  edgeId: string;
  curve: CubicCurve;
  t: number;
  speed: number; // 초당 곡선 진행률 (0.0 ~ 1.0)
  color: string;
  radius: number;
  isAttack?: boolean;
  blockedTarget?: NocNodeId;
  burstColor?: string;
}

interface ImpactBurst {
  id: string;
  x: number;
  y: number;
  age: number; // 0 -> 1 파동 소멸 진행률
  color: string;
}

interface NocTopologySvgProps {
  scenario: NocScenario;
  isPlaying: boolean;
  selectedNodeId: NocNodeId;
  onSelectNode: (id: NocNodeId) => void;
  traceTriggerKey: number;
  activeTraceStep: number;
  onTraceStepChange: (stepIdx: number) => void;
  onDdosBlockedIncrement: (count: number) => void;
}

/**
 * 두 노드 간 SVG 3차 베지어 곡선을 계산합니다.
 * - 같은 Zone 내 노드는 수평 곡선으로, 서로 다른 Zone 간 노드는 수직/대각선 S-커브로 연결합니다.
 */
function getEdgeCurve(fromId: NocNodeId, toId: NocNodeId): CubicCurve {
  const from = NOC_NODE_MAP[fromId];
  const to = NOC_NODE_MAP[toId];

  // 동일 Zone 내부 수평 연결
  if (from.zone === to.zone) {
    const leftToRight = from.x < to.x;
    const p0: Point = {
      x: leftToRight ? from.x + NODE_W : from.x,
      y: from.y + NODE_H / 2,
    };
    const p3: Point = {
      x: leftToRight ? to.x : to.x + NODE_W,
      y: to.y + NODE_H / 2,
    };
    const midX = (p0.x + p3.x) / 2;
    const p1: Point = { x: midX, y: p0.y };
    const p2: Point = { x: midX, y: p3.y };
    return {
      p0,
      p1,
      p2,
      p3,
      d: `M ${p0.x} ${p0.y} C ${p1.x} ${p1.y}, ${p2.x} ${p2.y}, ${p3.x} ${p3.y}`,
    };
  }

  // 서로 다른 Zone 간 수직/대각선 S-커브 연결
  const p0: Point = {
    x: from.x + NODE_W / 2,
    y: from.y + NODE_H,
  };
  const p3: Point = {
    x: to.x + NODE_W / 2,
    y: to.y,
  };
  const dy = (p3.y - p0.y) * 0.52;
  const p1: Point = { x: p0.x, y: p0.y + dy };
  const p2: Point = { x: p3.x, y: p3.y - dy };

  return {
    p0,
    p1,
    p2,
    p3,
    d: `M ${p0.x} ${p0.y} C ${p1.x} ${p1.y}, ${p2.x} ${p2.y}, ${p3.x} ${p3.y}`,
  };
}

/** 3차 베지어 곡선 위 t 시점(0~1)의 좌표를 보간합니다. */
function evalCubicBezier(curve: CubicCurve, t: number): Point {
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;
  return {
    x: uuu * curve.p0.x + 3 * uu * t * curve.p1.x + 3 * u * tt * curve.p2.x + ttt * curve.p3.x,
    y: uuu * curve.p0.y + 3 * uu * t * curve.p1.y + 3 * u * tt * curve.p2.y + ttt * curve.p3.y,
  };
}

const COLOR_BY_KIND: Record<NocEdgeSpec['kind'], string> = {
  payment: '#6366F1',
  ledger: '#10B981',
  settlement: '#F59E0B',
  attack: '#E11D48',
};

/**
 * 시나리오별 초기 패킷 풀을 생성합니다.
 * - ddos_defense: ZONE 1 경계(e-pos-waf, e-waf-kcat)에 적색 공격 패킷 집중 배치
 * - oracle_mev_defense: 분할결제(visa-engine)·오라클 시세조작(redis)·MEV 샌드위치(l2-rpc)
 *   시도 패킷을 배치하고 각 심층 방어 게이트에서 즉시 격리·리버트 파동을 발생시킵니다.
 */
function seedPackets(
  scenario: NocScenario,
  edgeCurveMap: Record<string, CubicCurve>,
): AnimatedPacket[] {
  const packets: AnimatedPacket[] = [];

  if (scenario === 'visa_trace') {
    // 7단계 단일 골드 추적 패킷은 RAF 루프 내부에서 별도 제어
    return [];
  }

  const speedMultiplier = scenario === 'autoscale_surge' ? 1.85 : 1.0;
  const copiesPerEdge = scenario === 'autoscale_surge' ? 2 : 1;

  for (const edge of NOC_EDGES) {
    // 시나리오 3: DDoS 방어 (ZONE 1 경계에서 100% 차단·소멸)
    if (scenario === 'ddos_defense' && (edge.id === 'e-pos-waf' || edge.id === 'e-waf-kcat')) {
      const count = edge.id === 'e-pos-waf' ? 4 : 3;
      for (let i = 0; i < count; i++) {
        packets.push({
          id: `atk-${edge.id}-${i}`,
          edgeId: edge.id,
          curve: edgeCurveMap[edge.id],
          t: i / count,
          speed: 0.95 + (i % 2) * 0.25,
          color: '#E11D48',
          radius: 4.5,
          isAttack: true,
          blockedTarget: edge.to,
          burstColor: '#E11D48',
        });
      }
      continue;
    }

    // 시나리오 5: 오라클 조작 · 분할결제(Smurfing) · MEV 샌드위치 심층 방어
    if (
      scenario === 'oracle_mev_defense' &&
      (edge.id === 'e-apigw-engine' || edge.id === 'e-engine-redis' || edge.id === 'e-mpc-l2')
    ) {
      for (let i = 0; i < 2; i++) {
        packets.push({
          id: `def-${edge.id}-${i}`,
          edgeId: edge.id,
          curve: edgeCurveMap[edge.id],
          t: i * 0.5,
          speed: 0.82 + i * 0.14,
          color: '#E11D48',
          radius: 4.4,
          isAttack: true,
          blockedTarget: edge.to,
          burstColor: '#8B5CF6',
        });
      }
      // 정상 트래픽은 심층 방어 게이트 통과 후 정상 순환
      packets.push({
        id: `clean-${edge.id}`,
        edgeId: edge.id,
        curve: edgeCurveMap[edge.id],
        t: 0.25,
        speed: 0.48,
        color: COLOR_BY_KIND[edge.kind],
        radius: 3.6,
      });
      continue;
    }

    for (let c = 0; c < copiesPerEdge; c++) {
      packets.push({
        id: `pkt-${edge.id}-${c}`,
        edgeId: edge.id,
        curve: edgeCurveMap[edge.id],
        t: (Math.random() * 0.7 + c * 0.5) % 1,
        speed: (0.42 + (edge.kind === 'payment' ? 0.12 : 0.04)) * speedMultiplier,
        color: COLOR_BY_KIND[edge.kind],
        radius: scenario === 'autoscale_surge' ? 4.2 : 3.8,
      });
    }
  }

  return packets;
}

export function NocTopologySvg({
  scenario,
  isPlaying,
  selectedNodeId,
  onSelectNode,
  traceTriggerKey,
  activeTraceStep,
  onTraceStepChange,
  onDdosBlockedIncrement,
}: NocTopologySvgProps) {
  const edgeCurves = useMemo(() => {
    const map: Record<string, CubicCurve> = {};
    for (const edge of NOC_EDGES) {
      map[edge.id] = getEdgeCurve(edge.from, edge.to);
    }
    return map;
  }, []);

  const traceCurves = useMemo(
    () => VISA_TRACE_STEPS.map((step) => getEdgeCurve(step.from, step.to)),
    [],
  );

  const [renderedPackets, setRenderedPackets] = useState<
    { id: string; x: number; y: number; tailX: number; tailY: number; color: string; radius: number }[]
  >([]);
  const [bursts, setBursts] = useState<ImpactBurst[]>([]);
  const [tracePacketPos, setTracePacketPos] = useState<{
    x: number;
    y: number;
    tailX: number;
    tailY: number;
  } | null>(null);

  const packetsRef = useRef<AnimatedPacket[]>([]);
  const burstsRef = useRef<ImpactBurst[]>([]);
  const traceClockRef = useRef<{ stepIdx: number; t: number }>({ stepIdx: 0, t: 0 });
  const reportedStepRef = useRef<number>(0);
  const blockedAccRef = useRef<number>(0);

  // Re-seed packets whenever scenario or explicit trace trigger resets
  useEffect(() => {
    packetsRef.current = seedPackets(scenario, edgeCurves);
    burstsRef.current = [];
    traceClockRef.current = { stepIdx: 0, t: 0 };
    reportedStepRef.current = 0;
    if (scenario === 'visa_trace') {
      onTraceStepChange(0);
    } else {
      setTracePacketPos(null);
    }
  }, [scenario, edgeCurves, traceTriggerKey, onTraceStepChange]);

  // Real requestAnimationFrame loop driving SVG packets smoothly
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.06, (now - lastTs) / 1000);
      lastTs = now;

      if (scenario === 'visa_trace') {
        const clock = traceClockRef.current;
        clock.t += dt * 0.88; // ~1.13s visual pacing per step so user can clearly follow all 7 hops
        if (clock.t >= 1) {
          clock.t = 0;
          clock.stepIdx = (clock.stepIdx + 1) % VISA_TRACE_STEPS.length;
        }
        if (reportedStepRef.current !== clock.stepIdx) {
          reportedStepRef.current = clock.stepIdx;
          onTraceStepChange(clock.stepIdx);
        }

        const curve = traceCurves[clock.stepIdx];
        const pt = evalCubicBezier(curve, clock.t);
        const tailPt = evalCubicBezier(curve, Math.max(0, clock.t - 0.12));
        setTracePacketPos({ x: pt.x, y: pt.y, tailX: tailPt.x, tailY: tailPt.y });
        setRenderedPackets([]);
        setBursts([]);
      } else {
        let newBlocks = 0;
        const nextRendered: {
          id: string;
          x: number;
          y: number;
          tailX: number;
          tailY: number;
          color: string;
          radius: number;
        }[] = [];

        for (const p of packetsRef.current) {
          p.t += dt * p.speed;
          if (p.t >= 1) {
            p.t = p.t % 1;
            if (p.isAttack && p.blockedTarget) {
              const target = NOC_NODE_MAP[p.blockedTarget];
              burstsRef.current.push({
                id: `b-${now}-${Math.random()}`,
                x:
                  p.blockedTarget === 'waf-ddos' || p.blockedTarget === 'kcat-gw'
                    ? target.x + 6
                    : target.x + NODE_W / 2,
                y:
                  p.blockedTarget === 'waf-ddos' || p.blockedTarget === 'kcat-gw'
                    ? target.y + NODE_H / 2
                    : target.y + 8,
                age: 0,
                color: p.burstColor ?? '#E11D48',
              });
              newBlocks += Math.floor(18 + Math.random() * 24);
            }
          }
          const pt = evalCubicBezier(p.curve, p.t);
          const tailPt = evalCubicBezier(p.curve, Math.max(0, p.t - 0.1));
          nextRendered.push({
            id: p.id,
            x: pt.x,
            y: pt.y,
            tailX: tailPt.x,
            tailY: tailPt.y,
            color: p.color,
            radius: p.radius,
          });
        }

        if (newBlocks > 0) {
          blockedAccRef.current += newBlocks;
          if (blockedAccRef.current >= 30) {
            onDdosBlockedIncrement(blockedAccRef.current);
            blockedAccRef.current = 0;
          }
        }

        // Advance shockwave bursts
        burstsRef.current = burstsRef.current
          .map((b) => ({ ...b, age: b.age + dt * 2.1 }))
          .filter((b) => b.age < 1);

        setRenderedPackets(nextRendered);
        setBursts([...burstsRef.current]);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying, scenario, traceCurves, onTraceStepChange, onDdosBlockedIncrement]);

  const activeTraceSpec = scenario === 'visa_trace' ? VISA_TRACE_STEPS[activeTraceStep] : null;

  return (
    <div className="bg-[#F4F5F7] rounded-[24px] p-4 sm:p-5 space-y-3">
      {/* 토폴로지 범례 헤더 */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11.5px]">
        <div className="flex items-center gap-2">
          <span className="font-bold text-slate-900">4-Zone 12-Node 실시간 데이터 흐름 토폴로지</span>
          <span className="text-slate-400">· 노드 클릭 시 우측 상세 인스펙터 표시</span>
        </div>
        <div className="flex flex-wrap items-center gap-3 font-semibold text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#6366F1]" />
            결제
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#10B981]" />
            원장·DB
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]" />
            정산·추적
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#E11D48]" />
            침입 차단
          </span>
        </div>
      </div>

      {/* 메인 SVG 캔버스 */}
      <div className="bg-white rounded-[20px] p-2 sm:p-3 overflow-x-auto">
        <svg
          viewBox="0 0 760 656"
          className="w-full min-w-[640px] h-auto block select-none"
          role="img"
          aria-label="Global Solartique 4-Zone 12-Node 실시간 NOC 데이터 토폴로지"
        >
          <defs>
            <filter id="nocGlowGold" x="-60%" y="-60%" width="220%" height="220%">
              <feGaussianBlur stdDeviation="3.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="nocGlowSoft" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* 4개 Zone 컨테이너 배경 */}
          {NOC_ZONES.map((zone) => {
            const isZoneUnderAttack = scenario === 'ddos_defense' && zone.id === 1;
            return (
              <g key={zone.id}>
                <rect
                  x={10}
                  y={zone.y}
                  width={740}
                  height={zone.height}
                  rx={18}
                  fill={isZoneUnderAttack ? '#FFF1F2' : '#F8FAFC'}
                  stroke={isZoneUnderAttack ? '#FECDD3' : '#E2E8F0'}
                  strokeWidth={isZoneUnderAttack ? 1.5 : 1}
                />
                <text
                  x={26}
                  y={zone.y + 24}
                  fontSize={11.5}
                  fontWeight={700}
                  fill={isZoneUnderAttack ? '#E11D48' : zone.accentHex}
                  fontFamily="var(--font-sans)"
                >
                  {zone.title}
                </text>
                <text
                  x={734}
                  y={zone.y + 24}
                  textAnchor="end"
                  fontSize={10}
                  fontWeight={500}
                  fill="#94A3B8"
                  fontFamily="var(--font-mono)"
                >
                  {zone.subtitle}
                </text>
              </g>
            );
          })}

          {/* 기본 연결선 (Edges) */}
          {NOC_EDGES.map((edge) => {
            const curve = edgeCurves[edge.id];
            const isDdosAttackEdge =
              scenario === 'ddos_defense' && (edge.id === 'e-pos-waf' || edge.id === 'e-waf-kcat');
            const isTraceActiveEdge =
              activeTraceSpec !== null &&
              activeTraceSpec.from === edge.from &&
              activeTraceSpec.to === edge.to;

            return (
              <path
                key={edge.id}
                d={curve.d}
                fill="none"
                stroke={
                  isTraceActiveEdge
                    ? '#F59E0B'
                    : isDdosAttackEdge
                      ? '#FDA4AF'
                      : scenario === 'visa_trace'
                        ? '#E2E8F0'
                        : '#CBD5E1'
                }
                strokeWidth={isTraceActiveEdge ? 3.2 : isDdosAttackEdge ? 2.2 : 1.5}
                strokeDasharray={isDdosAttackEdge ? '5 4' : undefined}
                opacity={scenario === 'visa_trace' && !isTraceActiveEdge ? 0.55 : 0.92}
              />
            );
          })}

          {/* Visa 추적 모드 보조 활성화 곡선 (Step 6 AI-FDS 병렬 & Step 7 L2-RPC 비동기) */}
          {activeTraceSpec && activeTraceSpec.secondaryNode && (
            <path
              d={getEdgeCurve(activeTraceSpec.from, activeTraceSpec.secondaryNode).d}
              fill="none"
              stroke="#F59E0B"
              strokeWidth={2}
              strokeDasharray="4 4"
              opacity={0.75}
            />
          )}

          {/* 12개 노드 카드 */}
          {NOC_NODES.map((node) => {
            const isSelected = selectedNodeId === node.id;
            const isUnderAttack =
              scenario === 'ddos_defense' && (node.id === 'waf-ddos' || node.id === 'kcat-gw');
            const isDeepDefenseNode =
              scenario === 'oracle_mev_defense' &&
              (node.id === 'visa-engine' || node.id === 'redis' || node.id === 'l2-rpc');
            const isScaling = scenario === 'autoscale_surge' && Boolean(node.autoScalable);
            const isTraceHighlighted =
              activeTraceSpec !== null &&
              (activeTraceSpec.from === node.id ||
                activeTraceSpec.to === node.id ||
                activeTraceSpec.secondaryNode === node.id);

            let strokeColor = '#E2E8F0';
            let strokeWidth = 1.2;
            let cardFill = '#FFFFFF';

            if (isUnderAttack) {
              strokeColor = '#E11D48';
              strokeWidth = 2.4;
              cardFill = '#FFF1F2';
            } else if (isDeepDefenseNode) {
              strokeColor = '#8B5CF6';
              strokeWidth = 2.4;
              cardFill = '#F5F3FF';
            } else if (isTraceHighlighted) {
              strokeColor = '#F59E0B';
              strokeWidth = 2.4;
              cardFill = '#FFFBEB';
            } else if (isScaling) {
              strokeColor = '#6366F1';
              strokeWidth = 2.2;
              cardFill = '#EEF2FF';
            } else if (isSelected) {
              strokeColor = '#6366F1';
              strokeWidth = 2.2;
              cardFill = '#F8FAFF';
            }

            const deepDefenseLabel =
              node.id === 'visa-engine'
                ? 'VELOCITY CAP 활성'
                : node.id === 'redis'
                  ? 'ORACLE ±2% CB 방어'
                  : 'MEV 0.1% REVERT';

            const zoneAccent = NOC_ZONES.find((z) => z.id === node.zone)?.accentHex ?? '#6366F1';

            return (
              <g
                key={node.id}
                onClick={() => onSelectNode(node.id)}
                className="cursor-pointer"
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectNode(node.id);
                  }
                }}
              >
                <rect
                  x={node.x}
                  y={node.y}
                  width={NODE_W}
                  height={NODE_H}
                  rx={14}
                  fill={cardFill}
                  stroke={strokeColor}
                  strokeWidth={strokeWidth}
                />

                {/* 노드 번호 + 이름 */}
                <text
                  x={node.x + 12}
                  y={node.y + 24}
                  fontSize={12.5}
                  fontWeight={700}
                  fill={isUnderAttack ? '#BE123C' : isDeepDefenseNode ? '#5B21B6' : '#0F172A'}
                  fontFamily="var(--font-sans)"
                >
                  {node.indexLabel} {node.name}
                </text>

                {/* 서브 설명 */}
                <text
                  x={node.x + 12}
                  y={node.y + 44}
                  fontSize={10.5}
                  fontWeight={500}
                  fill="#64748B"
                  fontFamily="var(--font-sans)"
                >
                  {node.shortTag}
                </text>

                {/* 하단 상태/지표 라인 */}
                <text
                  x={node.x + 12}
                  y={node.y + 68}
                  fontSize={10.5}
                  fontWeight={700}
                  fill={
                    isUnderAttack
                      ? '#E11D48'
                      : isDeepDefenseNode
                        ? '#7C3AED'
                        : isScaling
                          ? '#4F46E5'
                          : isTraceHighlighted
                            ? '#D97706'
                            : zoneAccent
                  }
                  fontFamily="var(--font-mono)"
                >
                  {isUnderAttack
                    ? 'DDoS 차단·소멸 중'
                    : isDeepDefenseNode
                      ? deepDefenseLabel
                      : isScaling
                        ? 'AUTOSCALE ×2.4'
                        : node.metricBadge}
                </text>

                {/* 우측 하단 선택/상태 인디케이터 */}
                <circle
                  cx={node.x + NODE_W - 14}
                  cy={node.y + 64}
                  r={4}
                  fill={
                    isUnderAttack
                      ? '#E11D48'
                      : isDeepDefenseNode
                        ? '#8B5CF6'
                        : isTraceHighlighted
                          ? '#F59E0B'
                          : isScaling
                            ? '#6366F1'
                            : '#10B981'
                  }
                />
              </g>
            );
          })}

          {/* 일반 / DDoS / 오토스케일 실시간 패킷 (requestAnimationFrame) */}
          {renderedPackets.map((pkt) => (
            <g key={pkt.id} filter="url(#nocGlowSoft)">
              <line
                x1={pkt.tailX}
                y1={pkt.tailY}
                x2={pkt.x}
                y2={pkt.y}
                stroke={pkt.color}
                strokeWidth={pkt.radius * 1.15}
                strokeLinecap="round"
                opacity={0.4}
              />
              <circle cx={pkt.x} cy={pkt.y} r={pkt.radius} fill={pkt.color} />
              <circle cx={pkt.x} cy={pkt.y} r={pkt.radius * 0.45} fill="#FFFFFF" opacity={0.85} />
            </g>
          ))}

          {/* DDoS · 오라클 · MEV 방어 시 차단·리버트 소멸 파동 */}
          {bursts.map((burst) => (
            <g key={burst.id} pointerEvents="none">
              <circle
                cx={burst.x}
                cy={burst.y}
                r={6 + burst.age * 22}
                fill="none"
                stroke={burst.color}
                strokeWidth={2.2 * (1 - burst.age)}
                opacity={1 - burst.age}
              />
            </g>
          ))}

          {/* Visa 1초 결제 단일 골드 추적 패킷 */}
          {scenario === 'visa_trace' && tracePacketPos && (
            <g filter="url(#nocGlowGold)" pointerEvents="none">
              <line
                x1={tracePacketPos.tailX}
                y1={tracePacketPos.tailY}
                x2={tracePacketPos.x}
                y2={tracePacketPos.y}
                stroke="#F59E0B"
                strokeWidth={6}
                strokeLinecap="round"
                opacity={0.55}
              />
              <circle
                cx={tracePacketPos.x}
                cy={tracePacketPos.y}
                r={11}
                fill="#F59E0B"
                opacity={0.25}
              />
              <circle cx={tracePacketPos.x} cy={tracePacketPos.y} r={6.5} fill="#F59E0B" />
              <circle cx={tracePacketPos.x} cy={tracePacketPos.y} r={2.8} fill="#FFFBEB" />
            </g>
          )}
        </svg>
      </div>

      {/* 하단 통합 관제 옵저버빌리티 배너 (GOV-06 OTel PII Scrubber & GOV-09 Chaos Red-Team 반영) */}
      <div className="bg-white rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
        <span className="font-bold text-slate-900 shrink-0">통합 관제 파이프라인</span>
        <div className="flex flex-wrap items-center gap-2 font-mono text-slate-600">
          <span className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 font-semibold">
            OpenTelemetry 분산 추적 (PII 자동 마스킹)
          </span>
          <span aria-hidden="true" className="text-slate-400">
            →
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-semibold">
            Prometheus 메트릭 · ClickHouse WORM
          </span>
          <span aria-hidden="true" className="text-slate-400">
            →
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 font-semibold">
            Grafana · PagerDuty · Chaos Red-Team
          </span>
        </div>
      </div>
    </div>
  );
}
