import { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Download,
  Fingerprint,
  Globe,
  Lock,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  UserCheck,
  X,
} from 'lucide-react';
import { UI_TEXT, type AppLang } from '../../i18n/translations';
import type {
  CustomerAccountType,
  CustomerKycStatus,
  CustomerTier,
  GlobalCustomer,
  GlobalRegion,
} from '../../types/solartique';

interface CustomerDbAdminProps {
  lang: AppLang;
  customers: GlobalCustomer[];
  activeCustomerId: string;
  onSelectActiveB2cCustomer: (id: string) => void;
  onUpdateCustomer: (id: string, patch: Partial<GlobalCustomer>, eventSummary?: string) => void;
  onAddCustomer: (customer: GlobalCustomer) => void;
}

type SortKey = 'lastActiveAt' | 'sretHoldingUsd' | 'stusdBalanceUsd' | 'aiFdsRiskScore';

const KYC_META: Record<
  CustomerKycStatus,
  { label: string; textClass: string }
> = {
  verified: { label: 'ERC-3643 인증 완료', textClass: 'text-emerald-700' },
  pending: { label: '심사 대기', textClass: 'text-amber-700' },
  reverify: { label: '재인증 필요', textClass: 'text-indigo-700' },
  frozen: { label: '동결·차단', textClass: 'text-red-600' },
};

const REGION_OPTIONS: { id: 'all' | GlobalRegion; label: string }[] = [
  { id: 'all', label: '전체 권역' },
  { id: 'APAC', label: '아시아·태평양' },
  { id: 'NA', label: '북미' },
  { id: 'EU', label: '유럽' },
  { id: 'MENA', label: '중동' },
];

const NEW_COUNTRY_PRESETS: {
  code: string;
  name: string;
  city: string;
  region: GlobalRegion;
  regionLabel: string;
  currency: GlobalCustomer['preferredCurrency'];
}[] = [
  { code: 'KR', name: '대한민국', city: '서울', region: 'APAC', regionLabel: '아시아·태평양', currency: 'KRW' },
  { code: 'US', name: '미국', city: 'New York', region: 'NA', regionLabel: '북미', currency: 'USD' },
  { code: 'JP', name: '일본', city: 'Tokyo', region: 'APAC', regionLabel: '아시아·태평양', currency: 'JPY' },
  { code: 'SG', name: '싱가포르', city: 'Marina Bay', region: 'APAC', regionLabel: '아시아·태평양', currency: 'SGD' },
  { code: 'GB', name: '영국', city: 'London', region: 'EU', regionLabel: '유럽', currency: 'GBP' },
  { code: 'AE', name: '아랍에미리트', city: 'Dubai', region: 'MENA', regionLabel: '중동', currency: 'AED' },
  { code: 'CH', name: '스위스', city: 'Zurich', region: 'EU', regionLabel: '유럽', currency: 'EUR' },
];

export function CustomerDbAdmin({
  lang,
  customers,
  activeCustomerId,
  onSelectActiveB2cCustomer,
  onUpdateCustomer,
  onAddCustomer,
}: CustomerDbAdminProps) {
  const tc = UI_TEXT[lang].customers;
  const [search, setSearch] = useState('');
  const [regionFilter, setRegionFilter] = useState<'all' | GlobalRegion>('all');
  const [kycFilter, setKycFilter] = useState<'all' | CustomerKycStatus>('all');
  const [tierFilter, setTierFilter] = useState<'all' | CustomerTier | '법인·기관'>('all');
  const [sortBy, setSortBy] = useState<SortKey>('lastActiveAt');
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState<string>('');
  const [showAddModal, setShowAddModal] = useState(false);

  // 신규 고객 등록 폼 상태
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newCountryCode, setNewCountryCode] = useState('US');
  const [newAccountType, setNewAccountType] = useState<CustomerAccountType>('개인');
  const [newTier, setNewTier] = useState<CustomerTier>('Gold VIP');
  const [newSretUsd, setNewSretUsd] = useState(12000);
  const [newStusd, setNewStusd] = useState(500);

  // 요약 KPI 계산
  const stats = useMemo(() => {
    const uniqueCountries = new Set(customers.map((c) => c.countryCode)).size;
    const verifiedCount = customers.filter((c) => c.kycStatus === 'verified').length;
    const passkeyCount = customers.filter((c) => c.passkeyEnabled).length;
    const totalSretUsd = customers.reduce((acc, c) => acc + c.sretHoldingUsd, 0);
    const zeroTouchCount = customers.filter((c) => c.zeroTouchEnabled).length;
    const attentionCount = customers.filter((c) => c.kycStatus !== 'verified').length;
    return {
      uniqueCountries,
      verifiedCount,
      passkeyCount,
      totalSretUsd,
      zeroTouchCount,
      attentionCount,
    };
  }, [customers]);

  // 검색, 필터, 정렬
  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = customers.filter((c) => {
      if (regionFilter !== 'all' && c.region !== regionFilter) return false;
      if (kycFilter !== 'all' && c.kycStatus !== kycFilter) return false;
      if (tierFilter === '법인·기관' && c.accountType !== '법인·기관') return false;
      if (
        tierFilter !== 'all' &&
        tierFilter !== '법인·기관' &&
        c.tier !== tierFilter
      ) {
        return false;
      }
      if (q) {
        const hay = `${c.id} ${c.name} ${c.localName ?? ''} ${c.email} ${c.countryName} ${c.city} ${c.visaCardLast4}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'sretHoldingUsd') return b.sretHoldingUsd - a.sretHoldingUsd;
      if (sortBy === 'stusdBalanceUsd') return b.stusdBalanceUsd - a.stusdBalanceUsd;
      if (sortBy === 'aiFdsRiskScore') return b.aiFdsRiskScore - a.aiFdsRiskScore;
      return b.lastActiveAt.localeCompare(a.lastActiveAt);
    });
  }, [customers, kycFilter, regionFilter, search, sortBy, tierFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredCustomers.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const pageCustomers = filteredCustomers.slice(startIdx, startIdx + pageSize);

  const selectedCustomer = customers.find((c) => c.id === selectedId) ?? null;

  const openCustomerDrawer = (customer: GlobalCustomer) => {
    setSelectedId(customer.id);
    setNoteDraft(customer.adminNote);
  };

  const handleResetFilters = () => {
    setSearch('');
    setRegionFilter('all');
    setKycFilter('all');
    setTierFilter('all');
    setCurrentPage(1);
  };

  const handleExportCsv = () => {
    const headers = [
      '고객ID',
      '고객명',
      '이메일',
      '국가',
      '도시',
      '권역',
      '유형',
      'VIP등급',
      'ERC3643_KYC',
      '패스키',
      'ZeroTouch',
      'SRET보유액(USD)',
      'STUSD잔액(USD)',
      'SOLARTI스테이킹',
      'AI_FDS점수',
      '최근접속',
    ];
    const rows = filteredCustomers.map((c) => [
      c.id,
      c.localName ? `${c.localName} (${c.name})` : c.name,
      c.email,
      c.countryName,
      c.city,
      c.regionLabel,
      c.accountType,
      c.tier,
      KYC_META[c.kycStatus].label,
      c.passkeyEnabled ? '완료' : '미등록',
      c.zeroTouchEnabled ? 'ON' : 'OFF',
      c.sretHoldingUsd,
      c.stusdBalanceUsd.toFixed(2),
      c.solartiStaked,
      c.aiFdsRiskScore,
      c.lastActiveAt,
    ]);
    const csvContent =
      '\uFEFF' +
      [headers, ...rows]
        .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
        .join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `global_solartique_customers_${filteredCustomers.length}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleCreateCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newEmail.trim()) return;
    const preset =
      NEW_COUNTRY_PRESETS.find((p) => p.code === newCountryCode) ?? NEW_COUNTRY_PRESETS[0];
    const nextNum = customers.length + 1;
    const created: GlobalCustomer = {
      id: `GS-GLB-${String(nextNum).padStart(4, '0')}`,
      name: newName.trim(),
      email: newEmail.trim(),
      countryCode: preset.code,
      countryName: preset.name,
      city: preset.city,
      region: preset.region,
      regionLabel: preset.regionLabel,
      preferredCurrency: preset.currency,
      accountType: newAccountType,
      tier: newTier,
      kycStatus: 'pending',
      passkeyEnabled: true,
      zeroTouchEnabled: false,
      visaCardLast4: String(1000 + Math.floor(Math.random() * 8999)),
      visaCardPaused: false,
      sretHoldingUsd: Math.max(0, newSretUsd),
      stusdBalanceUsd: Math.max(0, newStusd),
      solartiStaked: newTier === 'Diamond VIP' ? 15_000 : newTier === 'Gold VIP' ? 4_000 : 500,
      annualLimitUsedPct: 12.0,
      aiFdsRiskScore: 14,
      walletAddress: `0x${Array.from({ length: 40 }, () => Math.floor(Math.random() * 16).toString(16)).join('')}`,
      joinedDate: '2026-12-25',
      lastActiveAt: `2026-12-25 ${new Date().toTimeString().slice(0, 5)}`,
      adminNote: '어드민 콘솔에서 신규 글로벌 고객 등록됨',
    };
    onAddCustomer(created);
    setShowAddModal(false);
    setNewName('');
    setNewEmail('');
    setCurrentPage(1);
    openCustomerDrawer(created);
  };

  return (
    <main className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-7">
      {/* 상단 페이지 타이틀 & 액션 */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-[12.5px] font-medium text-slate-500">
            {tc.subtitle(stats.uniqueCountries)}
          </p>
          <h1 className="text-[24px] sm:text-[28px] font-bold tracking-[-0.025em] text-slate-950 mt-1">
            {tc.title}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-[#F4F5F7] hover:bg-slate-200/80 text-slate-800 text-[13px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>
              {tc.exportCsv} ({filteredCustomers.length})
            </span>
          </button>

          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="min-h-[42px] px-4 py-2 rounded-xl iridescent-gradient text-white text-[13px] font-semibold flex items-center gap-1.5 shadow-[0_8px_20px_-8px_rgba(99,102,241,0.55)] hover:opacity-95 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>{tc.addCustomer}</span>
          </button>
        </div>
      </div>

      {/* 상단 요약 KPI 4개 */}
      <section aria-label="글로벌 고객 요약 지표" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-[#F4F5F7] rounded-[22px] p-5 space-y-1.5">
          <p className="text-[12px] font-medium text-slate-500">전체 글로벌 고객</p>
          <p className="text-[28px] font-bold text-slate-950 font-mono tabular-nums">
            {customers.length.toLocaleString('ko-KR')}명
          </p>
          <p className="text-[12px] text-slate-600 flex items-center gap-1">
            <Globe className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
            <span>APAC · 북미 · 유럽 · 중동 ({stats.uniqueCountries}개국)</span>
          </p>
        </div>

        <div className="bg-[#F4F5F7] rounded-[22px] p-5 space-y-1.5">
          <p className="text-[12px] font-medium text-slate-500">ERC-3643 KYC 화이트리스트</p>
          <p className="text-[28px] font-bold text-slate-950 font-mono tabular-nums">
            {stats.verifiedCount}명
            <span className="text-[14px] font-semibold text-emerald-700 ml-2">
              {((stats.verifiedCount / Math.max(1, customers.length)) * 100).toFixed(0)}%
            </span>
          </p>
          <p className="text-[12px] text-slate-600">
            패스키 생체인증 등록 {stats.passkeyCount}명
          </p>
        </div>

        <div className="bg-[#F4F5F7] rounded-[22px] p-5 space-y-1.5">
          <p className="text-[12px] font-medium text-slate-500">고객 총 SRET 담보 예치액</p>
          <p className="text-[26px] font-bold iridescent-text font-mono tabular-nums">
            ${stats.totalSretUsd.toLocaleString('en-US')}
          </p>
          <p className="text-[12px] text-slate-600">
            Zero-Touch 담보 연결 {stats.zeroTouchCount}명
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setKycFilter((prev) => (prev === 'frozen' ? 'all' : 'frozen'));
            setCurrentPage(1);
          }}
          className="text-left bg-[#F4F5F7] hover:bg-slate-200/70 transition-colors rounded-[22px] p-5 space-y-1.5 cursor-pointer"
        >
          <p className="text-[12px] font-medium text-slate-500">심사 대기 · 재인증 · 동결</p>
          <p className="text-[28px] font-bold text-amber-700 font-mono tabular-nums">
            {stats.attentionCount}명
          </p>
          <p className="text-[12px] text-slate-600">
            동결 계정 빠른 필터링 {kycFilter === 'frozen' ? '(적용 중)' : '→'}
          </p>
        </button>
      </section>

      {/* 검색 & 다중 필터 툴바 */}
      <section className="bg-[#F4F5F7] rounded-[24px] p-5 space-y-4">
        <div className="flex flex-col lg:flex-row gap-3">
          {/* 검색창 */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="고객명, 고객 ID(GS-GLB-0001), 이메일, 국가, 도시, 카드 뒷자리 검색..."
              aria-label="글로벌 고객 검색"
              className="w-full h-11 pl-10 pr-4 rounded-xl bg-white text-[13.5px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            />
          </div>

          {/* 필터 드롭다운 3종 */}
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={kycFilter}
              onChange={(e) => {
                setKycFilter(e.target.value as 'all' | CustomerKycStatus);
                setCurrentPage(1);
              }}
              aria-label="KYC 상태 필터"
              className="h-11 px-3.5 rounded-xl bg-white text-[13px] font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 cursor-pointer"
            >
              <option value="all">KYC 전체 상태</option>
              <option value="verified">ERC-3643 인증 완료</option>
              <option value="pending">심사 대기</option>
              <option value="reverify">재인증 필요</option>
              <option value="frozen">동결·차단</option>
            </select>

            <select
              value={tierFilter}
              onChange={(e) => {
                setTierFilter(e.target.value as 'all' | CustomerTier | '법인·기관');
                setCurrentPage(1);
              }}
              aria-label="고객 등급 필터"
              className="h-11 px-3.5 rounded-xl bg-white text-[13px] font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 cursor-pointer"
            >
              <option value="all">전체 등급·유형</option>
              <option value="Diamond VIP">Diamond VIP</option>
              <option value="Gold VIP">Gold VIP</option>
              <option value="Standard">Standard</option>
              <option value="법인·기관">법인·기관 계정</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              aria-label="정렬 기준"
              className="h-11 px-3.5 rounded-xl bg-white text-[13px] font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 cursor-pointer"
            >
              <option value="lastActiveAt">최근 접속순</option>
              <option value="sretHoldingUsd">SRET 보유액 높은순</option>
              <option value="stusdBalanceUsd">STUSD 잔액 높은순</option>
              <option value="aiFdsRiskScore">AI-FDS 위험점수 높은순</option>
            </select>
          </div>
        </div>

        {/* 권역 세그먼트 필터 + 검색 결과 수 */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-white rounded-xl">
            {REGION_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setRegionFilter(opt.id);
                  setCurrentPage(1);
                }}
                className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  regionFilter === opt.id
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 text-[12.5px] text-slate-600">
            <span className="tabular-nums">
              조회 결과 <strong className="text-slate-950">{filteredCustomers.length}명</strong> / 전체{' '}
              {customers.length}명
            </span>
            {(search || regionFilter !== 'all' || kycFilter !== 'all' || tierFilter !== 'all') && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="text-indigo-600 hover:text-indigo-800 font-semibold cursor-pointer"
              >
                필터 초기화
              </button>
            )}
          </div>
        </div>

        {/* 고밀도 글로벌 고객 데이터 테이블 */}
        <div className="bg-white rounded-2xl overflow-x-auto">
          {pageCustomers.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <p className="text-[15px] font-bold text-slate-900">조건에 일치하는 글로벌 고객이 없습니다</p>
              <p className="text-[13px] text-slate-500">
                검색어나 권역·KYC 필터를 초기화하여 전체 100명 고객 목록을 확인해 보세요.
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="mt-2 px-4 py-2 rounded-xl bg-slate-900 text-white text-[12.5px] font-semibold cursor-pointer"
              >
                전체 목록 보기
              </button>
            </div>
          ) : (
            <table className="w-full text-[13px]">
              <thead>
                <tr className="text-left text-[11.5px] text-slate-400 border-b border-slate-100">
                  <th className="py-3.5 px-4 font-medium">고객 ID / 이름</th>
                  <th className="py-3.5 px-3 font-medium">국가 · 권역</th>
                  <th className="py-3.5 px-3 font-medium">등급 · 유형</th>
                  <th className="py-3.5 px-3 font-medium">ERC-3643 KYC</th>
                  <th className="py-3.5 px-3 font-medium text-right">SRET 담보 (USD)</th>
                  <th className="py-3.5 px-3 font-medium text-right">STUSD 잔액</th>
                  <th className="py-3.5 px-3 font-medium text-right">AI-FDS</th>
                  <th className="py-3.5 px-4 font-medium text-right">관리</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pageCustomers.map((customer) => {
                  const kyc = KYC_META[customer.kycStatus];
                  const isSelected = selectedId === customer.id;
                  return (
                    <tr
                      key={customer.id}
                      onClick={() => openCustomerDrawer(customer)}
                      className={`transition-colors cursor-pointer ${
                        isSelected ? 'bg-indigo-50/70' : 'hover:bg-slate-50/80'
                      }`}
                    >
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11.5px] text-slate-400">{customer.id}</span>
                          {customer.id === activeCustomerId && (
                            <span className="text-[11px] font-semibold text-indigo-600">
                              · {lang === 'ko' ? 'B2C 활성' : 'Active B2C'}
                            </span>
                          )}
                        </div>
                        <p className="font-bold text-slate-950 leading-snug">
                          {customer.localName ? `${customer.localName} (${customer.name})` : customer.name}
                        </p>
                        <p className="text-[11.5px] text-slate-500">{customer.email}</p>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <p className="font-semibold text-slate-900">
                          {customer.countryName}{' '}
                          <span className="font-mono text-[11px] text-slate-400">{customer.countryCode}</span>
                        </p>
                        <p className="text-[11.5px] text-slate-500">
                          {customer.city} · {customer.regionLabel}
                        </p>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <p
                          className={`font-semibold ${
                            customer.tier === 'Diamond VIP'
                              ? 'text-indigo-700'
                              : customer.tier === 'Gold VIP'
                                ? 'text-slate-900'
                                : 'text-slate-600'
                          }`}
                        >
                          {customer.tier}
                        </p>
                        <p className="text-[11.5px] text-slate-500">
                          {customer.accountType} · 카드 *{customer.visaCardLast4}
                        </p>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <p className={`font-semibold text-[12.5px] ${kyc.textClass}`}>{kyc.label}</p>
                        <p className="text-[11.5px] text-slate-500">
                          {customer.passkeyEnabled ? '패스키 완료' : '패스키 미등록'} ·{' '}
                          {customer.zeroTouchEnabled ? 'Zero-Touch ON' : '담보 OFF'}
                        </p>
                      </td>

                      <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                        <p className="font-bold text-slate-950">
                          ${customer.sretHoldingUsd.toLocaleString('en-US')}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          한도 {customer.annualLimitUsedPct.toFixed(0)}% 사용
                        </p>
                      </td>

                      <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                        ${customer.stusdBalanceUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>

                      <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                        <span
                          className={`font-bold ${
                            customer.aiFdsRiskScore >= 70
                              ? 'text-red-600'
                              : customer.aiFdsRiskScore >= 40
                                ? 'text-amber-700'
                                : 'text-emerald-700'
                          }`}
                        >
                          {customer.aiFdsRiskScore}
                        </span>
                        <span className="text-[11px] text-slate-400"> /100</span>
                      </td>

                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openCustomerDrawer(customer);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#F4F5F7] hover:bg-indigo-50 hover:text-indigo-700 text-[12px] font-semibold text-slate-700 transition-colors cursor-pointer"
                        >
                          상세·제어
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* 페이지네이션 바 */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 text-[12.5px] text-slate-600">
          <div className="flex items-center gap-2">
            <span>페이지당 표시</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              aria-label="페이지당 고객 수"
              className="px-2.5 py-1.5 rounded-lg bg-white text-slate-800 font-semibold focus:outline-none cursor-pointer"
            >
              <option value={10}>10명</option>
              <option value={20}>20명</option>
              <option value={50}>50명</option>
            </select>
            <span className="font-mono tabular-nums text-slate-500">
              {filteredCustomers.length === 0
                ? '0건'
                : `${startIdx + 1}–${Math.min(startIdx + pageSize, filteredCustomers.length)} / ${filteredCustomers.length}명`}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="h-9 px-3 rounded-xl bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 font-semibold text-slate-700 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>이전</span>
            </button>
            <span className="px-3 font-mono tabular-nums font-bold text-slate-900">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="h-9 px-3 rounded-xl bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 font-semibold text-slate-700 cursor-pointer"
            >
              <span>다음</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* 우측 슬라이드오버 고객 상세 & 실시간 권한 제어 드로어 */}
      {selectedCustomer && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/35 backdrop-blur-[2px] flex justify-end"
          onClick={() => setSelectedId(null)}
        >
          <aside
            aria-label="고객 상세 정보 및 권한 제어"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[460px] bg-white h-full overflow-y-auto p-6 space-y-6 shadow-2xl"
          >
            {/* 드로어 헤더 */}
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[12px] font-mono text-indigo-600 font-semibold">
                  {selectedCustomer.id} · {selectedCustomer.countryName} ({selectedCustomer.city})
                </p>
                <h2 className="text-[20px] font-bold text-slate-950 mt-0.5">
                  {selectedCustomer.localName
                    ? `${selectedCustomer.localName} (${selectedCustomer.name})`
                    : selectedCustomer.name}
                </h2>
                <p className="text-[12.5px] text-slate-500">{selectedCustomer.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                aria-label="상세 패널 닫기"
                className="w-10 h-10 rounded-xl bg-[#F4F5F7] hover:bg-slate-200/80 flex items-center justify-center text-slate-600 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* B2C 모바일 앱 실시간 계정 연동 버튼 */}
            <button
              type="button"
              onClick={() => {
                onSelectActiveB2cCustomer(selectedCustomer.id);
                setSelectedId(null);
              }}
              className={`w-full min-h-[44px] px-4 rounded-2xl text-[13px] font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                selectedCustomer.id === activeCustomerId
                  ? 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                  : 'iridescent-gradient text-white shadow-[0_8px_20px_-8px_rgba(99,102,241,0.55)] hover:opacity-95'
              }`}
            >
              <Smartphone className="w-4 h-4 shrink-0" />
              <span>
                {selectedCustomer.id === activeCustomerId
                  ? tc.currentlyActiveB2c
                  : tc.previewInB2c}
              </span>
            </button>

            {/* 자산 & 리스크 요약 */}
            <div className="bg-[#F4F5F7] rounded-[20px] p-4 grid grid-cols-2 gap-3.5">
              <div>
                <p className="text-[11px] text-slate-500">SRET 담보 평가액</p>
                <p className="text-[17px] font-bold text-slate-950 font-mono tabular-nums mt-0.5">
                  ${selectedCustomer.sretHoldingUsd.toLocaleString('en-US')}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">STUSD 결제 잔고</p>
                <p className="text-[17px] font-bold text-slate-950 font-mono tabular-nums mt-0.5">
                  ${selectedCustomer.stusdBalanceUsd.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">SOLARTI 스테이킹</p>
                <p className="text-[14px] font-bold text-indigo-600 font-mono tabular-nums mt-0.5">
                  {selectedCustomer.solartiStaked.toLocaleString('en-US')} SL ({selectedCustomer.tier})
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">AI-FDS 위험점수</p>
                <p
                  className={`text-[14px] font-bold font-mono tabular-nums mt-0.5 ${
                    selectedCustomer.aiFdsRiskScore >= 70
                      ? 'text-red-600'
                      : selectedCustomer.aiFdsRiskScore >= 40
                        ? 'text-amber-700'
                        : 'text-emerald-700'
                  }`}
                >
                  {selectedCustomer.aiFdsRiskScore} / 100점
                </p>
              </div>
            </div>

            {/* 계정 기술 메타데이터 */}
            <div className="bg-[#F4F5F7] rounded-[20px] p-4 space-y-2.5 text-[12.5px]">
              <div className="flex justify-between">
                <span className="text-slate-500">ERC-3643 지갑 주소</span>
                <span className="font-mono text-slate-800">
                  {selectedCustomer.walletAddress.slice(0, 10)}...{selectedCustomer.walletAddress.slice(-6)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Visa 카드 · 결제 통화</span>
                <span className="font-mono text-slate-800">
                  •••• {selectedCustomer.visaCardLast4} ({selectedCustomer.preferredCurrency})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">패스키 생체인증</span>
                <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
                  <Fingerprint className="w-3.5 h-3.5 text-indigo-600" />
                  {selectedCustomer.passkeyEnabled ? '3초 패스키 인증 완료' : '미등록'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">가입일 / 최근 접속</span>
                <span className="font-mono tabular-nums text-slate-700">
                  {selectedCustomer.joinedDate} / {selectedCustomer.lastActiveAt}
                </span>
              </div>

              <div className="pt-2 border-t border-slate-200/80 space-y-1.5">
                <div className="flex justify-between text-[12px]">
                  <span className="text-slate-500">ERC-3643 연간 투자 한도 사용률</span>
                  <span className="font-mono tabular-nums font-bold text-slate-900">
                    {selectedCustomer.annualLimitUsedPct.toFixed(1)}%
                  </span>
                </div>
                <div className="h-2 bg-white rounded-full overflow-hidden">
                  <div
                    className="h-full iridescent-gradient rounded-full"
                    style={{ width: `${Math.min(100, selectedCustomer.annualLimitUsedPct)}%` }}
                  />
                </div>
              </div>
            </div>

            {/* 실시간 어드민 권한 제어 */}
            <div className="space-y-3">
              <p className="text-[13px] font-bold text-slate-900">실시간 KYC · 카드 · 담보 제어</p>

              {/* ERC-3643 KYC 상태 즉시 변경 */}
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateCustomer(
                      selectedCustomer.id,
                      { kycStatus: 'verified', visaCardPaused: false },
                      `${selectedCustomer.name} (${selectedCustomer.id}) ERC-3643 화이트리스트 인증 승인`,
                    )
                  }
                  className={`min-h-[42px] px-2.5 rounded-xl text-[12px] font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                    selectedCustomer.kycStatus === 'verified'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-[#F4F5F7] text-slate-700 hover:bg-emerald-50 hover:text-emerald-700'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>KYC 승인</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onUpdateCustomer(
                      selectedCustomer.id,
                      { kycStatus: 'reverify' },
                      `${selectedCustomer.name} (${selectedCustomer.id}) KYC 재인증 요청 발송`,
                    )
                  }
                  className={`min-h-[42px] px-2.5 rounded-xl text-[12px] font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                    selectedCustomer.kycStatus === 'reverify'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-[#F4F5F7] text-slate-700 hover:bg-indigo-50 hover:text-indigo-700'
                  }`}
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>재인증 요청</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onUpdateCustomer(
                      selectedCustomer.id,
                      { kycStatus: 'frozen', visaCardPaused: true, zeroTouchEnabled: false },
                      `${selectedCustomer.name} (${selectedCustomer.id}) 계정 동결 및 Visa 카드 즉시 차단`,
                    )
                  }
                  className={`min-h-[42px] px-2.5 rounded-xl text-[12px] font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                    selectedCustomer.kycStatus === 'frozen'
                      ? 'bg-red-600 text-white'
                      : 'bg-[#F4F5F7] text-slate-700 hover:bg-red-50 hover:text-red-700'
                  }`}
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>계정 동결</span>
                </button>
              </div>

              {/* Zero-Touch 및 Visa 카드 정지 토글 */}
              <div className="bg-[#F4F5F7] rounded-[20px] divide-y divide-slate-200/70">
                <div className="p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[13px] font-bold text-slate-900">Zero-Touch 동적 RWA 담보 권한</p>
                    <p className="text-[11.5px] text-slate-500">결제 부족분 자동 부분 유동화 허용</p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={selectedCustomer.zeroTouchEnabled}
                    onClick={() =>
                      onUpdateCustomer(
                        selectedCustomer.id,
                        { zeroTouchEnabled: !selectedCustomer.zeroTouchEnabled },
                        `${selectedCustomer.name} Zero-Touch 동적 담보 권한 ${!selectedCustomer.zeroTouchEnabled ? '활성화' : '비활성화'}`,
                      )
                    }
                    className={`relative w-11 h-6 rounded-full transition-colors shrink-0 cursor-pointer ${
                      selectedCustomer.zeroTouchEnabled ? 'iridescent-gradient' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`block w-4 h-4 bg-white rounded-full transition-transform ${
                        selectedCustomer.zeroTouchEnabled ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                <div className="p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[13px] font-bold text-slate-900 flex items-center gap-1.5">
                      <CreditCard className="w-3.5 h-3.5 text-slate-500" />
                      Visa 디지털 카드 상태
                    </p>
                    <p className="text-[11.5px] text-slate-500">
                      {selectedCustomer.visaCardPaused ? '카드 결제 일시 정지됨' : '글로벌 결제 정상 활성화'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateCustomer(
                        selectedCustomer.id,
                        { visaCardPaused: !selectedCustomer.visaCardPaused },
                        `${selectedCustomer.name} Visa 카드(*${selectedCustomer.visaCardLast4}) ${!selectedCustomer.visaCardPaused ? '일시 정지' : '재개'}`,
                      )
                    }
                    className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold cursor-pointer ${
                      selectedCustomer.visaCardPaused
                        ? 'bg-slate-900 text-white'
                        : 'bg-white text-red-600 hover:bg-red-50'
                    }`}
                  >
                    {selectedCustomer.visaCardPaused ? '카드 재개' : '카드 정지'}
                  </button>
                </div>
              </div>
            </div>

            {/* 어드민 컴플라이언스 메모 */}
            <div className="space-y-2">
              <label htmlFor="customer-admin-note" className="text-[13px] font-bold text-slate-900 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-slate-500" />
                컴플라이언스 어드민 메모
              </label>
              <textarea
                id="customer-admin-note"
                rows={3}
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                placeholder="심사 이력, 고액 결제 특이사항 등을 기록하세요..."
                className="w-full rounded-xl bg-[#F4F5F7] p-3 text-[12.5px] text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              />
              <button
                type="button"
                onClick={() =>
                  onUpdateCustomer(
                    selectedCustomer.id,
                    { adminNote: noteDraft },
                    `${selectedCustomer.name} (${selectedCustomer.id}) 컴플라이언스 메모 업데이트`,
                  )
                }
                className="w-full min-h-[42px] rounded-xl bg-slate-950 hover:bg-slate-800 text-white text-[13px] font-semibold transition-colors cursor-pointer"
              >
                메모 저장
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* 신규 글로벌 고객 등록 모달 */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/35 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setShowAddModal(false)}
        >
          <form
            onSubmit={handleCreateCustomer}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[460px] bg-white rounded-[24px] p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-[18px] font-bold text-slate-950">신규 글로벌 고객 등록</h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                aria-label="등록 모달 닫기"
                className="w-9 h-9 rounded-xl bg-[#F4F5F7] flex items-center justify-center text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-[13px]">
              <div>
                <label className="block text-[12px] font-semibold text-slate-700 mb-1">고객명 (영문 또는 한글)</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="예: Evelyn Park"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#F4F5F7] text-slate-950 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-slate-700 mb-1">이메일</label>
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="evelyn.park@globalfund.com"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#F4F5F7] text-slate-950 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-semibold text-slate-700 mb-1">국가</label>
                  <select
                    value={newCountryCode}
                    onChange={(e) => setNewCountryCode(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl bg-[#F4F5F7] text-slate-950 focus:outline-none"
                  >
                    {NEW_COUNTRY_PRESETS.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.name} ({c.city})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[12px] font-semibold text-slate-700 mb-1">계정 유형</label>
                  <select
                    value={newAccountType}
                    onChange={(e) => setNewAccountType(e.target.value as CustomerAccountType)}
                    className="w-full h-11 px-3 rounded-xl bg-[#F4F5F7] text-slate-950 focus:outline-none"
                  >
                    <option value="개인">개인</option>
                    <option value="법인·기관">법인·기관</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[12px] font-semibold text-slate-700 mb-1">VIP 등급</label>
                  <select
                    value={newTier}
                    onChange={(e) => setNewTier(e.target.value as CustomerTier)}
                    className="w-full h-11 px-2.5 rounded-xl bg-[#F4F5F7] text-slate-950 focus:outline-none"
                  >
                    <option value="Diamond VIP">Diamond</option>
                    <option value="Gold VIP">Gold</option>
                    <option value="Standard">Standard</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[12px] font-semibold text-slate-700 mb-1">SRET (USD)</label>
                  <input
                    type="number"
                    min={0}
                    value={newSretUsd}
                    onChange={(e) => setNewSretUsd(Number(e.target.value) || 0)}
                    className="w-full h-11 px-3 rounded-xl bg-[#F4F5F7] font-mono tabular-nums text-slate-950 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[12px] font-semibold text-slate-700 mb-1">STUSD ($)</label>
                  <input
                    type="number"
                    min={0}
                    value={newStusd}
                    onChange={(e) => setNewStusd(Number(e.target.value) || 0)}
                    className="w-full h-11 px-3 rounded-xl bg-[#F4F5F7] font-mono tabular-nums text-slate-950 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="min-h-[42px] px-4 rounded-xl bg-[#F4F5F7] text-slate-700 text-[13px] font-semibold cursor-pointer"
              >
                취소
              </button>
              <button
                type="submit"
                className="min-h-[42px] px-5 rounded-xl iridescent-gradient text-white text-[13px] font-semibold cursor-pointer"
              >
                고객 DB에 등록
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
