import { useId, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import type { AppLang } from '../i18n/translations';

export type SoltiLoaderMode = 'idle' | 'pay' | 'security' | 'success' | 'whitepaper' | 'pdf';

export interface SoltiLoaderProps {
  mode?: SoltiLoaderMode;
  lang?: AppLang;
  label?: string;
  sublabel?: string;
  compact?: boolean;
  elapsedMs?: number;
  interactivePreview?: boolean;
  className?: string;
}

const LABELS_KO: Record<SoltiLoaderMode, string> = {
  idle: '솔티가 지갑과 RWA 수익률을 동기화하고 있어요...',
  pay: 'Visa 글로벌 1초 선승인을 처리하고 있어요! (0.78s)',
  security: 'KCAT Zero-IP 비가시화 보안 터널 검증 중 (0.219s)',
  success: '결제 완료! SRET 수익권 100% 유지됩니다',
  whitepaper: '솔티가 Gemini로 공식 백서와 사용설명서를 집필하고 있어요...',
  pdf: '솔티가 다중 페이지 A4 PDF 백서를 조판하고 있어요...',
};

const LABELS_EN: Record<SoltiLoaderMode, string> = {
  idle: 'Solti is syncing your wallet and RWA rental yields...',
  pay: 'Processing Visa Global 1-sec pre-authorization! (0.78s)',
  security: 'Verifying KCAT Zero-IP invisible security tunnel (0.219s)',
  success: 'Payment approved! SRET dividend rights 100% preserved',
  whitepaper: 'Solti is drafting the official whitepaper with Gemini...',
  pdf: 'Solti is typesetting your multi-page A4 PDF whitepaper...',
};

const PREVIEW_MODES: { id: SoltiLoaderMode; ko: string; en: string }[] = [
  { id: 'idle', ko: '기본 동기화', en: 'Sync' },
  { id: 'pay', ko: 'Visa 결제', en: 'Visa Pay' },
  { id: 'security', ko: 'KCAT 보안', en: 'KCAT Scan' },
  { id: 'success', ko: '결제 완료', en: 'Complete' },
];

export function SoltiCharacter({ mode, size = 'lg' }: { mode: SoltiLoaderMode; size?: 'sm' | 'lg' }) {
  const haloGradId = useId();
  const isPay = mode === 'pay' || mode === 'pdf';
  const isSecurity = mode === 'security';
  const isSuccess = mode === 'success';
  const isLg = size === 'lg';

  const stageClass = isLg ? 'w-36 h-32' : 'w-16 h-16';
  const orbClass = isLg ? 'w-[86px] h-[82px]' : 'w-11 h-[42px]';
  const visorClass = isLg ? 'w-[54px] h-[30px]' : 'w-[30px] h-[17px]';
  const bodyMotion = isPay
    ? 'animate-solti-jump'
    : isSuccess
      ? 'animate-solti-pop'
      : 'animate-solti-float';

  return (
    <div className={`relative flex items-center justify-center shrink-0 select-none ${stageClass}`}>
      {/* KCAT 보안 상태: 방패 파동 (Expanding Shield Pulse Waves) + 레이더 스캔 빔 */}
      {isSecurity && (
        <>
          <span
            aria-hidden="true"
            className={`absolute rounded-full border-2 border-sky-400/70 bg-indigo-400/5 animate-solti-shield-wave ${
              isLg ? 'w-[88px] h-[88px]' : 'w-11 h-11'
            }`}
          />
          <span
            aria-hidden="true"
            className={`absolute rounded-full border border-indigo-400/60 animate-solti-shield-wave-delay ${
              isLg ? 'w-[88px] h-[88px]' : 'w-11 h-11'
            }`}
          />
          {/* 회전 레이더 스캔 빔 */}
          <div
            aria-hidden="true"
            className={`absolute rounded-full overflow-hidden pointer-events-none animate-solti-radar ${
              isLg ? 'w-[122px] h-[122px]' : 'w-14 h-14'
            }`}
          >
            <div
              className="w-full h-full"
              style={{
                background:
                  'conic-gradient(from 0deg, rgba(56,189,248,0.34) 0deg, rgba(99,102,241,0.16) 55deg, transparent 90deg, transparent 360deg)',
              }}
            />
          </div>
          {isLg && (
            <div
              aria-hidden="true"
              className="absolute bottom-2 right-2.5 w-7 h-7 rounded-full bg-white shadow-md flex items-center justify-center text-indigo-600 ring-1 ring-sky-200 z-20"
            >
              <ShieldCheck className="w-4 h-4" />
            </div>
          )}
        </>
      )}

      {/* Visa 결제 상태: 토큰 궤도 (Orbiting Token Satellites) */}
      {isPay && (
        <>
          <div
            aria-hidden="true"
            className={`absolute rounded-full border border-dashed border-indigo-300/80 animate-solti-orbit pointer-events-none ${
              isLg ? 'w-[122px] h-[64px] -rotate-12' : 'w-[58px] h-[34px] -rotate-12'
            }`}
          >
            <span
              className={`absolute -top-1.5 left-1/2 -translate-x-1/2 rounded-full bg-gradient-to-br from-amber-300 to-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.8)] ${
                isLg ? 'w-3.5 h-3.5' : 'w-2 h-2'
              }`}
            />
            <span
              className={`absolute -bottom-1.5 left-1/2 -translate-x-1/2 rounded-full bg-gradient-to-br from-sky-400 to-indigo-600 shadow-[0_0_10px_rgba(99,102,241,0.8)] ${
                isLg ? 'w-3 h-3' : 'w-1.5 h-1.5'
              }`}
            />
          </div>
          {isLg && (
            <div
              aria-hidden="true"
              className="absolute w-[112px] h-[52px] rotate-[18deg] rounded-full border border-violet-300/50 animate-solti-orbit-reverse pointer-events-none"
            >
              <span className="absolute top-1/2 -right-1.5 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-gradient-to-br from-violet-400 to-indigo-600 shadow-[0_0_8px_rgba(139,92,246,0.85)]" />
            </div>
          )}
        </>
      )}

      {/* 완료 상태: 반짝이 파티클 (Sparkle Particles) */}
      {isSuccess && (
        <svg
          aria-hidden="true"
          viewBox="0 0 144 128"
          className="absolute inset-0 w-full h-full pointer-events-none z-20 overflow-visible"
        >
          <g className="animate-solti-sparkle" style={{ transformOrigin: '24px 28px' }}>
            <path
              d="M24 18 L26.3 25.7 L34 28 L26.3 30.3 L24 38 L21.7 30.3 L14 28 L21.7 25.7 Z"
              fill="#F59E0B"
            />
          </g>
          <g
            className="animate-solti-sparkle"
            style={{ transformOrigin: '122px 26px', animationDelay: '0.35s' }}
          >
            <path
              d="M122 17 L124.2 23.8 L131 26 L124.2 28.2 L122 35 L119.8 28.2 L113 26 L119.8 23.8 Z"
              fill="#6366F1"
            />
          </g>
          <g
            className="animate-solti-sparkle"
            style={{ transformOrigin: '118px 94px', animationDelay: '0.65s' }}
          >
            <path
              d="M118 87 L119.7 92.3 L125 94 L119.7 95.7 L118 101 L116.3 95.7 L111 94 L116.3 92.3 Z"
              fill="#10B981"
            />
          </g>
          <circle
            cx="26"
            cy="90"
            r="3.2"
            fill="#8B5CF6"
            className="animate-solti-sparkle"
            style={{ transformOrigin: '26px 90px', animationDelay: '0.5s' }}
          />
        </svg>
      )}

      {/* 바닥 접촉 그림자 (Clay Ground Shadow) */}
      <div
        aria-hidden="true"
        className={`absolute rounded-full bg-indigo-950/20 blur-[5px] ${
          isLg ? 'bottom-1.5 w-16 h-3' : 'bottom-0.5 w-9 h-1.5'
        } ${isPay ? 'animate-solti-shadow-jump' : 'animate-solti-shadow-float'}`}
      />

      {/* 솔티 캐릭터 본체 (황금 태양 헤일로 + 클레이 오브 바디 + 다크 바이저) */}
      <div className={`relative z-10 flex flex-col items-center ${bodyMotion}`}>
        {/* 황금 태양 헤일로 (Golden Solar Halo) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 64 20"
          className={`animate-solti-halo ${isLg ? 'w-14 h-4 -mb-1.5' : 'w-8 h-2.5 -mb-0.5'}`}
        >
          <defs>
            <linearGradient id={haloGradId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#FDE68A" />
              <stop offset="50%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#FCD34D" />
            </linearGradient>
          </defs>
          <ellipse
            cx="32"
            cy="10"
            rx="24"
            ry="5.5"
            fill="none"
            stroke={`url(#${haloGradId})`}
            strokeWidth="4.2"
          />
          <ellipse
            cx="32"
            cy="9"
            rx="21"
            ry="3.6"
            fill="none"
            stroke="#FFFBEB"
            strokeWidth="1.2"
            opacity="0.7"
          />
        </svg>

        {/* 친근한 둥근 클레이 오브 바디 (이리데슨트 인디고 Clay Texture) */}
        <div
          className={`relative flex items-center justify-center ${orbClass} ${
            isSuccess ? 'solti-clay-orb-success' : 'solti-clay-orb'
          }`}
          style={{ borderRadius: '50% 50% 47% 47% / 48% 48% 52% 52%' }}
        >
          {/* 클레이 상단 광택 하이라이트 */}
          <span
            aria-hidden="true"
            className={`absolute top-1.5 left-3 rounded-full bg-white/85 blur-[0.5px] -rotate-18 ${
              isLg ? 'w-6 h-3' : 'w-3 h-1.5'
            }`}
          />

          {/* 귀엽고 작은 클레이 양쪽 볼/귀 돌기 */}
          <span
            aria-hidden="true"
            className={`absolute top-1/2 -translate-y-1/2 rounded-full bg-gradient-to-b from-indigo-100 to-indigo-300 shadow-inner ${
              isLg ? '-left-1.5 w-3.5 h-6' : '-left-1 w-2 h-3.5'
            }`}
          />
          <span
            aria-hidden="true"
            className={`absolute top-1/2 -translate-y-1/2 rounded-full bg-gradient-to-b from-indigo-100 to-indigo-300 shadow-inner ${
              isLg ? '-right-1.5 w-3.5 h-6' : '-right-1 w-2 h-3.5'
            }`}
          />

          {/* 다크 바이저 표정 창 (Dark Visor) */}
          <div
            className={`relative rounded-full solti-clay-visor flex items-center justify-center overflow-hidden ${visorClass}`}
          >
            {/* 바이저 글래스 상단 반사광 */}
            <span
              aria-hidden="true"
              className="absolute top-0.5 left-2 right-2 h-[35%] rounded-full bg-gradient-to-b from-white/25 to-transparent pointer-events-none"
            />

            {/* KCAT 보안 스캔 빔 라인 (바이저 내부) */}
            {isSecurity && (
              <span
                aria-hidden="true"
                className="absolute inset-y-0.5 w-2 bg-gradient-to-r from-transparent via-sky-300/80 to-transparent animate-solti-scan-beam pointer-events-none"
              />
            )}

            {/* 상태별 눈 표정 */}
            {isSuccess ? (
              /* ^ ^ 웃는 눈 + 발그레한 볼 */
              <svg
                viewBox="0 0 54 28"
                className="w-full h-full relative z-10"
                aria-hidden="true"
              >
                <path
                  d="M12 16 Q17 9 22 16"
                  fill="none"
                  stroke="#6EE7B7"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <path
                  d="M32 16 Q37 9 42 16"
                  fill="none"
                  stroke="#6EE7B7"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <circle cx="11.5" cy="19.5" r="2.2" fill="#F472B6" opacity="0.65" />
                <circle cx="42.5" cy="19.5" r="2.2" fill="#F472B6" opacity="0.65" />
              </svg>
            ) : isSecurity ? (
              /* 스캔 집중 눈 (Sky-Cyan Glowing Eyes) */
              <div className={`flex items-center relative z-10 ${isLg ? 'gap-3' : 'gap-1.5'}`}>
                <span
                  className={`rounded-full bg-sky-300 shadow-[0_0_8px_rgba(56,189,248,0.95)] ${
                    isLg ? 'w-3 h-2.5' : 'w-1.5 h-1.5'
                  }`}
                />
                <span
                  className={`rounded-full bg-sky-300 shadow-[0_0_8px_rgba(56,189,248,0.95)] ${
                    isLg ? 'w-3 h-2.5' : 'w-1.5 h-1.5'
                  }`}
                />
              </div>
            ) : isPay ? (
              /* 반짝이는 집중 결제 눈 (Energetic Eyes) */
              <div className={`flex items-center relative z-10 ${isLg ? 'gap-3' : 'gap-1.5'}`}>
                <span
                  className={`rounded-full bg-gradient-to-b from-white to-indigo-200 shadow-[0_0_8px_rgba(165,180,252,0.9)] ${
                    isLg ? 'w-2.5 h-3.5' : 'w-1.5 h-2'
                  }`}
                />
                <span
                  className={`rounded-full bg-gradient-to-b from-white to-indigo-200 shadow-[0_0_8px_rgba(165,180,252,0.9)] ${
                    isLg ? 'w-2.5 h-3.5' : 'w-1.5 h-2'
                  }`}
                />
              </div>
            ) : (
              /* 기본 상태: 친근하게 깜빡이는 눈 (Natural Blinking Eyes) */
              <div
                className={`flex items-center relative z-10 animate-solti-blink ${
                  isLg ? 'gap-3' : 'gap-1.5'
                }`}
              >
                <span
                  className={`rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.85)] ${
                    isLg ? 'w-2.5 h-3.5' : 'w-1.5 h-2'
                  }`}
                />
                <span
                  className={`rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.85)] ${
                    isLg ? 'w-2.5 h-3.5' : 'w-1.5 h-2'
                  }`}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// SOLTI (솔티) 마스코트 로딩 컴포넌트 (클레이 오브 + 황금 태양 헤일로 + 다크 바이저 표정)
export function SoltiLoader({
  mode = 'idle',
  lang = 'ko',
  label,
  sublabel,
  compact = false,
  elapsedMs,
  interactivePreview = false,
  className = '',
}: SoltiLoaderProps) {
  const [previewOverride, setPreviewOverride] = useState<SoltiLoaderMode | null>(null);
  const activeMode = interactivePreview && previewOverride ? previewOverride : mode;

  const displayLabel =
    previewOverride !== null
      ? lang === 'en'
        ? LABELS_EN[activeMode]
        : LABELS_KO[activeMode]
      : (label ?? (lang === 'en' ? LABELS_EN[activeMode] : LABELS_KO[activeMode]));

  const showPayProgress = activeMode === 'pay';
  const progressPct =
    elapsedMs && elapsedMs > 0 ? Math.min(100, Math.round((elapsedMs / 780) * 100)) : null;

  if (compact) {
    return (
      <div
        className={`flex items-center gap-3 px-4 py-3 rounded-2xl bg-white/95 shadow-sm ${className}`}
      >
        <SoltiCharacter mode={activeMode} size="sm" />
        <div className="min-w-0 flex-1 space-y-1.5">
          <div>
            <p className="text-[12.5px] font-bold text-slate-900 leading-snug">{displayLabel}</p>
            {sublabel && (
              <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">{sublabel}</p>
            )}
          </div>

          {showPayProgress && (
            <div className="space-y-1">
              <div className="h-1.5 w-full rounded-full bg-indigo-100 overflow-hidden">
                <div
                  className={`h-full rounded-full iridescent-gradient ${
                    progressPct === null ? 'animate-solti-progress' : 'transition-all duration-200'
                  }`}
                  style={progressPct !== null ? { width: `${progressPct}%` } : undefined}
                />
              </div>
              <div className="flex justify-between text-[10px] font-mono tabular-nums text-indigo-600 font-semibold">
                <span>Visa Pre-Auth</span>
                <span>{elapsedMs ? `${(elapsedMs / 1000).toFixed(2)}s / 0.78s` : '0.78s SLA'}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`flex flex-col items-center text-center gap-3 p-6 rounded-3xl bg-white/95 shadow-sm ${className}`}
    >
      <SoltiCharacter mode={activeMode} size="lg" />

      <div className="space-y-1 max-w-[440px]">
        <p className="text-[14.5px] font-bold text-slate-900">{displayLabel}</p>
        {sublabel && <p className="text-[12px] text-slate-500 leading-relaxed">{sublabel}</p>}
      </div>

      {/* Visa 1초 결제 전용 0.78s 프로그레스 바 */}
      {showPayProgress && (
        <div className="w-full max-w-[300px] space-y-1.5 pt-1">
          <div className="h-2 w-full rounded-full bg-indigo-100 overflow-hidden">
            <div
              className={`h-full rounded-full iridescent-gradient ${
                progressPct === null ? 'animate-solti-progress' : 'transition-all duration-200'
              }`}
              style={progressPct !== null ? { width: `${progressPct}%` } : undefined}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-indigo-600 font-semibold">
            <span>{lang === 'en' ? 'Visa 1-Sec Fast Track' : 'Visa 1초 선승인 진행'}</span>
            <span>{elapsedMs ? `${(elapsedMs / 1000).toFixed(2)}s / 0.78s` : '0.78s'}</span>
          </div>
        </div>
      )}

      {/* KCAT 보안 스캔 보조 지표 */}
      {activeMode === 'security' && (
        <div className="inline-flex items-center gap-2 text-[11.5px] font-mono tabular-nums font-semibold text-indigo-600 bg-indigo-50/90 px-3 py-1 rounded-xl">
          <span>OT-OCN Zero-IP 0.219s</span>
          <span className="text-indigo-300">·</span>
          <span>{lang === 'en' ? '0 External IP' : '외부 IP 노출 0건'}</span>
        </div>
      )}

      {/* 인터랙티브 4종 상태 모션 미리보기 스위치 (대기 화면에서 즉시 체험 가능) */}
      {interactivePreview && (
        <div className="pt-2 flex flex-wrap items-center justify-center gap-1.5">
          {PREVIEW_MODES.map((item) => {
            const selected = activeMode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setPreviewOverride(item.id)}
                className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold transition-colors cursor-pointer ${
                  selected
                    ? 'bg-slate-900 text-white'
                    : 'bg-[#F4F5F7] text-slate-600 hover:bg-indigo-50 hover:text-indigo-700'
                }`}
              >
                {lang === 'en' ? item.en : item.ko}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
