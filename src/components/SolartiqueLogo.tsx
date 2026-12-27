import { useId } from 'react';

interface SolartiqueLogoProps {
  theme?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  className?: string;
}

/**
 * Global Solartique (SOLARTI) 기하학 오비탈 태양 심볼 로고
 * - Celestia의 정밀 궤도 기하학 + Wormhole의 차원 포털 링을 결합한 브랜드 시그니처 마크
 * - 황금 태양 코어(RWA 실물 가치)와 이리데슨트 인디고 궤도 링(Zero-IP 글로벌 1초 결제 레일)을 상징
 */
export function SolartiqueLogo({
  theme = 'light',
  size = 'md',
  showWordmark = true,
  className = '',
}: SolartiqueLogoProps) {
  const uid = useId();
  const ringGradId = `sol-ring-${uid}`;
  const coreGradId = `sol-core-${uid}`;
  const arcGradId = `sol-arc-${uid}`;

  const iconSize = size === 'lg' ? 'w-10 h-10' : size === 'sm' ? 'w-6 h-6' : 'w-7 h-7';
  const textSize =
    size === 'lg'
      ? 'text-[22px]'
      : size === 'sm'
        ? 'text-[15.5px]'
        : 'text-[17.5px]';
  const wordmarkColor = theme === 'dark' ? 'text-white' : 'text-slate-950';

  return (
    <span className={`inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0 ${className}`}>
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className={`${iconSize} shrink-0`}
      >
        <defs>
          <linearGradient id={ringGradId} x1="4" y1="6" x2="36" y2="34" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={theme === 'dark' ? '#A5B4FC' : '#6366F1'} />
            <stop offset="52%" stopColor="#8B5CF6" />
            <stop offset="100%" stopColor="#38BDF8" />
          </linearGradient>
          <linearGradient id={arcGradId} x1="6" y1="32" x2="34" y2="8" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F59E0B" />
            <stop offset="55%" stopColor="#FDE68A" />
            <stop offset="100%" stopColor="#818CF8" />
          </linearGradient>
          <radialGradient id={coreGradId} cx="38%" cy="34%" r="65%">
            <stop offset="0%" stopColor="#FEF3C7" />
            <stop offset="48%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#6366F1" />
          </radialGradient>
        </defs>

        {/* 외곽 정밀 차원 포털 링 */}
        <circle
          cx="20"
          cy="20"
          r="16.5"
          stroke={`url(#${ringGradId})`}
          strokeWidth="1.6"
          strokeOpacity={theme === 'dark' ? '0.92' : '0.88'}
        />

        {/* 기울어진 오비탈 위도 궤도 (Wormhole-style 교차 링) */}
        <ellipse
          cx="20"
          cy="20"
          rx="15.5"
          ry="6.6"
          transform="rotate(-28 20 20)"
          stroke={`url(#${arcGradId})`}
          strokeWidth="1.9"
          strokeLinecap="round"
        />

        {/* 수직 보조 경도 아크 (Celestia-style 모듈러 구조선) */}
        <ellipse
          cx="20"
          cy="20"
          rx="7.2"
          ry="15.2"
          transform="rotate(24 20 20)"
          stroke={`url(#${ringGradId})`}
          strokeWidth="1.25"
          strokeOpacity="0.65"
        />

        {/* 중심 황금 태양 코어 */}
        <circle cx="20" cy="20" r="5.2" fill={`url(#${coreGradId})`} />
        <circle cx="20" cy="20" r="2.1" fill="#FFFFFF" fillOpacity="0.92" />

        {/* 궤도 노드 위성 포인트 */}
        <circle cx="32.4" cy="13.5" r="2.1" fill="#FBBF24" />
        <circle cx="8.2" cy="26.4" r="1.65" fill={theme === 'dark' ? '#A5B4FC' : '#6366F1'} />
      </svg>

      {showWordmark && (
        <span
          className={`${textSize} font-bold tracking-[-0.03em] ${wordmarkColor}`}
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Global Solartique
        </span>
      )}
    </span>
  );
}
