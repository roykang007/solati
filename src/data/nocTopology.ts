/**
 * ============================================================================
 * Global Solartique — 4-Zone 12-Node NOC 토폴로지 & 9대 심층 방어(Defense-in-Depth) 명세
 * ============================================================================
 * 본 모듈은 글로벌 Visa 1초 결제 및 동적 RWA(SRET) 유동화 인프라의
 * 4대 보안 구역(Zone 1~4), 12개 핵심 노드, 5가지 실시간 관제 시나리오,
 * 그리고 외부 해킹·내부자 위협·공급망 공격에 대응하는 9대 보안 보강 레이어를 정의합니다.
 *
 * [설계 원칙]
 * 1. Zone 1 (엣지 & 보안 관문): 외부 IP 비노출(KCAT Zero-IP) + 단말 무결성(App Attest/DPoP)
 * 2. Zone 2 (코어 결제 엔진): AI-FDS 큐 격리 + Fallback 누적 속도 제한(Velocity Cap) + 1원 서킷브레이커
 * 3. Zone 3 (3계층 금융 DB): 다중 오라클 중앙값 합의 + 홈 리전 Leaseholder 고정(이중지출 원천 차단)
 * 4. Zone 4 (외부 정산 & 체인): MEV 보호 RPC + 0.1% 슬리피지 하드캡 + 온체인 1블록 자동 Pause 가디언
 * 5. 내부·운영 거버넌스: 어드민 2인 교차 승인(Four-Eyes) + OTel PII 마스킹 + 서명 컨테이너 SBOM
 */

export type NocScale = '100k' | '1m' | '100m';

export type NocScenario =
  | 'normal'
  | 'visa_trace'
  | 'ddos_defense'
  | 'autoscale_surge'
  | 'oracle_mev_defense';

export type NocNodeId =
  | 'pos-app'
  | 'waf-ddos'
  | 'kcat-gw'
  | 'api-gw'
  | 'visa-engine'
  | 'ai-fds'
  | 'redis'
  | 'cockroach'
  | 'clickhouse'
  | 'visa-bin'
  | 'mpc-hsm'
  | 'l2-rpc';

export type NocZoneId = 1 | 2 | 3 | 4;

export interface NocScaleSpec {
  id: NocScale;
  label: string;
  baseTps: number;
  headroomPct: number;
  dbCostPerUserKrw: number;
  activePods: number;
  regionsLabel: string;
}

export interface NocNodeSpec {
  id: NocNodeId;
  indexLabel: string;
  zone: NocZoneId;
  zoneTitle: string;
  name: string;
  shortTag: string;
  metricBadge: string;
  x: number;
  y: number;
  roleSummary: string;
  baseCpuPct: number;
  baseLatencyMs: number;
  autoScalable?: boolean;
  hwSpec: string;
  swStack: string;
  failoverStrategy: string;
}

export interface NocEdgeSpec {
  id: string;
  from: NocNodeId;
  to: NocNodeId;
  kind: 'payment' | 'ledger' | 'settlement' | 'attack';
}

export interface VisaTraceStepSpec {
  step: number;
  title: string;
  shortLabel: string;
  from: NocNodeId;
  to: NocNodeId;
  secondaryNode?: NocNodeId;
  hopSec: number;
  cumulativeSec: number;
  detail: string;
}

export interface NocLogEntry {
  id: string;
  timestamp: string;
  category: 'payment' | 'security';
  level: 'INFO' | 'WARN' | 'BLOCK' | 'SCALE';
  nodeTag: string;
  message: string;
}

export interface SecurityHardeningLayer {
  id: string;
  code: string;
  zoneLabel: string;
  title: string;
  threatVector: string;
  defenseMechanism: string;
  policyMetric: string;
  relatedNodes: NocNodeId[];
  category: 'attack_defense' | 'institutional_layer';
}

/**
 * 글로벌 사용자 규모별 기준 처리량(TPS), 오토스케일 여유율, 유저당 월 DB 원가(6.2원) 정의
 */
export const NOC_SCALES: Record<NocScale, NocScaleSpec> = {
  '100k': {
    id: '100k',
    label: '10만 명',
    baseTps: 420,
    headroomPct: 82,
    dbCostPerUserKrw: 6.2,
    activePods: 24,
    regionsLabel: 'KR · JP (2 Regions)',
  },
  '1m': {
    id: '1m',
    label: '100만 명',
    baseTps: 4850,
    headroomPct: 76,
    dbCostPerUserKrw: 6.2,
    activePods: 168,
    regionsLabel: 'APAC · NA · EU (6 Regions)',
  },
  '100m': {
    id: '100m',
    label: '1억 명',
    baseTps: 34280,
    headroomPct: 68,
    dbCostPerUserKrw: 6.2,
    activePods: 1240,
    regionsLabel: 'Global 16 Regions Active-Active',
  },
};

export const NOC_ZONES: {
  id: NocZoneId;
  title: string;
  subtitle: string;
  y: number;
  height: number;
  accentHex: string;
}[] = [
  {
    id: 1,
    title: 'ZONE 1 · 엣지 & 보안 관문',
    subtitle: 'App Attest/DPoP · L7 WAF · KCAT Zero-IP Bulkhead',
    y: 12,
    height: 142,
    accentHex: '#6366F1',
  },
  {
    id: 2,
    title: 'ZONE 2 · 코어 서버 & 결제 엔진',
    subtitle: 'mTLS LB · Velocity Cap/1원 CB · Isolated GPU AI-FDS',
    y: 174,
    height: 142,
    accentHex: '#8B5CF6',
  },
  {
    id: 3,
    title: 'ZONE 3 · 3계층 금융 DB',
    subtitle: 'L1 Multi-Oracle Redis · L2 Home-Pinned ACID · L3 PII-Scrubbed WORM',
    y: 336,
    height: 142,
    accentHex: '#10B981',
  },
  {
    id: 4,
    title: 'ZONE 4 · 외부 정산 & 체인',
    subtitle: 'Visa STIP/ISO 8583 · FIPS 140-3 PoR · MEV-Guard L2',
    y: 498,
    height: 142,
    accentHex: '#F59E0B',
  },
];

// SVG 좌표계 기준 노드 카드 규격 (viewBox 0 0 760 656)
export const NODE_W = 216;
export const NODE_H = 84;

/**
 * 4-Zone 12-Node 상세 인프라·보안 보강 명세
 * 각 노드의 HW/SW/Failover 전략에는 심층 방어 보강 요소가 모두 반영되어 있습니다.
 */
export const NOC_NODES: NocNodeSpec[] = [
  // ZONE 1 — 엣지 & 보안 관문
  {
    id: 'pos-app',
    indexLabel: '①',
    zone: 1,
    zoneTitle: 'ZONE 1 · 엣지 & 보안 관문',
    name: '글로벌 앱·Visa POS',
    shortTag: 'App Attest · DPoP · EMV',
    metricBadge: '16개국 유입',
    x: 26,
    y: 54,
    roleSummary:
      '전 세계 16개국 B2C 모바일 앱(3초 패스키·단말 무결성 검증)과 글로벌 Visa EMV·NFC POS 단말기가 DPoP 기기 바인딩 토큰으로 안전하게 진입하는 엣지 접점입니다.',
    baseCpuPct: 24,
    baseLatencyMs: 18,
    hwSpec: 'Global Anycast Edge PoP 240+ 거점 · Secure Enclave / StrongBox 단말 바인딩',
    swStack: 'FIDO2 WebAuthn Passkey · Apple App Attest / Play Integrity · DPoP 토큰 바인딩',
    failoverStrategy: '탈취 세션의 타 기기·에뮬레이터 재사용 즉시 차단 + Anycast BGP 50ms 자동 우회',
  },
  {
    id: 'waf-ddos',
    indexLabel: '②',
    zone: 1,
    zoneTitle: 'ZONE 1 · 엣지 & 보안 관문',
    name: 'WAF·DDoS 방화벽 (L7)',
    shortTag: 'L3/L4/L7 Edge Shield',
    metricBadge: '12 Tbps 방어',
    x: 272,
    y: 54,
    roleSummary:
      '대규모 DDoS와 L7 API 남용·소액 분할 공격(Smurfing) 봇 패턴을 엣지 계층에서 밀리초 단위로 격리·소멸시켜 내부 코어 결제망을 무영향으로 보호합니다.',
    baseCpuPct: 31,
    baseLatencyMs: 12,
    hwSpec: 'Anycast Scrubbing Center 12 Tbps · DPDK 전용 NIC 가속 카드',
    swStack: 'L7 WAF · OWASP CRS 4.0 · 실시간 봇 핑거프린팅 · IP/디바이스 속도 제한',
    failoverStrategy: '이중 벤더 Active-Active 스크러빙 파이프라인, 공격 임계치 초과 시 자동 블랙홀 격리',
  },
  {
    id: 'kcat-gw',
    indexLabel: '③',
    zone: 1,
    zoneTitle: 'ZONE 1 · 엣지 & 보안 관문',
    name: 'KCAT Zero-IP GW',
    shortTag: '특허 핵심 · HW 어플라이언스',
    metricBadge: '0.219s · 0 IP',
    x: 518,
    y: 54,
    roleSummary:
      '글로벌솔라티크 핵심 특허 OT-OCN 하드웨어 전용 보안 격벽으로 외부 IP 주소 노출을 완전히 0건으로 비가시화하고, 미인가 객체 패킷을 물리 계층에서 차단합니다.',
    baseCpuPct: 28,
    baseLatencyMs: 219,
    hwSpec: 'KCAT OT-OCN 전용 보안 어플라이언스 (Dual FPGA 암호화 칩셋 · 물리 망연계)',
    swStack: 'Zero-IP Object Tunnel Firmware v4.2 · 1회성 동적 객체 토큰 상호 인증',
    failoverStrategy: 'Active-Active 이중화 HW 클러스터(Failover < 30ms), 미인가 패킷 100% 드롭',
  },

  // ZONE 2 — 코어 서버 & 결제 엔진
  {
    id: 'api-gw',
    indexLabel: '④',
    zone: 2,
    zoneTitle: 'ZONE 2 · 코어 서버 & 결제 엔진',
    name: 'API GW·글로벌 LB',
    shortTag: 'mTLS · 서버 멱등성 검증',
    metricBadge: '99.995% SLA',
    x: 26,
    y: 216,
    roleSummary:
      'KCAT 격벽 통과 세션을 mTLS로 검증하고, 고객ID·가맹점·금액·5초 윈도우 해시 기반의 서버 측 멱등성 검증과 서명된 워크로드 라우팅을 수행합니다.',
    baseCpuPct: 34,
    baseLatencyMs: 14,
    hwSpec: 'Multi-AZ Bare-Metal Ingress Cluster · 100GbE SR-IOV',
    swStack: 'Envoy Proxy v1.31 · Istio Ambient mTLS · Server-Side Composite Idempotency',
    failoverStrategy: '헬스체크 실패 노드 2초 내 제외 + Sigstore/Cosign 서명 컨테이너만 배포 허용',
  },
  {
    id: 'visa-engine',
    indexLabel: '⑤',
    zone: 2,
    zoneTitle: 'ZONE 2 · 코어 서버 & 결제 엔진',
    name: 'Visa 1초 선승인·RWA 엔진',
    shortTag: 'K8s · Velocity Cap · 1원 CB',
    metricBadge: '0.78s 선승인',
    x: 272,
    y: 216,
    roleSummary:
      'STUSD 우선 차감·SRET 동적 부분 유동화를 오케스트레이션하며, Fallback 분할결제 누적 한도(Velocity Cap)와 ±2% 가격 급변 및 1원 원장 서킷브레이커를 강제합니다.',
    baseCpuPct: 42,
    baseLatencyMs: 140,
    autoScalable: true,
    hwSpec: 'Kubernetes Compute Cluster (c7g.8xlarge · KEDA HPA ×2.4 자동 확장 · SBOM 검증)',
    swStack: 'Rust/Go Payment Core · 1원 CB · Fallback Velocity Cap · 오라클 급변동 차단기',
    failoverStrategy: '3-AZ Active-Active 무상태 파드 + 1원 오차/오라클 급변(±2%) 시 Fail-Closed 정지',
  },
  {
    id: 'ai-fds',
    indexLabel: '⑥',
    zone: 2,
    zoneTitle: 'ZONE 2 · 코어 서버 & 결제 엔진',
    name: 'AI-FDS 이상거래 탐지',
    shortTag: 'GPU 큐 격리 · 0.15s',
    metricBadge: 'Fallback/차단',
    x: 518,
    y: 216,
    roleSummary:
      'VIP 정상 계정과 신규·저신뢰 계정의 GPU 추론 큐를 물리 격리해 지연 유도 공격을 차단하며, >300ms 지연 시 소액 Velocity Cap 우회 / 고액 Fail-Closed 분기를 실행합니다.',
    baseCpuPct: 46,
    baseLatencyMs: 150,
    hwSpec: 'NVIDIA L40S/H100 물리 분리 추론 큐 (VIP 전용 레인 vs 신규/의심 격리 레인)',
    swStack: 'Triton Inference Server · GNN 리스크 모델 · Async Audit Kafka 큐',
    failoverStrategy: '공격성 트래픽으로 인한 큐 포화 격리 + 고액 자동 차단(Fail-Closed) 및 사후 감사',
  },

  // ZONE 3 — 3계층 금융 DB
  {
    id: 'redis',
    indexLabel: '⑦',
    zone: 3,
    zoneTitle: 'ZONE 3 · 3계층 금융 DB',
    name: 'Redis Enterprise (L1)',
    shortTag: '다중 오라클 중앙값 · 0.01s',
    metricBadge: '10ms · ±2% CB',
    x: 26,
    y: 378,
    roleSummary:
      '3개 이상 독립 환율·SRET 오라클 피드의 중앙값(Median)만 캐싱하고, VIP 등급·ERC-3643 화이트리스트·Fallback 시간당 누적 한도를 0.01초 내 원자적으로 검증합니다.',
    baseCpuPct: 29,
    baseLatencyMs: 10,
    autoScalable: true,
    hwSpec: 'RAM-Optimized NVMe Flash Cluster (Active-Active CRDT · 홈 리전 고정 한도 카운터)',
    swStack: 'Redis Enterprise 7.4 · Lua 원자적 Velocity Cap · Multi-Oracle Median Aggregator',
    failoverStrategy: '단일 오라클 ±2% 이상 왜곡 시 자동 배제·동결, 캐시 미스 시 Layer 2 페일백',
  },
  {
    id: 'cockroach',
    indexLabel: '⑧',
    zone: 3,
    zoneTitle: 'ZONE 3 · 3계층 금융 DB',
    name: 'CockroachDB (L2)',
    shortTag: '홈 리전 고정 · 복식부기 ACID',
    metricBadge: 'Geo-Partition',
    x: 272,
    y: 378,
    roleSummary:
      '계정별 홈 리전 Leaseholder 고정과 SELECT FOR UPDATE 행 잠금으로 글로벌 동시 이중지출을 원천 차단하며, 국가별 Envelope KMS(90일 자동 키 순환)로 PII를 분리 암호화합니다.',
    baseCpuPct: 38,
    baseLatencyMs: 100,
    autoScalable: true,
    hwSpec: 'Multi-Region NVMe-oF · 5-Replica Raft Quorum · 국가별 KMS Envelope Encryption',
    swStack: 'CockroachDB v24.1 · Leaseholder Pinning · Double-Entry ACID · 90일 KMS 키 순환',
    failoverStrategy: '단일 리전 전체 장애 시 Raft 과반 합의로 RPO=0(무손실), RTO<3초 자동 승계',
  },
  {
    id: 'clickhouse',
    indexLabel: '⑨',
    zone: 3,
    zoneTitle: 'ZONE 3 · 3계층 금융 DB',
    name: 'ClickHouse·WORM (L3)',
    shortTag: 'PII 자동 마스킹 · 불변감사',
    metricBadge: 'WORM 7년 보관',
    x: 518,
    y: 378,
    roleSummary:
      'OpenTelemetry Collector 단계에서 카드번호·토큰·개인키 PII를 자동 마스킹(Scrubber)한 뒤 변조 불가 WORM 감사로그로 영구 보관하고, 정기 카오스 레드팀 결과를 집계합니다.',
    baseCpuPct: 33,
    baseLatencyMs: 28,
    hwSpec: 'Columnar NVMe Analytics Cluster + S3 Object Lock (Compliance WORM)',
    swStack: 'ClickHouse 24.8 · OTel PII Scrubber · Kafka CDC · ZK-Compliance 감사 리포터',
    failoverStrategy: '민감정보 원천 비저장 + Kafka 무손실 버퍼링 + 크로스리전 WORM 이중 스냅샷',
  },

  // ZONE 4 — 외부 정산 & 체인
  {
    id: 'visa-bin',
    indexLabel: '⑩',
    zone: 4,
    zoneTitle: 'ZONE 4 · 외부 정산 & 체인',
    name: 'Visa 글로벌 BIN',
    shortTag: 'ISO 8583 · STIP 정책',
    metricBadge: 'PCI-DSS 전용선',
    x: 26,
    y: 540,
    roleSummary:
      'VisaNet과 PCI-DSS Level 1 전용선으로 직결되며, 회선 순간 단절 시 명문화된 STIP(Stand-In Processing) 소액 조건부 승인·고액 Fail-Closed 기준을 자동 집행합니다.',
    baseCpuPct: 26,
    baseLatencyMs: 160,
    hwSpec: 'VisaNet Dual Dedicated MPLS · Hardware PIN/VTS Token HSM',
    swStack: 'ISO 8583 Gateway · VTS(Visa Token Service) · STIP Fail-Closed Policy Engine',
    failoverStrategy: 'Dual-Carrier MPLS 물리 회선 이중화 + 회선 단절 시 고액 거래 즉시 Fail-Closed 차단',
  },
  {
    id: 'mpc-hsm',
    indexLabel: '⑪',
    zone: 4,
    zoneTitle: 'ZONE 4 · 외부 정산 & 체인',
    name: 'MPC·HSM 커스터디',
    shortTag: 'FIPS 140-3 · PoR · Four-Eyes',
    metricBadge: '20:80 · 3-of-5',
    x: 272,
    y: 540,
    roleSummary:
      '82% 콜드월렛 물리 격리, 3-of-5 멀티시그(48h 타임락), 신탁은행 mTLS+ZK 준비금 증명(Proof of Reserve) 및 고위험 어드민 작업 2인 교차 승인(Four-Eyes)을 강제합니다.',
    baseCpuPct: 14,
    baseLatencyMs: 42,
    hwSpec: 'FIPS 140-3 Level 3 HSM + Air-Gapped MPC Vault + FIDO2 Admin Hardware Keys',
    swStack: 'Threshold ECDSA MPC · Four-Eyes 2-Person Guard · Daily Trust Proof of Reserve',
    failoverStrategy: '5개 수탁 키 샤드 분산 보관 + 서킷브레이커 해제 시 FIDO2 2인 교차 승인 필수',
  },
  {
    id: 'l2-rpc',
    indexLabel: '⑫',
    zone: 4,
    zoneTitle: 'ZONE 4 · 외부 정산 & 체인',
    name: 'L2 RPC·스마트 컨트랙트',
    shortTag: 'MEV 보호 · 0.1% 캡 · 1블록 Pause',
    metricBadge: '가스 99%↓ 배치',
    x: 518,
    y: 540,
    roleSummary:
      'MEV 보호 전용 RPC와 0.1% 슬리피지 하드캡(초과 시 자동 Revert)으로 바이백 프론트러닝을 차단하고, 온체인 1블록 이상감지 가디언으로 무단 발행·탈취를 즉시 정지합니다.',
    baseCpuPct: 22,
    baseLatencyMs: 85,
    hwSpec: 'MEV-Protected Private RPC Cluster (Polygon/BSC) + 독립 1-Block Guardian Node',
    swStack: 'ERC-3643 T-REX · 0.1% Slippage Hard-Cap · 48h Proxy Timelock · Auto-Pause Bot',
    failoverStrategy: '비정상 발행/스왑 감지 시 1블록 내 자동 Circuit Pause + 머클루트 MPC 검증',
  },
];

export const NOC_NODE_MAP: Record<NocNodeId, NocNodeSpec> = NOC_NODES.reduce(
  (acc, node) => {
    acc[node.id] = node;
    return acc;
  },
  {} as Record<NocNodeId, NocNodeSpec>,
);

export const NOC_EDGES: NocEdgeSpec[] = [
  { id: 'e-pos-waf', from: 'pos-app', to: 'waf-ddos', kind: 'payment' },
  { id: 'e-waf-kcat', from: 'waf-ddos', to: 'kcat-gw', kind: 'payment' },
  { id: 'e-kcat-apigw', from: 'kcat-gw', to: 'api-gw', kind: 'payment' },
  { id: 'e-apigw-engine', from: 'api-gw', to: 'visa-engine', kind: 'payment' },
  { id: 'e-engine-fds', from: 'visa-engine', to: 'ai-fds', kind: 'payment' },
  { id: 'e-engine-redis', from: 'visa-engine', to: 'redis', kind: 'ledger' },
  { id: 'e-engine-cockroach', from: 'visa-engine', to: 'cockroach', kind: 'ledger' },
  { id: 'e-fds-clickhouse', from: 'ai-fds', to: 'clickhouse', kind: 'ledger' },
  { id: 'e-cockroach-clickhouse', from: 'cockroach', to: 'clickhouse', kind: 'ledger' },
  { id: 'e-redis-visabin', from: 'redis', to: 'visa-bin', kind: 'settlement' },
  { id: 'e-cockroach-visabin', from: 'cockroach', to: 'visa-bin', kind: 'settlement' },
  { id: 'e-cockroach-mpc', from: 'cockroach', to: 'mpc-hsm', kind: 'settlement' },
  { id: 'e-mpc-l2', from: 'mpc-hsm', to: 'l2-rpc', kind: 'settlement' },
  { id: 'e-clickhouse-l2', from: 'clickhouse', to: 'l2-rpc', kind: 'settlement' },
];

export const VISA_TRACE_STEPS: VisaTraceStepSpec[] = [
  {
    step: 1,
    title: '① 글로벌 앱·Visa POS 요청 진입 (App Attest + DPoP)',
    shortLabel: 'POS/앱',
    from: 'pos-app',
    to: 'waf-ddos',
    hopSec: 0.04,
    cumulativeSec: 0.04,
    detail: '3초 패스키 + 단말 무결성(App Attest) 및 DPoP 기기 바인딩 세션으로 승인 패킷 송신',
  },
  {
    step: 2,
    title: '② WAF·DDoS L7 엣지 방화벽 통과',
    shortLabel: 'WAF L7',
    from: 'waf-ddos',
    to: 'kcat-gw',
    hopSec: 0.05,
    cumulativeSec: 0.09,
    detail: 'OWASP L7 보안 필터·봇 핑거프린팅 통과 후 KCAT 하드웨어 보안 관문 전달',
  },
  {
    step: 3,
    title: '③ KCAT Zero-IP 비가시화 터널 (0.219s)',
    shortLabel: 'KCAT 0.219s',
    from: 'kcat-gw',
    to: 'api-gw',
    hopSec: 0.219,
    cumulativeSec: 0.309,
    detail: '외부 IP 노출 0건 객체 통신(OT-OCN) 하드웨어 격벽 캡슐화·복호화 완료',
  },
  {
    step: 4,
    title: '④ API GW mTLS·서버 멱등성 검증 → Visa·RWA 엔진',
    shortLabel: 'API GW',
    from: 'api-gw',
    to: 'visa-engine',
    hopSec: 0.051,
    cumulativeSec: 0.36,
    detail: 'mTLS 상호 검증 및 복합 멱등성 키(고객·가맹점·금액·5초 윈도우) 중복 차단 완료',
  },
  {
    step: 5,
    title: '⑤ Redis L1 다중 오라클·VIP·Velocity Cap 조회 (0.01s)',
    shortLabel: 'Redis 0.01s',
    from: 'visa-engine',
    to: 'redis',
    hopSec: 0.01,
    cumulativeSec: 0.37,
    detail: '3개 오라클 중앙값 환율, VIP 40% 할인, ERC-3643 및 분할결제 속도 한도 10ms 검증',
  },
  {
    step: 6,
    title: '⑥ 격리 AI-FDS(0.15s) & 홈 리전 CockroachDB 행 잠금',
    shortLabel: 'FDS+DB 0.25s',
    from: 'visa-engine',
    to: 'cockroach',
    secondaryNode: 'ai-fds',
    hopSec: 0.25,
    cumulativeSec: 0.62,
    detail: 'VIP 전용 GPU 큐 AI-FDS 정상 판정 + 홈 리전 Leaseholder 고정 ACID 행 잠금 완료',
  },
  {
    step: 7,
    title: '⑦ Visa 글로벌 BIN 선승인 완료 (0.78s) & MEV 보호 L2 큐',
    shortLabel: 'Visa 0.78s',
    from: 'cockroach',
    to: 'visa-bin',
    secondaryNode: 'l2-rpc',
    hopSec: 0.16,
    cumulativeSec: 0.78,
    detail: 'ISO 8583 전용선 최종 선승인(0.78s < 1.0s) · MEV 보호 0.1% 하드캡 소각 배치 적재',
  },
];

/**
 * 9대 심층 방어(Defense-in-Depth) 보안 보강 레이어 명세
 * - 5대 공격 벡터 실전 방어책 + 4대 기관급 거버넌스 보강 레이어
 * - 관제(NOC) 탭 체크리스트 및 Gemini 공식 백서 생성 시 자동 반영됩니다.
 */
export const SECURITY_HARDENING_LAYERS: SecurityHardeningLayer[] = [
  {
    id: 'hl-dpop-attest',
    code: 'DEF-01',
    zoneLabel: 'ZONE 1',
    title: '단말 무결성 검증(App Attest) & DPoP 토큰 바인딩',
    threatVector: '정상 고객 스마트폰 악성 앱·세션 탈취 후 합법 패킷 위장 우회',
    defenseMechanism:
      'Apple App Attest / Play Integrity 단말 증명과 DPoP 공개키 바인딩으로 탈취 토큰의 타 기기·에뮬레이터 재사용을 원천 차단합니다.',
    policyMetric: '타 기기 재사용 0% · FIDO2 바인딩',
    relatedNodes: ['pos-app', 'waf-ddos'],
    category: 'attack_defense',
  },
  {
    id: 'hl-fds-velocity',
    code: 'DEF-02',
    zoneLabel: 'ZONE 2',
    title: 'AI-FDS GPU 큐 격리 & Fallback 분할결제 속도 제한(Velocity Cap)',
    threatVector: 'AI-FDS 고의 지연(>300ms) 유발 후 소액 분할 우회 승인(Smurfing) 악용',
    defenseMechanism:
      '신규·의심 계정과 VIP 계정의 GPU 추론 큐를 물리 분리하고, Fallback 우회 시에도 계정당 시간당 횟수·일일 누적 상한을 Redis L1에서 강제합니다.',
    policyMetric: 'Fallback 상한 3회/h · $300/일',
    relatedNodes: ['ai-fds', 'visa-engine', 'redis'],
    category: 'attack_defense',
  },
  {
    id: 'hl-oracle-median',
    code: 'DEF-03',
    zoneLabel: 'ZONE 2·3',
    title: '다중 오라클 중앙값(Median) 합의 & ±2% 가격 급변 서킷브레이커',
    threatVector: '외부 환율·SRET 기준가 피드 순간 왜곡을 통한 담보 과다 유동화 차익 공격',
    defenseMechanism:
      '3개 이상 독립 환율·RWA 오라클의 중앙값만 채택하고, 1분 내 ±2% 이상 급변 감지 시 동적 유동화 및 자동 바이백을 즉시 동결합니다.',
    policyMetric: '3+ 오라클 중앙값 · ±2% 자동 동결',
    relatedNodes: ['redis', 'visa-engine'],
    category: 'attack_defense',
  },
  {
    id: 'hl-home-leaseholder',
    code: 'DEF-04',
    zoneLabel: 'ZONE 3',
    title: '계정 홈 리전 고정(Leaseholder Pinning) & 복합 서버 멱등성',
    threatVector: '서울·도쿄·뉴욕 등 글로벌 멀티리전 동시 결제를 통한 초단기 이중 지출',
    defenseMechanism:
      '계정별 단일 홈 리전 Leaseholder에서 SELECT FOR UPDATE 행 잠금을 직렬화하고, 고객·가맹점·금액·5초 윈도우 복합 멱등성 키를 서버가 강제합니다.',
    policyMetric: '이중 지출 0건 · RPO=0 Serializable',
    relatedNodes: ['api-gw', 'cockroach'],
    category: 'attack_defense',
  },
  {
    id: 'hl-mev-guardian',
    code: 'DEF-05',
    zoneLabel: 'ZONE 4',
    title: 'MEV 보호 RPC · 0.1% 슬리피지 하드캡 · 온체인 1블록 자동 Pause 가디언',
    threatVector: 'SOLARTI 바이백 샌드위치 프론트러닝 및 컨트랙트 관리자 키 탈취 무단 발행',
    defenseMechanism:
      'Private RPC + 0.1% 초과 시 스마트컨트랙트 자동 Revert, 48h 업그레이드 타임락, 그리고 비정상 발행·이동 감지 시 1블록 내 자동 Pause 가디언을 가동합니다.',
    policyMetric: '슬리피지 ≤0.1% · 1-Block Pause',
    relatedNodes: ['l2-rpc', 'mpc-hsm'],
    category: 'attack_defense',
  },
  {
    id: 'hl-foureyes-scrubber',
    code: 'GOV-06',
    zoneLabel: '전 구간 운영',
    title: '어드민 2인 교차 승인(Four-Eyes) · OTel PII 마스킹 · 서명 컨테이너 SBOM',
    threatVector: '어드민 피싱 권한 탈취, CI/CD 공급망 패키지 변조, 감사로그 내 민감정보 유출',
    defenseMechanism:
      '서킷브레이커 해제·고객 동결 해제는 FIDO2 하드웨어 키 2인 승인을 강제하고, OTel 수집 단계 PII Scrubber와 Cosign 서명 컨테이너 배포 정책을 적용합니다.',
    policyMetric: 'Four-Eyes 2/2 · PII 로그 0건',
    relatedNodes: ['clickhouse', 'mpc-hsm', 'api-gw'],
    category: 'institutional_layer',
  },
  {
    id: 'hl-trust-por',
    code: 'GOV-07',
    zoneLabel: 'ZONE 4',
    title: '신탁은행 mTLS & 영지식 준비금 증명(Proof of Reserve) 자동화',
    threatVector: '오프체인 신탁 예치금과 온체인 SRET·STUSD 발행량 간 괴리 은폐 위험',
    defenseMechanism:
      '기존 3자 자동 대사에 신탁은행 잔고의 암호학적 서명 API(mTLS)와 일일 영지식 준비금 증명(ZK-PoR)을 결합해 기관·규제 감사 투명성을 보장합니다.',
    policyMetric: '100% 담보 일치 · 일일 ZK-PoR',
    relatedNodes: ['mpc-hsm', 'cockroach'],
    category: 'institutional_layer',
  },
  {
    id: 'hl-visa-stip',
    code: 'GOV-08',
    zoneLabel: 'ZONE 4',
    title: 'VisaNet 전용선 장애 대비 STIP(Stand-In Processing) Fail-Closed 명문화',
    threatVector: 'Visa BIN 전용선 순간 단절 시 미승인 거래 누적 또는 무분별한 오프라인 승인',
    defenseMechanism:
      '이중 MPLS 전용선 단절 시 소액 화이트리스트 조건부 한도와 고액 자동 거절(Fail-Closed) STIP 정책을 VisaNet과 실시간 동기화합니다.',
    policyMetric: 'Dual MPLS · 고액 STIP 차단',
    relatedNodes: ['visa-bin', 'visa-engine'],
    category: 'institutional_layer',
  },
  {
    id: 'hl-kms-chaos',
    code: 'GOV-09',
    zoneLabel: 'ZONE 3·전 구간',
    title: '국가별 Envelope KMS(90일 키 순환) & 정기 카오스 레드팀 자동 훈련',
    threatVector: '장기 고정 암호화 키 노출 및 실전 복합 장애 시 페일오버 미작동 위험',
    defenseMechanism:
      '16개국 고객 PII를 국가별 KMS 키로 분리 암호화(90일 무중단 로테이션)하고, 스테이징 환경에서 DDoS·오라클 오염·리전 다운 카오스 훈련을 상시 자동 실행합니다.',
    policyMetric: '90일 자동 로테이션 · 주간 Chaos DR',
    relatedNodes: ['cockroach', 'clickhouse'],
    category: 'institutional_layer',
  },
];

export const INITIAL_NOC_LOGS: NocLogEntry[] = [
  {
    id: 'NOC-101',
    timestamp: '14:21:08',
    category: 'security',
    level: 'INFO',
    nodeTag: 'KCAT-GW',
    message: 'OT-OCN bulkhead & DPoP device binding nominal · 0 external IP exposed (0.219s)',
  },
  {
    id: 'NOC-102',
    timestamp: '14:21:05',
    category: 'payment',
    level: 'INFO',
    nodeTag: 'ORACLE-L1',
    message: '3-source Median FX/SRET oracle verified (±0.04% spread · ±2% CB armed)',
  },
  {
    id: 'NOC-103',
    timestamp: '14:21:01',
    category: 'payment',
    level: 'INFO',
    nodeTag: 'CRDB-L2',
    message: 'Home-region Leaseholder ACID lock OK · 3-party & Trust PoR variance $0.00',
  },
  {
    id: 'NOC-104',
    timestamp: '14:20:54',
    category: 'security',
    level: 'BLOCK',
    nodeTag: 'OTEL-PII',
    message: 'PII Scrubber verified 0 sensitive tokens in ClickHouse WORM · SBOM signed',
  },
  {
    id: 'NOC-105',
    timestamp: '14:20:49',
    category: 'payment',
    level: 'INFO',
    nodeTag: 'L2-GUARD',
    message: 'MEV-protected Polygon batch settled (0.04% slippage < 0.1% hard-cap · 1-block guard OK)',
  },
];
