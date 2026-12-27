export type AppMode = 'home' | 'b2c' | 'admin' | 'monitor' | 'customers';

export type MobileTab = 'home' | 'market' | 'pay';

export type AdminView = 'security' | 'liquidity' | 'noc' | 'noc3d';

export type PaymentCurrency = 'USD' | 'JPY' | 'KRW';

export type AiFdsScenario = 'normal' | 'delay_small' | 'delay_large';

export type PropertyCategory = 'land' | 'building' | 'golf';

export interface RwaProperty {
  id: string;
  name: string;
  shortName: string;
  category: PropertyCategory;
  categoryLabel: string;
  location: string;
  trustCompany: string;
  trustCertId: string;
  appraisalKrw: number; // 감정평가액 (원)
  annualYieldPct: number; // 예상 연 임대 배당률 (%)
  myHoldingKrw: number; // 내 보유 지분 평가액 (원)
  initialHoldingKrw: number; // 기준 지분 (배당 권리 보존 계산용)
  tokenPriceKrw: number; // 1 SRET 기준가 (원)
  nextDividendDate: string;
  accumulatedDividendKrw: number; // 누적 임대 배당금 (원)
  zeroTouchEnabled: boolean; // 동적 결제 담보(Zero-Touch) 연결 여부
  occupancyOrStatus: string;
}

export type PipelineStepStatus = 'idle' | 'running' | 'success' | 'fallback' | 'blocked';

export interface PipelineStepState {
  stepNumber: number;
  title: string;
  targetMs: number;
  actualMs: number | null;
  status: PipelineStepStatus;
  detail: string;
}

export interface ZkComplianceReceipt {
  txId: string;
  timestamp: string;
  merchantName: string;
  currency: PaymentCurrency;
  originalAmount: number;
  usdEquivalent: number;
  krwEquivalent: number;
  anonymousToken: string;
  approvalCode: string;
  zkProofHash: string;
  kycValid: boolean;
  erc3643LimitValid: boolean;
  stusdUsedUsd: number;
  sretLiquidatedKrw: number;
  liquidatedPropertyName: string | null;
  remainingSretTotalKrw: number;
  preservedDividendRatioPct: number;
  feeUsd: number;
  buybackAllocationUsd: number;
  totalDurationMs: number;
  aiRiskScore: number | null;
  executionPath: 'normal' | 'fallback' | 'fail_closed';
}

export interface BatchSettlementTx {
  id: string;
  timestamp: string;
  merchant: string;
  amountUsd: number;
  sretLiquidatedKrw: number;
  feeUsd: number;
  status: 'pending' | 'settled';
  batchId?: string;
  chain?: 'BSC' | 'Polygon';
  txHash?: string;
}

export interface BatchRecord {
  batchId: string;
  timestamp: string;
  chain: 'BSC' | 'Polygon';
  txCount: number;
  totalVolumeUsd: number;
  gasSavedPct: number;
  txHash: string;
}

export interface AsyncAuditItem {
  id: string;
  timestamp: string;
  txId: string;
  merchant: string;
  amountUsd: number;
  reason: string;
  fallbackRule: string;
  status: 'queued' | 'cleared';
}

export interface MultisigRequest {
  id: string;
  title: string;
  counterparty: string;
  amountUsd: number;
  category: 'B2B 무역 정산' | '기관 신탁 출금' | 'MM 유동성 재배치';
  signatures: number;
  requiredSignatures: number;
  signers: string[];
  status: 'awaiting_sig' | 'timelock' | 'executed';
  timelockSecondsRemaining: number; // 48h = 172800s
}

export interface BurnTransaction {
  id: string;
  timestamp: string;
  burnedSolarti: number;
  usdValue: number;
  chain: 'BSC' | 'Polygon';
  txHash: string;
  source: string;
}

export interface AmmPool {
  id: string;
  symbol: 'KRW' | 'USD' | 'STUSD';
  name: string;
  balanceDisplay: string;
  balanceUsd: number;
  utilizationPct: number;
  apy24h: number;
}

export interface CexMarketMakerRow {
  exchange: string;
  pair: string;
  spreadPct: number;
  volume24hUsd: number;
  depth2PctUsd: number;
  status: '정상 가동';
}

export interface TelemetryPoint {
  time: string;
  totalLatencyMs: number;
  otOcnMs: number;
  aiFdsMs: number;
  tps: number;
  stusdVolumeUsd: number;
  sretLiquidatedUsd: number;
  preservedRatioPct: number;
  ammSlippagePct: number;
  burnedSolartiCumulative: number;
}

export type MonitorEventCategory = 'payment' | 'security' | 'liquidity';

export type MonitorEventSeverity = 'normal' | 'warning' | 'critical';

export interface MonitorEvent {
  id: string;
  timestamp: string;
  category: MonitorEventCategory;
  severity: MonitorEventSeverity;
  title: string;
  detail: string;
  metric?: string;
}

export type GlobalRegion = 'APAC' | 'NA' | 'EU' | 'MENA';

export type CustomerKycStatus = 'verified' | 'pending' | 'reverify' | 'frozen';

export type CustomerTier = 'Diamond VIP' | 'Gold VIP' | 'Standard';

export type CustomerAccountType = '개인' | '법인·기관';

export interface GlobalCustomer {
  id: string;
  name: string;
  localName?: string;
  email: string;
  countryCode: string;
  countryName: string;
  city: string;
  region: GlobalRegion;
  regionLabel: string;
  preferredCurrency: 'USD' | 'KRW' | 'JPY' | 'EUR' | 'GBP' | 'SGD' | 'AED';
  accountType: CustomerAccountType;
  tier: CustomerTier;
  kycStatus: CustomerKycStatus;
  passkeyEnabled: boolean;
  zeroTouchEnabled: boolean;
  visaCardLast4: string;
  visaCardPaused: boolean;
  sretHoldingUsd: number;
  stusdBalanceUsd: number;
  solartiStaked: number;
  annualLimitUsedPct: number;
  aiFdsRiskScore: number;
  walletAddress: string;
  joinedDate: string;
  lastActiveAt: string;
  adminNote: string;
}

export interface PlatformNotification {
  id: string;
  timestamp: string;
  severity: 'normal' | 'warning' | 'critical';
  title: string;
  detail: string;
  targetMode: AppMode;
  targetAdminView?: AdminView;
  read: boolean;
}



