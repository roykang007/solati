import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRightLeft } from 'lucide-react';
import { DemoTourBar, TOUR_STEPS } from './components/DemoTourBar';
import { Header } from './components/Header';
import { IrReportModal } from './components/IrReportModal';
import { NotificationDrawer } from './components/NotificationDrawer';
import {
  WHITEPAPER_STORAGE_KEY,
  WhitepaperStudioModal,
  type WhitepaperLiveContext,
} from './components/WhitepaperStudioModal';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { LiquidityBurnView } from './components/admin/LiquidityBurnView';
import { Noc3DDashboardView } from './components/admin/Noc3DDashboardView';
import { NocDashboardView } from './components/admin/NocDashboardView';
import { SecurityReconciliationView } from './components/admin/SecurityReconciliationView';
import { HomeServicePage } from './components/home/HomeServicePage';
import type { NocScenario } from './data/nocTopology';
import { CustomerDbAdmin } from './components/customers/CustomerDbAdmin';
import { HomeCardTab } from './components/mobile/HomeCardTab';
import { MobileAppFrame } from './components/mobile/MobileAppFrame';
import { PatentPipelineMonitor } from './components/mobile/PatentPipelineMonitor';
import { PaymentSimulatorTab, toUsdEquivalent } from './components/mobile/PaymentSimulatorTab';
import { RwaMarketTab } from './components/mobile/RwaMarketTab';
import { MonitoringDashboard } from './components/monitor/MonitoringDashboard';
import { INITIAL_GLOBAL_CUSTOMERS } from './data/globalCustomers';
import {
  FX_RATES,
  INITIAL_AMM_POOLS,
  INITIAL_ASYNC_AUDITS,
  INITIAL_BATCH_RECORDS,
  INITIAL_BURN_LOGS,
  INITIAL_CEX_MM_ROWS,
  INITIAL_MONITOR_EVENTS,
  INITIAL_MULTISIG_REQUESTS,
  INITIAL_PENDING_BATCH_TXS,
  INITIAL_PIPELINE_STEPS,
  INITIAL_PROPERTIES,
  INITIAL_TELEMETRY_POINTS,
} from './data/initialState';
import { UI_TEXT, type AppLang } from './i18n/translations';
import type {
  AdminView,
  AiFdsScenario,
  AppMode,
  AsyncAuditItem,
  BatchRecord,
  BatchSettlementTx,
  BurnTransaction,
  GlobalCustomer,
  MobileTab,
  MonitorEvent,
  MonitorEventCategory,
  MonitorEventSeverity,
  MultisigRequest,
  PaymentCurrency,
  PipelineStepState,
  PlatformNotification,
  RwaProperty,
  TelemetryPoint,
  ZkComplianceReceipt,
} from './types/solartique';

const STORAGE_KEY = 'global_solartique_state_v2';

function randomHex(length: number): string {
  const chars = '0123456789abcdef';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars[Math.floor(Math.random() * chars.length)];
  }
  return result;
}

function nowTimeString(): string {
  return new Date().toTimeString().slice(0, 8);
}

function nowDateTimeString(): string {
  return `2026-12-25 ${new Date().toTimeString().slice(0, 8)}`;
}

const MERCHANT_BY_CURRENCY: Record<PaymentCurrency, string> = {
  USD: 'Apple Fifth Avenue, New York',
  JPY: 'GINZA SIX Flagship, Tokyo',
  KRW: '롯데면세점 명동본점, Seoul',
};

const INITIAL_NOTIFICATIONS: PlatformNotification[] = [
  {
    id: 'NOTIF-01',
    timestamp: '14:19:20',
    severity: 'normal',
    title: '3자 자동 대사 무결성 검증 통과',
    detail: '온체인 STUSD 발행량 · PostgreSQL DB · 신탁은행 예치금 오차 $0.00 일치',
    targetMode: 'admin',
    targetAdminView: 'security',
    read: false,
  },
  {
    id: 'NOTIF-02',
    timestamp: '14:00:05',
    severity: 'normal',
    title: 'SOLARTI 정기 자동 바이백·소각 완료',
    detail: 'Polygon 네트워크로 4,285.71 SOLARTI 영구 소각 전송 완료',
    targetMode: 'admin',
    targetAdminView: 'liquidity',
    read: true,
  },
];

interface PersistedState {
  lang: AppLang;
  properties: RwaProperty[];
  stusdBalance: number;
  activeCustomerId: string;
  customers: GlobalCustomer[];
  receiptHistory: ZkComplianceReceipt[];
  otOcnAvgSec: number;
  reconciliationBaseUsd: number;
  circuitBreakerActive: boolean;
  multisigRequests: MultisigRequest[];
  pendingBatchTxs: BatchSettlementTx[];
  batchRecords: BatchRecord[];
  asyncAudits: AsyncAuditItem[];
  cumulativeFeeUsd: number;
  pendingBuybackUsd: number;
  cumulativeBurnedSolarti: number;
  burnLogs: BurnTransaction[];
  fdsStats: {
    normalCount: number;
    fallbackCount: number;
    blockedCount: number;
    avgScore: number;
  };
}

function loadPersistedState(): Partial<PersistedState> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Partial<PersistedState>;
  } catch {
    return {};
  }
}

export default function App() {
  const initialSaved = useMemo(() => loadPersistedState(), []);

  // 글로벌 UI / 언어 / 모달 상태 (기본 진입 화면: 공식 서비스 홈페이지)
  const [lang, setLang] = useState<AppLang>(initialSaved.lang ?? 'ko');
  const [mode, setMode] = useState<AppMode>('home');
  const [mobileTab, setMobileTab] = useState<MobileTab>('home');
  const [adminView, setAdminView] = useState<AdminView>('security');
  const [nocScenario, setNocScenario] = useState<NocScenario>('normal');
  const [nocTraceTriggerKey, setNocTraceTriggerKey] = useState<number>(0);
  // NOC 9대 심층 방어 & 어드민 2인 교차 승인(Four-Eyes FIDO2) 상태 (백서 생성 시 자동 포함)
  const [nocFourEyesVerified, setNocFourEyesVerified] = useState<boolean>(false);
  const [nocTelemetry, setNocTelemetry] = useState({
    scaleLabel: '1억 명',
    blockedThreats: 128_492,
    lastChaosAuditAt: '09:12:04',
  });
  const [showIrReport, setShowIrReport] = useState(false);
  const [showWhitepaperStudio, setShowWhitepaperStudio] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  // 투자자 데모 투어 상태 (6단계)
  const [tourActive, setTourActive] = useState(false);
  const [tourStep, setTourStep] = useState(0);

  // 글로벌 고객 DB & 활성 B2C 페르소나
  const [customers, setCustomers] = useState<GlobalCustomer[]>(
    initialSaved.customers && initialSaved.customers.length > 0
      ? initialSaved.customers
      : INITIAL_GLOBAL_CUSTOMERS,
  );
  const [activeCustomerId, setActiveCustomerId] = useState<string>(
    initialSaved.activeCustomerId ?? 'GS-GLB-0001',
  );

  // B2C 사용자 자산 & 영수증 보관함 상태
  const [properties, setProperties] = useState<RwaProperty[]>(
    initialSaved.properties ?? INITIAL_PROPERTIES,
  );
  const [selectedPropertyId, setSelectedPropertyId] = useState<string | null>(null);
  const [stusdBalance, setStusdBalance] = useState<number>(initialSaved.stusdBalance ?? 45.0);
  const [receiptHistory, setReceiptHistory] = useState<ZkComplianceReceipt[]>(
    initialSaved.receiptHistory ?? [],
  );

  // 결제 시뮬레이터 상태
  const [currency, setCurrency] = useState<PaymentCurrency>('USD');
  const [amount, setAmount] = useState<number>(120);
  const [scenario, setScenario] = useState<AiFdsScenario>('normal');
  const [isPipelineRunning, setIsPipelineRunning] = useState(false);
  const [pipelineSteps, setPipelineSteps] = useState<PipelineStepState[]>(INITIAL_PIPELINE_STEPS);
  const [elapsedMs, setElapsedMs] = useState<number>(0);
  const [lastReceipt, setLastReceipt] = useState<ZkComplianceReceipt | null>(
    initialSaved.receiptHistory?.[0] ?? null,
  );

  // B2B·어드민 실시간 연동 상태
  const [otOcnAvgSec, setOtOcnAvgSec] = useState<number>(initialSaved.otOcnAvgSec ?? 0.219);
  const [reconciliationBaseUsd, setReconciliationBaseUsd] = useState<number>(
    initialSaved.reconciliationBaseUsd ?? 12_480_500.0,
  );
  const [circuitBreakerActive, setCircuitBreakerActive] = useState<boolean>(
    initialSaved.circuitBreakerActive ?? false,
  );
  const [multisigRequests, setMultisigRequests] = useState<MultisigRequest[]>(
    initialSaved.multisigRequests ?? INITIAL_MULTISIG_REQUESTS,
  );
  const [pendingBatchTxs, setPendingBatchTxs] = useState<BatchSettlementTx[]>(
    initialSaved.pendingBatchTxs ?? INITIAL_PENDING_BATCH_TXS,
  );
  const [batchRecords, setBatchRecords] = useState<BatchRecord[]>(
    initialSaved.batchRecords ?? INITIAL_BATCH_RECORDS,
  );
  const [asyncAudits, setAsyncAudits] = useState<AsyncAuditItem[]>(
    initialSaved.asyncAudits ?? INITIAL_ASYNC_AUDITS,
  );

  // 유동성·SOLARTI 소각 실시간 연동 상태
  const [ammPools] = useState(INITIAL_AMM_POOLS);
  const [cexRows] = useState(INITIAL_CEX_MM_ROWS);
  const [cumulativeFeeUsd, setCumulativeFeeUsd] = useState<number>(
    initialSaved.cumulativeFeeUsd ?? 18_420.5,
  );
  const [pendingBuybackUsd, setPendingBuybackUsd] = useState<number>(
    initialSaved.pendingBuybackUsd ?? 642.8,
  );
  const [cumulativeBurnedSolarti, setCumulativeBurnedSolarti] = useState<number>(
    initialSaved.cumulativeBurnedSolarti ?? 142_857.14,
  );
  const [burnLogs, setBurnLogs] = useState<BurnTransaction[]>(
    initialSaved.burnLogs ?? INITIAL_BURN_LOGS,
  );

  // 실시간 통합 모니터링 & 알림 센터 상태
  const [telemetryPoints, setTelemetryPoints] = useState<TelemetryPoint[]>(INITIAL_TELEMETRY_POINTS);
  const [monitorEvents, setMonitorEvents] = useState<MonitorEvent[]>(INITIAL_MONITOR_EVENTS);
  const [notifications, setNotifications] = useState<PlatformNotification[]>(INITIAL_NOTIFICATIONS);
  const [isMonitoringStreaming, setIsMonitoringStreaming] = useState<boolean>(true);
  const [fdsStats, setFdsStats] = useState(
    initialSaved.fdsStats ?? {
      normalCount: 1248,
      fallbackCount: 6,
      blockedCount: 2,
      avgScore: 13.8,
    },
  );

  const timersRef = useRef<number[]>([]);

  const activeCustomer = useMemo(
    () => customers.find((c) => c.id === activeCustomerId) ?? customers[0],
    [activeCustomerId, customers],
  );

  const totalSretKrw = properties.reduce((acc, p) => acc + p.myHoldingKrw, 0);
  const initialTotalSretKrw = properties.reduce((acc, p) => acc + p.initialHoldingKrw, 0);
  const zeroTouchCount = properties.filter((p) => p.zeroTouchEnabled).length;
  const queuedAuditCount = asyncAudits.filter((a) => a.status === 'queued').length;
  const unreadNotificationCount = notifications.filter((n) => !n.read).length;

  // localStorage 자동 저장
  useEffect(() => {
    try {
      const payload: PersistedState = {
        lang,
        properties,
        stusdBalance,
        activeCustomerId,
        customers,
        receiptHistory: receiptHistory.slice(0, 25),
        otOcnAvgSec,
        reconciliationBaseUsd,
        circuitBreakerActive,
        multisigRequests,
        pendingBatchTxs,
        batchRecords,
        asyncAudits,
        cumulativeFeeUsd,
        pendingBuybackUsd,
        cumulativeBurnedSolarti,
        burnLogs: burnLogs.slice(0, 25),
        fdsStats,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors in restricted sandboxes
    }
  }, [
    activeCustomerId,
    asyncAudits,
    batchRecords,
    burnLogs,
    circuitBreakerActive,
    cumulativeBurnedSolarti,
    cumulativeFeeUsd,
    customers,
    fdsStats,
    lang,
    multisigRequests,
    otOcnAvgSec,
    pendingBatchTxs,
    pendingBuybackUsd,
    properties,
    receiptHistory,
    reconciliationBaseUsd,
    stusdBalance,
  ]);

  const pushMonitorEvent = useCallback(
    (
      category: MonitorEventCategory,
      severity: MonitorEventSeverity,
      title: string,
      detail: string,
      metric?: string,
      targetMode?: AppMode,
      targetAdminView?: AdminView,
    ) => {
      const ts = nowTimeString();
      setMonitorEvents((prev) => [
        {
          id: `EV-${Math.floor(2000 + Math.random() * 7999)}`,
          timestamp: ts,
          category,
          severity,
          title,
          detail,
          metric,
        },
        ...prev.slice(0, 29),
      ]);

      setNotifications((prev) => [
        {
          id: `NOTIF-${Math.floor(1000 + Math.random() * 8999)}`,
          timestamp: ts,
          severity,
          title,
          detail,
          targetMode:
            targetMode ??
            (category === 'payment' ? 'b2c' : category === 'liquidity' ? 'admin' : 'monitor'),
          targetAdminView,
          read: false,
        },
        ...prev.slice(0, 24),
      ]);
    },
    [],
  );

  const clearPipelineTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearPipelineTimers();
  }, [clearPipelineTimers]);

  // 48시간 타임락 실시간 카운트다운
  useEffect(() => {
    const interval = window.setInterval(() => {
      setMultisigRequests((prev) =>
        prev.map((req) =>
          req.status === 'timelock' && req.timelockSecondsRemaining > 0
            ? { ...req, timelockSecondsRemaining: req.timelockSecondsRemaining - 1 }
            : req,
        ),
      );
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  // 실시간 모니터링 차트 스트리밍 (2.5초 주기)
  useEffect(() => {
    if (!isMonitoringStreaming) return;
    const preservedRatio =
      initialTotalSretKrw > 0 ? Math.min(100, (totalSretKrw / initialTotalSretKrw) * 100) : 100;

    const timer = window.setInterval(() => {
      setTelemetryPoints((prev) => {
        const jitter = (range: number) => Math.round((Math.random() - 0.5) * range);
        const otOcnMs = Math.max(198, Math.min(242, Math.round(otOcnAvgSec * 1000) + jitter(14)));
        const aiFdsMs = Math.max(132, Math.min(175, 148 + jitter(24)));
        const totalLatencyMs = Math.max(750, Math.min(860, 440 + otOcnMs + aiFdsMs + jitter(18)));
        const nextPoint: TelemetryPoint = {
          time: nowTimeString(),
          totalLatencyMs,
          otOcnMs,
          aiFdsMs,
          tps: circuitBreakerActive ? 0 : Math.max(122, Math.min(168, 144 + jitter(22))),
          stusdVolumeUsd: circuitBreakerActive ? 0 : Math.max(25, 58 + jitter(38)),
          sretLiquidatedUsd: circuitBreakerActive ? 0 : Math.max(60, 132 + jitter(70)),
          preservedRatioPct: Number(preservedRatio.toFixed(2)),
          ammSlippagePct: Number((0.036 + Math.random() * 0.014).toFixed(3)),
          burnedSolartiCumulative: cumulativeBurnedSolarti,
        };
        return [...prev.slice(-13), nextPoint];
      });
    }, 2500);

    return () => window.clearInterval(timer);
  }, [
    circuitBreakerActive,
    cumulativeBurnedSolarti,
    initialTotalSretKrw,
    isMonitoringStreaming,
    otOcnAvgSec,
    totalSretKrw,
  ]);

  // 원클릭 데모 초기화
  const handleResetDemo = useCallback(() => {
    clearPipelineTimers();
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      window.localStorage.removeItem(WHITEPAPER_STORAGE_KEY);
    } catch {
      // ignore
    }
    setShowWhitepaperStudio(false);
    setNocScenario('normal');
    setNocFourEyesVerified(false);
    setNocTelemetry({ scaleLabel: '1억 명', blockedThreats: 128_492, lastChaosAuditAt: '09:12:04' });
    setCustomers(INITIAL_GLOBAL_CUSTOMERS);
    setActiveCustomerId('GS-GLB-0001');
    setProperties(INITIAL_PROPERTIES);
    setSelectedPropertyId(null);
    setStusdBalance(45.0);
    setReceiptHistory([]);
    setLastReceipt(null);
    setPipelineSteps(INITIAL_PIPELINE_STEPS);
    setElapsedMs(0);
    setIsPipelineRunning(false);
    setCurrency('USD');
    setAmount(120);
    setScenario('normal');
    setOtOcnAvgSec(0.219);
    setReconciliationBaseUsd(12_480_500.0);
    setCircuitBreakerActive(false);
    setMultisigRequests(INITIAL_MULTISIG_REQUESTS);
    setPendingBatchTxs(INITIAL_PENDING_BATCH_TXS);
    setBatchRecords(INITIAL_BATCH_RECORDS);
    setAsyncAudits(INITIAL_ASYNC_AUDITS);
    setCumulativeFeeUsd(18_420.5);
    setPendingBuybackUsd(642.8);
    setCumulativeBurnedSolarti(142_857.14);
    setBurnLogs(INITIAL_BURN_LOGS);
    setTelemetryPoints(INITIAL_TELEMETRY_POINTS);
    setMonitorEvents(INITIAL_MONITOR_EVENTS);
    setFdsStats({ normalCount: 1248, fallbackCount: 6, blockedCount: 2, avgScore: 13.8 });
    setNotifications([
      {
        id: `NOTIF-RESET-${Date.now()}`,
        timestamp: nowTimeString(),
        severity: 'normal',
        title: lang === 'ko' ? '데모 세션 초기화 완료' : 'Demo Session Reset Complete',
        detail:
          lang === 'ko'
            ? '모든 자산, 100명 고객 DB, 서킷 브레이커 및 소각 기록이 초기 발표 상태로 복원되었습니다.'
            : 'All balances, 100 global customers, circuit breaker, and burn records restored to baseline.',
        targetMode: 'b2c',
        read: false,
      },
      ...INITIAL_NOTIFICATIONS,
    ]);
  }, [clearPipelineTimers, lang]);

  // 고객 DB에서 특정 고객을 B2C 모바일 활성 계정으로 전환
  const handleSelectActiveB2cCustomer = useCallback(
    (customerId: string) => {
      const target = customers.find((c) => c.id === customerId);
      if (!target) return;

      setActiveCustomerId(customerId);
      setStusdBalance(target.stusdBalanceUsd);

      const targetTotalKrw = Math.max(1_000_000, Math.round(target.sretHoldingUsd * FX_RATES.USD_TO_KRW));
      const ratios = [0.43, 0.3, 0.27];
      setProperties(
        INITIAL_PROPERTIES.map((prop, idx) => {
          const share = Math.round((targetTotalKrw * ratios[idx]) / 10_000) * 10_000;
          return {
            ...prop,
            myHoldingKrw: share,
            initialHoldingKrw: share,
            zeroTouchEnabled: target.zeroTouchEnabled ? idx < 2 : false,
          };
        }),
      );

      setMode('b2c');
      setMobileTab('home');
      pushMonitorEvent(
        'security',
        target.kycStatus === 'frozen' || target.visaCardPaused ? 'warning' : 'normal',
        `B2C 모바일 계정 전환 (${target.id})`,
        `${target.name} (${target.countryName} · ${target.tier}) 계정이 B2C 모바일 시뮬레이터에 실시간 연동되었습니다.`,
        target.countryCode,
        'b2c',
      );
    },
    [customers, pushMonitorEvent],
  );

  // RWA 매물 Zero-Touch 담보 토글
  const handleToggleZeroTouch = (propertyId: string) => {
    setProperties((prev) => {
      const next = prev.map((p) =>
        p.id === propertyId ? { ...p, zeroTouchEnabled: !p.zeroTouchEnabled } : p,
      );
      const anyLinked = next.some((p) => p.zeroTouchEnabled);
      setCustomers((cPrev) =>
        cPrev.map((c) => (c.id === activeCustomerId ? { ...c, zeroTouchEnabled: anyLinked } : c)),
      );
      return next;
    });
  };

  // SRET 추가 청약 시뮬레이션
  const handleSubscribeSret = (propertyId: string, addAmountKrw: number) => {
    setProperties((prev) =>
      prev.map((p) =>
        p.id === propertyId
          ? {
              ...p,
              myHoldingKrw: p.myHoldingKrw + addAmountKrw,
              initialHoldingKrw: p.initialHoldingKrw + addAmountKrw,
            }
          : p,
      ),
    );
    pushMonitorEvent(
      'payment',
      'normal',
      `SRET 추가 청약 완료 (+₩${(addAmountKrw / 10_000).toLocaleString('ko-KR')}만)`,
      `${activeCustomer.name} 계정의 부동산 RWA 지분이 증가하여 월 임대 배당 및 담보 한도가 확대되었습니다.`,
      `+₩${(addAmountKrw / 10_000).toLocaleString('ko-KR')}만`,
      'b2c',
    );
  };

  // STUSD 충전
  const handleTopUpStusd = (addUsd: number) => {
    setStusdBalance((prev) => Number((prev + addUsd).toFixed(2)));
  };

  // Visa 1초 결제 & 5단계 특허 파이프라인 실행
  const executeVisaPayment = useCallback(
    (override?: {
      currency?: PaymentCurrency;
      amount?: number;
      scenario?: AiFdsScenario;
    }) => {
      const isCustomerBlocked =
        activeCustomer.kycStatus === 'frozen' ||
        activeCustomer.visaCardPaused ||
        activeCustomer.kycStatus !== 'verified';

      if (isPipelineRunning || circuitBreakerActive || isCustomerBlocked) return;

      const execCurrency = override?.currency ?? currency;
      const execAmount = override?.amount ?? amount;
      const execScenario = override?.scenario ?? scenario;

      const usdEq = Number(toUsdEquivalent(execCurrency, execAmount).toFixed(2));
      const krwEq = Math.round(usdEq * FX_RATES.USD_TO_KRW);

      const usedStusd = Number(Math.min(stusdBalance, usdEq).toFixed(2));
      const shortfallUsd = Number(Math.max(0, usdEq - usedStusd).toFixed(2));
      const shortfallKrw = Math.round(shortfallUsd * FX_RATES.USD_TO_KRW);

      const linkedProps = properties.filter((p) => p.zeroTouchEnabled && p.myHoldingKrw > 0);
      const linkedCapacityKrw = linkedProps.reduce((acc, p) => acc + p.myHoldingKrw, 0);

      if (execScenario !== 'delay_large' && shortfallKrw > linkedCapacityKrw) {
        return;
      }

      clearPipelineTimers();
      setIsPipelineRunning(true);
      setElapsedMs(0);
      setPipelineSteps(
        INITIAL_PIPELINE_STEPS.map((s) => ({
          ...s,
          status: s.stepNumber === 1 ? 'running' : 'idle',
          actualMs: null,
        })),
      );

      const txId = `TX-${Math.floor(91000 + Math.random() * 8900)}`;
      const merchantName = MERCHANT_BY_CURRENCY[execCurrency];
      const feeUsd = Number(Math.max(0.58, usdEq * 0.0048).toFixed(2));
      const buybackTotalUsd = Number((feeUsd * 0.5).toFixed(2));
      const instantBurnUsd = Number((buybackTotalUsd * 0.6).toFixed(2));
      const queuedBuybackUsd = Number((buybackTotalUsd - instantBurnUsd).toFixed(2));
      const instantBurnSolarti = Number((instantBurnUsd / FX_RATES.SOLARTI_PRICE_USD).toFixed(2));

      const t1 = window.setTimeout(() => {
        setElapsedMs(10);
        setPipelineSteps((prev) =>
          prev.map((s) => {
            if (s.stepNumber === 1) {
              return {
                ...s,
                status: 'success',
                actualMs: 10,
                detail: `실시간 환율(1 USD = ₩${FX_RATES.USD_TO_KRW.toLocaleString('ko-KR')}) · ${activeCustomer.tier} 수수료 40% 할인 적용 (0.48%)`,
              };
            }
            if (s.stepNumber === 2) return { ...s, status: 'running' };
            return s;
          }),
        );
      }, 220);
      timersRef.current.push(t1);

      if (execScenario === 'delay_large') {
        const t2Block = window.setTimeout(() => {
          const step2Ms = 338;
          const totalMs = 10 + step2Ms;
          setElapsedMs(totalMs);
          setPipelineSteps((prev) =>
            prev.map((s) => {
              if (s.stepNumber === 2) {
                return {
                  ...s,
                  status: 'blocked',
                  actualMs: step2Ms,
                  detail: `AI 추론 ${step2Ms}ms 지연(>300ms) + 고액($${usdEq.toLocaleString('en-US')}) 감지 → 안전 최우선 백엔드 자동 차단 (Fail-Closed)`,
                };
              }
              if (s.stepNumber >= 3) {
                return {
                  ...s,
                  status: 'idle',
                  actualMs: null,
                  detail: '2단계 Fail-Closed 보호 차단으로 실행 중단 (담보·잔액 미차감)',
                };
              }
              return s;
            }),
          );

          const blockedReceipt: ZkComplianceReceipt = {
            txId,
            timestamp: nowTimeString(),
            merchantName,
            currency: execCurrency,
            originalAmount: execAmount,
            usdEquivalent: usdEq,
            krwEquivalent: krwEq,
            anonymousToken: 'BLOCKED_NO_TOKEN',
            approvalCode: 'FAIL-CLOSED',
            zkProofHash: '0x0000000000000000',
            kycValid: true,
            erc3643LimitValid: true,
            stusdUsedUsd: 0,
            sretLiquidatedKrw: 0,
            liquidatedPropertyName: null,
            remainingSretTotalKrw: totalSretKrw,
            preservedDividendRatioPct:
              initialTotalSretKrw > 0 ? (totalSretKrw / initialTotalSretKrw) * 100 : 100,
            feeUsd: 0,
            buybackAllocationUsd: 0,
            totalDurationMs: totalMs,
            aiRiskScore: null,
            executionPath: 'fail_closed',
          };
          setLastReceipt(blockedReceipt);
          setReceiptHistory((prev) => [blockedReceipt, ...prev.slice(0, 24)]);
          setFdsStats((prev) => ({ ...prev, blockedCount: prev.blockedCount + 1 }));
          setTelemetryPoints((prev) => [
            ...prev.slice(-13),
            {
              time: nowTimeString(),
              totalLatencyMs: totalMs,
              otOcnMs: Math.round(otOcnAvgSec * 1000),
              aiFdsMs: step2Ms,
              tps: 138,
              stusdVolumeUsd: 0,
              sretLiquidatedUsd: 0,
              preservedRatioPct:
                initialTotalSretKrw > 0
                  ? Number(Math.min(100, (totalSretKrw / initialTotalSretKrw) * 100).toFixed(2))
                  : 100,
              ammSlippagePct: 0.04,
              burnedSolartiCumulative: cumulativeBurnedSolarti,
            },
          ]);
          pushMonitorEvent(
            'security',
            'critical',
            `AI-FDS 고액 거래 Fail-Closed 자동 차단 (${txId})`,
            `${activeCustomer.name} · ${merchantName} ($${usdEq.toLocaleString('en-US')}) AI 추론 ${step2Ms}ms 지연으로 차단`,
            `${step2Ms}ms`,
            'monitor',
          );
          setIsPipelineRunning(false);
        }, 680);
        timersRef.current.push(t2Block);
        return;
      }

      const isFallback = execScenario === 'delay_small';
      const step2Ms = isFallback ? 314 : 150;
      const aiScore = isFallback ? null : Math.floor(11 + Math.random() * 9);

      const t2 = window.setTimeout(() => {
        setElapsedMs(10 + step2Ms);
        setPipelineSteps((prev) =>
          prev.map((s) => {
            if (s.stepNumber === 2) {
              return {
                ...s,
                status: isFallback ? 'fallback' : 'success',
                actualMs: step2Ms,
                detail: isFallback
                  ? `AI 응답 ${step2Ms}ms 지연(>300ms) · 소액($${usdEq.toFixed(2)}) 기본 룰 무중단 우회 승인(Fallback) & Async Audit 적재`
                  : `AI-FDS 위험점수 ${aiScore}/100점 (정상 거래 판정 · 이상징후 없음)`,
              };
            }
            if (s.stepNumber === 3) return { ...s, status: 'running' };
            return s;
          }),
        );
      }, 580);
      timersRef.current.push(t2);

      const step3Ms = 140;
      const t3 = window.setTimeout(() => {
        let remainingNeedKrw = shortfallKrw;
        const touchedNames: string[] = [];

        const nextProperties = properties.map((p) => {
          if (!p.zeroTouchEnabled || remainingNeedKrw <= 0 || p.myHoldingKrw <= 0) {
            return p;
          }
          const deduct = Math.min(p.myHoldingKrw, remainingNeedKrw);
          remainingNeedKrw -= deduct;
          touchedNames.push(p.shortName);
          return { ...p, myHoldingKrw: p.myHoldingKrw - deduct };
        });

        const nextTotalSret = nextProperties.reduce((acc, p) => acc + p.myHoldingKrw, 0);
        const preservedPct =
          initialTotalSretKrw > 0 ? Math.min(100, (nextTotalSret / initialTotalSretKrw) * 100) : 100;

        setProperties(nextProperties);
        setStusdBalance((prev) => Number(Math.max(0, prev - usedStusd).toFixed(2)));
        setElapsedMs(10 + step2Ms + step3Ms);

        setPipelineSteps((prev) =>
          prev.map((s) => {
            if (s.stepNumber === 3) {
              return {
                ...s,
                status: 'success',
                actualMs: step3Ms,
                detail:
                  shortfallKrw > 0
                    ? `STUSD $${usedStusd.toFixed(2)} 차감 후 부족분 ₩${shortfallKrw.toLocaleString('ko-KR')}만 ${touchedNames.join('·')} 담보에서 부분 유동화 (잔여 배당 ${preservedPct.toFixed(1)}% 보존)`
                    : `STUSD $${usedStusd.toFixed(2)} 전액 결제 완료 (SRET 담보 유동화 0원 · 100% 배당 보존)`,
              };
            }
            if (s.stepNumber === 4) return { ...s, status: 'running' };
            return s;
          }),
        );
      }, 920);
      timersRef.current.push(t3);

      const step4Ms = 100;
      const t4 = window.setTimeout(() => {
        const idempKey = `idem_${randomHex(8)}`;
        setElapsedMs(10 + step2Ms + step3Ms + step4Ms);
        setPipelineSteps((prev) =>
          prev.map((s) => {
            if (s.stepNumber === 4) {
              return {
                ...s,
                status: 'success',
                actualMs: step4Ms,
                detail: `PostgreSQL SELECT FOR UPDATE 행 잠금 및 멱등성 키(${idempKey}) 중복 검증 완료`,
              };
            }
            if (s.stepNumber === 5) return { ...s, status: 'running' };
            return s;
          }),
        );
      }, 1220);
      timersRef.current.push(t4);

      const step5Ms = isFallback ? 372 : 390;
      const t5 = window.setTimeout(() => {
        const totalMs = 10 + step2Ms + step3Ms + step4Ms + step5Ms;
        const remainingSretAfter = Math.max(0, totalSretKrw - shortfallKrw);
        const preservedPct =
          initialTotalSretKrw > 0
            ? Math.min(100, (remainingSretAfter / initialTotalSretKrw) * 100)
            : 100;

        setElapsedMs(totalMs);
        setPipelineSteps((prev) =>
          prev.map((s) =>
            s.stepNumber === 5
              ? {
                  ...s,
                  status: 'success',
                  actualMs: step5Ms,
                  detail: `KCAT Zero-IP(OT-OCN) 격벽 경유 Visa 승인 완료 (외부 IP 노출 0건 · 총 ${totalMs}ms)`,
                }
              : s,
          ),
        );

        const timestamp = nowTimeString();
        const approvedReceipt: ZkComplianceReceipt = {
          txId,
          timestamp,
          merchantName,
          currency: execCurrency,
          originalAmount: execAmount,
          usdEquivalent: usdEq,
          krwEquivalent: krwEq,
          anonymousToken: `zk_tok_${randomHex(10)}`,
          approvalCode: `VS${Math.floor(100000 + Math.random() * 899999)}`,
          zkProofHash: `0x${randomHex(24)}`,
          kycValid: true,
          erc3643LimitValid: true,
          stusdUsedUsd: usedStusd,
          sretLiquidatedKrw: shortfallKrw,
          liquidatedPropertyName: linkedProps[0]?.shortName ?? null,
          remainingSretTotalKrw: remainingSretAfter,
          preservedDividendRatioPct: preservedPct,
          feeUsd,
          buybackAllocationUsd: buybackTotalUsd,
          totalDurationMs: totalMs,
          aiRiskScore: aiScore,
          executionPath: isFallback ? 'fallback' : 'normal',
        };
        setLastReceipt(approvedReceipt);
        setReceiptHistory((prev) => [approvedReceipt, ...prev.slice(0, 24)]);

        setPendingBatchTxs((prev) => [
          {
            id: txId,
            timestamp,
            merchant: `${merchantName} (${activeCustomer.countryCode})`,
            amountUsd: usdEq,
            sretLiquidatedKrw: shortfallKrw,
            feeUsd,
            status: 'pending',
          },
          ...prev,
        ]);

        setReconciliationBaseUsd((prev) => Number((prev + shortfallUsd).toFixed(2)));
        setOtOcnAvgSec((prev) => Number(((prev * 4 + 0.214) / 5).toFixed(3)));

        if (isFallback) {
          setAsyncAudits((prev) => [
            {
              id: `AUD-${Math.floor(4500 + Math.random() * 499)}`,
              timestamp,
              txId,
              merchant: merchantName,
              amountUsd: usdEq,
              reason: `AI 추론 응답 ${step2Ms}ms 초과 (임계치 300ms)`,
              fallbackRule: '소액 기본 룰(ERC-3643 화이트리스트·일한도 이내) 무중단 우회 승인',
              status: 'queued',
            },
            ...prev,
          ]);
        }

        const nextBurnTotal = Number((cumulativeBurnedSolarti + instantBurnSolarti).toFixed(2));
        setCumulativeFeeUsd((prev) => Number((prev + feeUsd).toFixed(2)));
        setPendingBuybackUsd((prev) => Number((prev + queuedBuybackUsd).toFixed(2)));
        setCumulativeBurnedSolarti(nextBurnTotal);
        setBurnLogs((prev) => [
          {
            id: `BURN-${Math.floor(1100 + Math.random() * 899)}`,
            timestamp: nowDateTimeString(),
            burnedSolarti: instantBurnSolarti,
            usdValue: instantBurnUsd,
            chain: Math.random() > 0.5 ? 'Polygon' : 'BSC',
            txHash: `0x${randomHex(40)}`,
            source: `Visa 결제(${txId}) 수수료 자동 소각`,
          },
          ...prev,
        ]);

        setFdsStats((prev) => ({
          normalCount: isFallback ? prev.normalCount : prev.normalCount + 1,
          fallbackCount: isFallback ? prev.fallbackCount + 1 : prev.fallbackCount,
          blockedCount: prev.blockedCount,
          avgScore:
            aiScore !== null ? Number(((prev.avgScore * 9 + aiScore) / 10).toFixed(1)) : prev.avgScore,
        }));
        setTelemetryPoints((prev) => [
          ...prev.slice(-13),
          {
            time: timestamp,
            totalLatencyMs: totalMs,
            otOcnMs: Math.round(step5Ms * 0.56),
            aiFdsMs: step2Ms,
            tps: 148,
            stusdVolumeUsd: usedStusd,
            sretLiquidatedUsd: shortfallUsd,
            preservedRatioPct: Number(preservedPct.toFixed(2)),
            ammSlippagePct: 0.039,
            burnedSolartiCumulative: nextBurnTotal,
          },
        ]);
        pushMonitorEvent(
          'payment',
          isFallback ? 'warning' : 'normal',
          isFallback
            ? `AI 지연 소액 Fallback 우회 승인 (${txId})`
            : `Visa 1초 동적 RWA 결제 승인 (${txId})`,
          `${activeCustomer.name} · ${merchantName} ($${usdEq.toFixed(2)}) · SRET ₩${shortfallKrw.toLocaleString('ko-KR')} 유동화`,
          `${totalMs}ms`,
          'b2c',
        );

        setIsPipelineRunning(false);
      }, 1580);
      timersRef.current.push(t5);
    },
    [
      activeCustomer,
      amount,
      circuitBreakerActive,
      clearPipelineTimers,
      cumulativeBurnedSolarti,
      currency,
      initialTotalSretKrw,
      isPipelineRunning,
      otOcnAvgSec,
      properties,
      pushMonitorEvent,
      scenario,
      stusdBalance,
      totalSretKrw,
    ],
  );

  // 어드민 핸들러들
  const handleApproveMultisig = (id: string) => {
    if (circuitBreakerActive) return;
    setMultisigRequests((prev) =>
      prev.map((req) =>
        req.id === id
          ? {
              ...req,
              signatures: 3,
              signers: [...req.signers, '수탁 감사인 서명 완료'],
              status: 'timelock',
              timelockSecondsRemaining: 172_800,
            }
          : req,
      ),
    );
    pushMonitorEvent(
      'security',
      'normal',
      `3-of-5 멀티시그 승인 완료 (${id})`,
      '3번째 수탁 감사인 서명 확인 완료 · 48시간 안전 타임락 카운트다운 진입',
      '3/5 서명',
      'admin',
      'security',
    );
  };

  const handleExecuteBatchSettlement = (chain: 'Polygon' | 'BSC') => {
    if (pendingBatchTxs.length === 0 || circuitBreakerActive) return;
    const totalVol = pendingBatchTxs.reduce((acc, tx) => acc + tx.amountUsd, 0);
    const batchId = `BATCH-20261225-${nowTimeString().replace(/:/g, '').slice(0, 4)}`;
    const newBatch: BatchRecord = {
      batchId,
      timestamp: nowTimeString(),
      chain,
      txCount: pendingBatchTxs.length,
      totalVolumeUsd: Number(totalVol.toFixed(2)),
      gasSavedPct: 99.2,
      txHash: `0x${randomHex(40)}`,
    };
    setBatchRecords((prev) => [newBatch, ...prev]);
    setPendingBatchTxs([]);
    pushMonitorEvent(
      'liquidity',
      'normal',
      `온체인 배치 정산 완료 (${batchId})`,
      `${chain} 네트워크에 ${newBatch.txCount}건($${newBatch.totalVolumeUsd.toFixed(2)}) 묶음 기록 완료`,
      '가스 99.2%↓',
      'admin',
      'security',
    );
  };

  const handleClearAsyncAudit = (id: string) => {
    setAsyncAudits((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: 'cleared' } : item)),
    );
    pushMonitorEvent(
      'security',
      'normal',
      `Async Audit 사후 정밀 감사 종결 (${id})`,
      'Fallback 우회 승인 건 정밀 리스크 검토 완료 — 이상 징후 없음 확인',
      '종결',
      'admin',
      'security',
    );
  };

  const handleExecuteManualBurn = () => {
    if (pendingBuybackUsd <= 0 || circuitBreakerActive) return;
    const burnUsd = pendingBuybackUsd;
    const burnTokens = Number((burnUsd / FX_RATES.SOLARTI_PRICE_USD).toFixed(2));
    const nextTotal = Number((cumulativeBurnedSolarti + burnTokens).toFixed(2));
    setPendingBuybackUsd(0);
    setCumulativeBurnedSolarti(nextTotal);
    setBurnLogs((prev) => [
      {
        id: `BURN-${Math.floor(2000 + Math.random() * 899)}`,
        timestamp: nowDateTimeString(),
        burnedSolarti: burnTokens,
        usdValue: burnUsd,
        chain: 'Polygon',
        txHash: `0x${randomHex(40)}`,
        source: '바이백 대기 풀 일괄 매입·소각',
      },
      ...prev,
    ]);
    pushMonitorEvent(
      'liquidity',
      'normal',
      'SOLARTI 바이백 대기 풀 일괄 소각 실행',
      `$${burnUsd.toFixed(2)} 규모 시장가 매입 후 ${burnTokens.toLocaleString('en-US')} SOLARTI 영구 소각 완료`,
      `-${burnTokens.toFixed(1)} SL`,
      'admin',
      'liquidity',
    );
  };

  const handleUpdateCustomer = (
    id: string,
    patch: Partial<GlobalCustomer>,
    eventSummary?: string,
  ) => {
    setCustomers((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
    if (id === activeCustomerId && patch.zeroTouchEnabled !== undefined) {
      setProperties((prev) =>
        prev.map((p, idx) => ({
          ...p,
          zeroTouchEnabled: patch.zeroTouchEnabled ? idx < 2 : false,
        })),
      );
    }
    if (eventSummary) {
      pushMonitorEvent(
        'security',
        patch.kycStatus === 'frozen' || patch.visaCardPaused ? 'warning' : 'normal',
        `고객 DB 권한 변경 (${id})`,
        eventSummary,
        patch.kycStatus === 'frozen' ? '동결' : '갱신',
        'customers',
      );
    }
  };

  const handleAddCustomer = (newCustomer: GlobalCustomer) => {
    setCustomers((prev) => [newCustomer, ...prev]);
    pushMonitorEvent(
      'security',
      'normal',
      `신규 글로벌 고객 등록 (${newCustomer.id})`,
      `${newCustomer.name} (${newCustomer.countryName} · ${newCustomer.tier}) 계정이 ERC-3643 심사 큐에 등록되었습니다.`,
      newCustomer.countryCode,
      'customers',
    );
  };

  // 활성 B2C 고객의 실시간 자산을 100명 고객 DB에 양방향 동기화
  const syncedCustomers = useMemo(
    () =>
      customers.map((c) =>
        c.id === activeCustomerId
          ? {
              ...c,
              sretHoldingUsd: Math.round(totalSretKrw / FX_RATES.USD_TO_KRW),
              stusdBalanceUsd: stusdBalance,
              zeroTouchEnabled: zeroTouchCount > 0,
              annualLimitUsedPct: Number(Math.min(100, (totalSretKrw / 40_000_000) * 100).toFixed(1)),
            }
          : c,
      ),
    [activeCustomerId, customers, stusdBalance, totalSretKrw, zeroTouchCount],
  );

  // 6단계 투자자 데모 투어 동기화
  const syncViewForTourStep = useCallback((stepIdx: number) => {
    if (stepIdx === 0) {
      setMode('b2c');
      setMobileTab('market');
      setSelectedPropertyId('sret-gangnam-office');
    } else if (stepIdx === 1) {
      setMode('b2c');
      setMobileTab('pay');
      setCurrency('USD');
      setAmount(120);
      setScenario('normal');
    } else if (stepIdx === 2) {
      setMode('b2c');
      setMobileTab('pay');
      setCurrency('USD');
      setAmount(5000);
      setScenario('delay_large');
    } else if (stepIdx === 3) {
      setMode('admin');
      setAdminView('security');
    } else if (stepIdx === 4) {
      setMode('monitor');
    } else if (stepIdx === 5) {
      setMode('customers');
    }
  }, []);

  const handleStartOrToggleTour = () => {
    if (tourActive) {
      setTourActive(false);
    } else {
      setTourActive(true);
      setTourStep(0);
      syncViewForTourStep(0);
    }
  };

  const handleTourNext = () => {
    const next = Math.min(TOUR_STEPS.length - 1, tourStep + 1);
    setTourStep(next);
    syncViewForTourStep(next);
  };

  const handleTourPrev = () => {
    const prev = Math.max(0, tourStep - 1);
    setTourStep(prev);
    syncViewForTourStep(prev);
  };

  const handleTourStepAction = (stepIdx: number) => {
    if (stepIdx === 0) {
      handleSubscribeSret('sret-gangnam-office', 1_000_000);
    } else if (stepIdx === 1) {
      setMode('b2c');
      setMobileTab('pay');
      setCurrency('USD');
      setAmount(120);
      setScenario('normal');
      if (circuitBreakerActive) setCircuitBreakerActive(false);
      executeVisaPayment({ currency: 'USD', amount: 120, scenario: 'normal' });
    } else if (stepIdx === 2) {
      setMode('b2c');
      setMobileTab('pay');
      setCurrency('USD');
      setAmount(5000);
      setScenario('delay_large');
      if (circuitBreakerActive) setCircuitBreakerActive(false);
      executeVisaPayment({ currency: 'USD', amount: 5000, scenario: 'delay_large' });
    } else if (stepIdx === 3) {
      setMode('admin');
      setAdminView((prev) => (prev === 'security' ? 'liquidity' : 'security'));
    } else if (stepIdx === 4) {
      setShowIrReport(true);
    } else if (stepIdx === 5) {
      const sgVip = customers.find((c) => c.countryCode === 'SG' && c.kycStatus === 'verified');
      handleSelectActiveB2cCustomer(sgVip ? sgVip.id : 'GS-GLB-0001');
    }
  };

  /**
   * B2C 결제 시뮬레이터에서 '관제(NOC) 탭에서 실시간 패킷 보기' 클릭 시
   * 자동으로 어드민 → 관제(NOC) → '2) Visa 1초 결제 추적' 모드로 전환합니다.
   */
  const handleJumpToNocTrace = useCallback(() => {
    setMode('admin');
    setAdminView('noc');
    setNocScenario('visa_trace');
    setNocTraceTriggerKey((prev) => prev + 1);
  }, []);

  /**
   * Gemini 공식 백서·사용설명서 생성기에 전달할 실시간 플랫폼·NOC·보안 스냅샷
   * (4-Zone NOC 규모, 침입 차단 누적 건수, 9대 심층 방어 및 Four-Eyes 승인 상태 포함)
   */
  const whitepaperLiveContext = useMemo<WhitepaperLiveContext>(() => {
    const totalTrustKrw = properties.reduce((acc, p) => acc + p.appraisalKrw, 0);
    const countryCount = new Set(syncedCustomers.map((c) => c.countryCode)).size;
    const verifiedCustomerCount = syncedCustomers.filter((c) => c.kycStatus === 'verified').length;
    const totalCustomerSretUsd = syncedCustomers.reduce((acc, c) => acc + c.sretHoldingUsd, 0);
    return {
      totalTrustKrw,
      propertyCount: properties.length,
      customerCount: syncedCustomers.length,
      countryCount,
      verifiedCustomerCount,
      totalCustomerSretUsd,
      otOcnAvgSec,
      cumulativeFeeUsd,
      pendingBuybackUsd,
      cumulativeBurnedSolarti,
      circuitBreakerActive,
      fdsStats,
      nocScaleLabel: nocTelemetry.scaleLabel,
      nocDdosBlockedCount: nocTelemetry.blockedThreats,
      nocHardeningActiveCount: 9,
      nocFourEyesVerified,
      nocLastChaosAuditAt: nocTelemetry.lastChaosAuditAt,
    };
  }, [
    circuitBreakerActive,
    cumulativeBurnedSolarti,
    cumulativeFeeUsd,
    fdsStats,
    nocFourEyesVerified,
    nocTelemetry,
    otOcnAvgSec,
    pendingBuybackUsd,
    properties,
    syncedCustomers,
  ]);

  const tp = UI_TEXT[lang].b2cPersona;

  return (
    <div
      className={`min-h-screen bg-white text-slate-900 ${
        tourActive ? 'pb-32' : mode === 'home' ? 'pb-0' : 'pb-12'
      }`}
    >
      <Header
        lang={lang}
        onToggleLang={() => setLang((prev) => (prev === 'ko' ? 'en' : 'ko'))}
        mode={mode}
        onModeChange={setMode}
        onJumpTo3dNoc={() => {
          setMode('admin');
          setAdminView('noc3d');
        }}
        tourActive={tourActive}
        tourStep={tourStep}
        tourTotalSteps={TOUR_STEPS.length}
        onStartTour={handleStartOrToggleTour}
        unreadNotifications={unreadNotificationCount}
        onOpenNotifications={() => setShowNotifications(true)}
        onOpenWhitepaper={() => setShowWhitepaperStudio(true)}
        onOpenIrReport={() => setShowIrReport(true)}
        onResetDemo={handleResetDemo}
      />

      {mode === 'home' ? (
        <main className="print:hidden">
          <HomeServicePage
            lang={lang}
            activeCustomerName={
              lang === 'ko' && activeCustomer.localName
                ? activeCustomer.localName
                : activeCustomer.name
            }
            activeCustomerCountry={activeCustomer.countryCode}
            totalSretKrw={totalSretKrw}
            stusdBalance={stusdBalance}
            otOcnAvgSec={otOcnAvgSec}
            cumulativeBurnedSolarti={cumulativeBurnedSolarti}
            pendingBatchCount={pendingBatchTxs.length}
            customerCount={syncedCustomers.length}
            circuitBreakerActive={circuitBreakerActive}
            blockedThreats={nocTelemetry.blockedThreats}
            onLaunchMode={(targetMode) => {
              setMode(targetMode);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onLaunchMobileTab={(tab) => {
              setMode('b2c');
              setMobileTab(tab);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onLaunchAdminView={(view) => {
              setMode('admin');
              setAdminView(view);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onStartTour={handleStartOrToggleTour}
            onOpenWhitepaper={() => setShowWhitepaperStudio(true)}
            onOpenIrReport={() => setShowIrReport(true)}
            onToggleLang={() => setLang((prev) => (prev === 'ko' ? 'en' : 'ko'))}
          />
        </main>
      ) : mode === 'b2c' ? (
        <main className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-7 lg:py-9 print:hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            {/* 좌측/중앙: 활성 글로벌 고객 페르소나 바 + 스마트폰 프레임 */}
            <div className="lg:col-span-5 xl:col-span-4 lg:sticky lg:top-22 space-y-3">
              {/* 활성 B2C 글로벌 고객 연동 표시 바 */}
              <div className="max-w-[396px] mx-auto bg-[#F4F5F7] rounded-2xl px-4 py-2.5 flex items-center justify-between gap-2 text-[12px]">
                <div className="min-w-0">
                  <p className="text-[10.5px] text-slate-500 font-medium">{tp.activeAccount}</p>
                  <p className="font-bold text-slate-950 truncate">
                    {lang === 'ko' && activeCustomer.localName
                      ? `${activeCustomer.localName} (${activeCustomer.countryCode})`
                      : `${activeCustomer.name} (${activeCustomer.countryCode})`}{' '}
                    <span className="font-mono text-[11px] text-slate-400">{activeCustomer.id}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setMode('customers')}
                  className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-indigo-50 text-indigo-600 text-[11.5px] font-semibold flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ArrowRightLeft className="w-3 h-3" />
                  <span>{tp.switchCustomer}</span>
                </button>
              </div>

              <MobileAppFrame
                activeTab={mobileTab}
                onTabChange={(tab) => {
                  setMobileTab(tab);
                  if (tab !== 'market') setSelectedPropertyId(null);
                }}
                circuitBreakerActive={circuitBreakerActive}
              >
                {mobileTab === 'home' && (
                  <HomeCardTab
                    lang={lang}
                    activeCustomer={activeCustomer}
                    totalSretKrw={totalSretKrw}
                    stusdBalance={stusdBalance}
                    solartiBalance={activeCustomer.solartiStaked}
                    zeroTouchCount={zeroTouchCount}
                    receiptHistory={receiptHistory}
                    onNavigateTab={setMobileTab}
                    onTopUpStusd={handleTopUpStusd}
                    onJumpToCustomerDb={() => setMode('customers')}
                  />
                )}

                {mobileTab === 'market' && (
                  <RwaMarketTab
                    lang={lang}
                    properties={properties}
                    selectedPropertyId={selectedPropertyId}
                    onSelectProperty={setSelectedPropertyId}
                    onToggleZeroTouch={handleToggleZeroTouch}
                    onSubscribeSret={handleSubscribeSret}
                  />
                )}

                {mobileTab === 'pay' && (
                  <PaymentSimulatorTab
                    lang={lang}
                    activeCustomer={activeCustomer}
                    currency={currency}
                    amount={amount}
                    scenario={scenario}
                    stusdBalance={stusdBalance}
                    properties={properties}
                    isRunning={isPipelineRunning}
                    lastReceipt={lastReceipt}
                    circuitBreakerActive={circuitBreakerActive}
                    onCurrencyChange={setCurrency}
                    onAmountChange={setAmount}
                    onScenarioChange={setScenario}
                    onExecutePayment={() => executeVisaPayment()}
                    onGoToAdmin={() => {
                      setMode('admin');
                      setAdminView('security');
                    }}
                    onGoToCustomerDb={() => setMode('customers')}
                    onJumpToNocTrace={handleJumpToNocTrace}
                  />
                )}
              </MobileAppFrame>
            </div>

            {/* 우측: 실시간 5단계 특허 파이프라인 모니터 */}
            <div className="lg:col-span-7 xl:col-span-8">
              <PatentPipelineMonitor
                steps={pipelineSteps}
                elapsedMs={elapsedMs}
                isRunning={isPipelineRunning}
                receipt={lastReceipt}
                totalSretKrw={totalSretKrw}
                initialTotalSretKrw={initialTotalSretKrw}
                pendingBatchCount={pendingBatchTxs.length}
                onJumpToAdminBurn={() => {
                  setMode('admin');
                  setAdminView('liquidity');
                }}
                onJumpToAdminSecurity={() => {
                  setMode('admin');
                  setAdminView('security');
                }}
                onJumpToNocTrace={handleJumpToNocTrace}
              />
            </div>
          </div>
        </main>
      ) : mode === 'admin' ? (
        <div className="print:hidden">
          <AdminDashboard
            activeView={adminView}
            onViewChange={setAdminView}
            circuitBreakerActive={circuitBreakerActive}
            pendingBatchCount={pendingBatchTxs.length}
            queuedAuditCount={queuedAuditCount}
            pendingBuybackUsd={pendingBuybackUsd}
          >
            {adminView === 'security' ? (
              <SecurityReconciliationView
                otOcnAvgSec={otOcnAvgSec}
                reconciliationBaseUsd={reconciliationBaseUsd}
                circuitBreakerActive={circuitBreakerActive}
                multisigRequests={multisigRequests}
                pendingBatchTxs={pendingBatchTxs}
                batchRecords={batchRecords}
                asyncAudits={asyncAudits}
                onTriggerCircuitBreaker={() => {
                  setCircuitBreakerActive(true);
                  pushMonitorEvent(
                    'security',
                    'critical',
                    '1원($0.01) 오차 감지 — 서킷 브레이커 발동',
                    '오프체인 DB 잔액 불일치 탐지로 신규 토큰 발행·동적 유동화·대량 출금이 자동 정지되었습니다.',
                    '-$0.01',
                    'admin',
                    'security',
                  );
                }}
                onRecoverCircuitBreaker={() => {
                  setCircuitBreakerActive(false);
                  pushMonitorEvent(
                    'security',
                    'normal',
                    '서킷 브레이커 정상 복구 완료',
                    '3자 원장(온체인·DB·신탁은행) 오차 $0.00 재검증 후 전 구간 정상 가동을 재개했습니다.',
                    '오차 $0.00',
                    'admin',
                    'security',
                  );
                }}
                onApproveMultisig={handleApproveMultisig}
                onExecuteBatchSettlement={handleExecuteBatchSettlement}
                onClearAsyncAudit={handleClearAsyncAudit}
              />
            ) : adminView === 'liquidity' ? (
              <LiquidityBurnView
                ammPools={ammPools}
                cexRows={cexRows}
                cumulativeFeeUsd={cumulativeFeeUsd}
                pendingBuybackUsd={pendingBuybackUsd}
                cumulativeBurnedSolarti={cumulativeBurnedSolarti}
                burnLogs={burnLogs}
                circuitBreakerActive={circuitBreakerActive}
                onExecuteManualBurn={handleExecuteManualBurn}
              />
            ) : adminView === 'noc' ? (
              <NocDashboardView
                circuitBreakerActive={circuitBreakerActive}
                otOcnAvgSec={otOcnAvgSec}
                activeScenario={nocScenario}
                onScenarioChange={setNocScenario}
                traceTriggerKey={nocTraceTriggerKey}
                lastB2cReceipt={lastReceipt}
                fourEyesVerified={nocFourEyesVerified}
                onFourEyesChange={setNocFourEyesVerified}
                onTelemetrySync={setNocTelemetry}
              />
            ) : (
              <Noc3DDashboardView
                circuitBreakerActive={circuitBreakerActive}
                otOcnAvgSec={otOcnAvgSec}
                activeScenario={nocScenario}
                onScenarioChange={setNocScenario}
                traceTriggerKey={nocTraceTriggerKey}
                lastB2cReceipt={lastReceipt}
                onSwitchTo2dNoc={() => setAdminView('noc')}
                onTelemetrySync={setNocTelemetry}
              />
            )}
          </AdminDashboard>
        </div>
      ) : mode === 'monitor' ? (
        <div className="print:hidden">
          <MonitoringDashboard
            telemetry={telemetryPoints}
            events={monitorEvents}
            isStreaming={isMonitoringStreaming}
            onToggleStreaming={() => setIsMonitoringStreaming((prev) => !prev)}
            circuitBreakerActive={circuitBreakerActive}
            otOcnAvgSec={otOcnAvgSec}
            properties={properties}
            pendingBatchTxs={pendingBatchTxs}
            asyncAudits={asyncAudits}
            multisigRequests={multisigRequests}
            cumulativeBurnedSolarti={cumulativeBurnedSolarti}
            pendingBuybackUsd={pendingBuybackUsd}
            fdsStats={fdsStats}
            onJumpToB2cPay={() => {
              setMode('b2c');
              setMobileTab('pay');
            }}
            onJumpToAdminSecurity={() => {
              setMode('admin');
              setAdminView('security');
            }}
            onJumpToAdminLiquidity={() => {
              setMode('admin');
              setAdminView('liquidity');
            }}
            onRecordHealthCheckEvent={(summary) =>
              pushMonitorEvent(
                'security',
                circuitBreakerActive ? 'warning' : 'normal',
                '실시간 통합 헬스체크 실행',
                summary,
                '8/8 점검',
                'monitor',
              )
            }
          />
        </div>
      ) : (
        <div className="print:hidden">
          <CustomerDbAdmin
            lang={lang}
            customers={syncedCustomers}
            activeCustomerId={activeCustomerId}
            onSelectActiveB2cCustomer={handleSelectActiveB2cCustomer}
            onUpdateCustomer={handleUpdateCustomer}
            onAddCustomer={handleAddCustomer}
          />
        </div>
      )}

      {/* IR 핵심 지표 요약 리포트 모달 */}
      {showIrReport && (
        <IrReportModal
          lang={lang}
          properties={properties}
          customers={syncedCustomers}
          otOcnAvgSec={otOcnAvgSec}
          circuitBreakerActive={circuitBreakerActive}
          cumulativeFeeUsd={cumulativeFeeUsd}
          pendingBuybackUsd={pendingBuybackUsd}
          cumulativeBurnedSolarti={cumulativeBurnedSolarti}
          fdsStats={fdsStats}
          onClose={() => setShowIrReport(false)}
          onResetDemo={handleResetDemo}
          onOpenWhitepaper={() => setShowWhitepaperStudio(true)}
        />
      )}

      {/* Gemini 공식 백서·플랫폼 사용설명서 스튜디오 */}
      {showWhitepaperStudio && (
        <WhitepaperStudioModal
          lang={lang}
          liveContext={whitepaperLiveContext}
          onClose={() => setShowWhitepaperStudio(false)}
          onGenerated={(docType, docLang, charCount) =>
            pushMonitorEvent(
              'security',
              'normal',
              'Gemini 공식 백서·사용설명서 생성 완료',
              `${docType === 'whitepaper' ? '기술 백서' : docType === 'manual' ? '실무 사용설명서' : '통합 백서·매뉴얼'} (${docLang.toUpperCase()}) · ${charCount.toLocaleString('ko-KR')}자 생성`,
              `${docLang.toUpperCase()}`,
              'b2c',
            )
          }
        />
      )}

      {/* 실시간 통합 알림 센터 드로어 */}
      {showNotifications && (
        <NotificationDrawer
          lang={lang}
          notifications={notifications}
          onClose={() => setShowNotifications(false)}
          onMarkAllRead={() =>
            setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
          }
          onNavigateFromAlert={(targetMode, targetAdminView, alertId) => {
            if (alertId) {
              setNotifications((prev) =>
                prev.map((n) => (n.id === alertId ? { ...n, read: true } : n)),
              );
            }
            setMode(targetMode);
            if (targetAdminView) setAdminView(targetAdminView);
          }}
        />
      )}

      {/* 6단계 투자자 데모 투어 플로팅 가이드 바 */}
      {tourActive && (
        <DemoTourBar
          lang={lang}
          currentStep={tourStep}
          onPrev={handleTourPrev}
          onNext={handleTourNext}
          onClose={() => setTourActive(false)}
          onTriggerStepAction={handleTourStepAction}
        />
      )}
    </div>
  );
}
