import type { ReactNode } from 'react';
import { Boxes, Flame, Radar, ShieldCheck } from 'lucide-react';
import type { AdminView } from '../../types/solartique';

interface AdminDashboardProps {
  activeView: AdminView;
  onViewChange: (view: AdminView) => void;
  circuitBreakerActive: boolean;
  pendingBatchCount: number;
  queuedAuditCount: number;
  pendingBuybackUsd: number;
  children: ReactNode;
}

export function AdminDashboard({
  activeView,
  onViewChange,
  circuitBreakerActive,
  pendingBatchCount,
  queuedAuditCount,
  pendingBuybackUsd,
  children,
}: AdminDashboardProps) {
  const navItems: {
    id: AdminView;
    title: string;
    subtitle: string;
    icon: typeof ShieldCheck;
  }[] = [
    {
      id: 'security',
      title: '보안·3자 대사·멀티시그',
      subtitle: 'KCAT · 서킷 브레이커 · 배치 정산',
      icon: ShieldCheck,
    },
    {
      id: 'liquidity',
      title: '유동성(AMM)·MM·토큰 소각',
      subtitle: '멀티스왑 · CEX MM · SOLARTI',
      icon: Flame,
    },
    {
      id: 'noc',
      title: '관제 (NOC)',
      subtitle: '4-Zone 토폴로지 · 패킷 추적',
      icon: Radar,
    },
    {
      id: 'noc3d',
      title: '관제3D뷰',
      subtitle: 'Three.js 3D 디바이스 · 광흐름',
      icon: Boxes,
    },
  ];

  const isWideNoc = activeView === 'noc' || activeView === 'noc3d';

  return (
    <div
      className={`${
        isWideNoc ? 'max-w-[1440px]' : 'max-w-[1380px]'
      } mx-auto px-4 sm:px-6 lg:px-8 py-8`}
    >
      <div className="flex flex-col lg:flex-row gap-7 items-start">
        {/* 좌측 사이드바 (모바일/태블릿에서는 상단 서브 탭으로 자연 전환) */}
        <aside
          className={`w-full ${
            isWideNoc ? 'lg:w-[232px]' : 'lg:w-[264px]'
          } shrink-0 lg:sticky lg:top-24 space-y-5`}
        >
          <nav aria-label="어드민 메뉴" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onViewChange(item.id)}
                  className={`w-full text-left px-4 py-3.5 rounded-2xl transition-all duration-150 flex items-start gap-3 cursor-pointer ${
                    isActive
                      ? 'iridescent-gradient text-white shadow-[0_10px_24px_-12px_rgba(99,102,241,0.55)]'
                      : 'bg-[#F4F5F7] text-slate-800 hover:bg-slate-200/70'
                  }`}
                >
                  <Icon
                    className={`w-[18px] h-[18px] shrink-0 mt-0.5 ${
                      isActive ? 'text-white' : 'text-indigo-600'
                    }`}
                  />
                  <div className="min-w-0">
                    <p className="text-[13.5px] font-bold leading-snug">{item.title}</p>
                    <p
                      className={`text-[11.5px] mt-0.5 ${
                        isActive ? 'text-white/80' : 'text-slate-500'
                      }`}
                    >
                      {item.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </nav>

          {/* 실시간 모바일 ↔ 어드민 동기화 현황 요약 */}
          <div className="bg-[#F4F5F7] rounded-[22px] p-4 space-y-3 text-[12px]">
            <p className="font-bold text-slate-900">실시간 모바일 연동 상태</p>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">서킷 브레이커</span>
                <span
                  className={`font-semibold ${
                    circuitBreakerActive ? 'text-red-600' : 'text-emerald-700'
                  }`}
                >
                  {circuitBreakerActive ? '경보 발동' : '정상'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">배치 정산 대기</span>
                <span className="font-mono tabular-nums font-bold text-slate-900">
                  {pendingBatchCount}건
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">사후 감사 대기</span>
                <span className="font-mono tabular-nums font-bold text-slate-900">
                  {queuedAuditCount}건
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">바이백 대기 풀</span>
                <span className="font-mono tabular-nums font-bold text-indigo-600">
                  ${pendingBuybackUsd.toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        </aside>

        {/* 메인 대시보드 콘텐츠 */}
        <main className="flex-1 min-w-0 w-full">{children}</main>
      </div>
    </div>
  );
}
