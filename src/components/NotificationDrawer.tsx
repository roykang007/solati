import {
  AlertOctagon,
  AlertTriangle,
  ArrowUpRight,
  CheckCheck,
  ShieldCheck,
  X,
} from 'lucide-react';
import { UI_TEXT, type AppLang } from '../i18n/translations';
import type { AdminView, AppMode, PlatformNotification } from '../types/solartique';

interface NotificationDrawerProps {
  lang: AppLang;
  notifications: PlatformNotification[];
  onClose: () => void;
  onMarkAllRead: () => void;
  onNavigateFromAlert: (mode: AppMode, adminView?: AdminView, alertId?: string) => void;
}

export function NotificationDrawer({
  lang,
  notifications,
  onClose,
  onMarkAllRead,
  onNavigateFromAlert,
}: NotificationDrawerProps) {
  const t = UI_TEXT[lang].notifications;
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/35 backdrop-blur-[2px] flex justify-end print:hidden"
      onClick={onClose}
    >
      <aside
        aria-label={t.title}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[420px] bg-white h-full flex flex-col shadow-2xl"
      >
        {/* 헤더 */}
        <div className="p-5 border-b border-slate-100 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-[18px] font-bold text-slate-950">{t.title}</h2>
            <p className="text-[12px] text-slate-500 mt-0.5">{t.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="w-9 h-9 rounded-xl bg-[#F4F5F7] hover:bg-slate-200/80 flex items-center justify-center text-slate-600 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 서브 툴바 */}
        <div className="px-5 py-3 bg-[#F4F5F7]/70 flex items-center justify-between text-[12px]">
          <span className="font-semibold text-slate-700 tabular-nums">
            {lang === 'ko'
              ? `미확인 ${unreadCount}건 · 전체 ${notifications.length}건`
              : `${unreadCount} Unread · ${notifications.length} Total`}
          </span>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={onMarkAllRead}
              className="inline-flex items-center gap-1 text-indigo-600 hover:text-indigo-800 font-semibold cursor-pointer"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              <span>{t.markAllRead}</span>
            </button>
          )}
        </div>

        {/* 알림 목록 */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {notifications.length === 0 ? (
            <div className="p-10 text-center text-[13px] text-slate-500">{t.empty}</div>
          ) : (
            notifications.map((item) => (
              <div
                key={item.id}
                className={`p-4 space-y-2 transition-colors ${
                  item.read ? 'bg-white' : 'bg-indigo-50/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11.5px]">
                  <span
                    className={`inline-flex items-center gap-1 font-semibold ${
                      item.severity === 'critical'
                        ? 'text-red-600'
                        : item.severity === 'warning'
                          ? 'text-amber-700'
                          : 'text-emerald-700'
                    }`}
                  >
                    {item.severity === 'critical' ? (
                      <AlertOctagon className="w-3.5 h-3.5" />
                    ) : item.severity === 'warning' ? (
                      <AlertTriangle className="w-3.5 h-3.5" />
                    ) : (
                      <ShieldCheck className="w-3.5 h-3.5" />
                    )}
                    {item.severity === 'critical'
                      ? lang === 'ko'
                        ? '긴급 경보'
                        : 'Critical'
                      : item.severity === 'warning'
                        ? lang === 'ko'
                          ? '주의 알림'
                          : 'Warning'
                        : lang === 'ko'
                          ? '정상 처리'
                          : 'Normal'}
                  </span>
                  <span className="font-mono tabular-nums text-slate-400">{item.timestamp}</span>
                </div>

                <p className="text-[13.5px] font-bold text-slate-950">{item.title}</p>
                <p className="text-[12px] text-slate-600 leading-relaxed">{item.detail}</p>

                <button
                  type="button"
                  onClick={() => {
                    onNavigateFromAlert(item.targetMode, item.targetAdminView, item.id);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1 text-[12px] font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                >
                  <span>{t.jumpAction}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}
