/**
 * ============================================================================
 * Global Solartique — Gemini 공식 백서 · 플랫폼 사용설명서 스튜디오 모달
 * ============================================================================
 * [주요 역할]
 * - Express SSE 엔드포인트(`/api/whitepaper/generate`)와 연동하여 플랫폼의 최신
 *   실시간 지표(RWA 신탁 규모, 100명 고객 DB, SOLARTI 소각량, 4-Zone 12-Node NOC 관제
 *   및 9대 심층 방어 활성 상태)를 반영한 공식 백서/사용설명서를 스트리밍 생성합니다.
 * - 생성된 Markdown 문서는 안전한 React AST 변환(직접 HTML 주입 없음)으로 렌더링되며,
 *   원클릭 다중 페이지 A4 PDF 다운로드(`exportArticleToPdf`), 브라우저 인쇄, `.md` 저장을 지원합니다.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import {
  AlertCircle,
  BookOpen,
  Check,
  Copy,
  Download,
  FileDown,
  FileText,
  Layers,
  ListTree,
  Loader2,
  Printer,
  RefreshCw,
  Sparkles,
  Square,
  X,
} from 'lucide-react';
import { SOLARTI_COIN_IMG } from '../data/initialState';
import type { AppLang } from '../i18n/translations';
import { exportArticleToPdf } from '../utils/pdfExport';
import { SoltiLoader } from './SoltiLoader';

export type WhitepaperDocType = 'full' | 'whitepaper' | 'manual';

export interface WhitepaperLiveContext {
  totalTrustKrw: number;
  propertyCount: number;
  customerCount: number;
  countryCount: number;
  verifiedCustomerCount: number;
  totalCustomerSretUsd: number;
  otOcnAvgSec: number;
  cumulativeFeeUsd: number;
  pendingBuybackUsd: number;
  cumulativeBurnedSolarti: number;
  circuitBreakerActive: boolean;
  fdsStats: {
    normalCount: number;
    fallbackCount: number;
    blockedCount: number;
    avgScore: number;
  };
  /** 4-Zone 12-Node NOC & 9대 심층 방어 실시간 스냅샷 */
  nocScaleLabel: string;
  nocDdosBlockedCount: number;
  nocHardeningActiveCount: number;
  nocFourEyesVerified: boolean;
  nocLastChaosAuditAt: string;
}

interface WhitepaperStudioModalProps {
  lang: AppLang;
  liveContext: WhitepaperLiveContext;
  onClose: () => void;
  onGenerated?: (docType: WhitepaperDocType, docLang: AppLang, charCount: number) => void;
}

interface SavedWhitepaper {
  markdown: string;
  docType: WhitepaperDocType;
  docLang: AppLang;
  generatedAt: string;
}

export const WHITEPAPER_STORAGE_KEY = 'global_solartique_whitepaper_v1';

interface TocHeading {
  id: string;
  level: 1 | 2;
  text: string;
}

function loadSavedWhitepaper(): SavedWhitepaper | null {
  try {
    const raw = window.localStorage.getItem(WHITEPAPER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedWhitepaper>;
    if (typeof parsed.markdown === 'string' && parsed.markdown.trim().length > 0) {
      return {
        markdown: parsed.markdown,
        docType:
          parsed.docType === 'whitepaper' || parsed.docType === 'manual' ? parsed.docType : 'full',
        docLang: parsed.docLang === 'en' ? 'en' : 'ko',
        generatedAt: parsed.generatedAt ?? '',
      };
    }
    return null;
  } catch {
    return null;
  }
}

function extractTocHeadings(markdown: string): TocHeading[] {
  const headings: TocHeading[] = [];
  const lines = markdown.split('\n');
  let inCodeFence = false;
  let headingCounter = 0;

  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      inCodeFence = !inCodeFence;
      continue;
    }
    if (inCodeFence) continue;
    const match = /^(#{1,2})\s+(.+)$/.exec(line.trim());
    if (match) {
      const level = match[1].length as 1 | 2;
      const text = match[2].replace(/\*\*/g, '').replace(/`/g, '').trim();
      headings.push({
        id: `wp-sec-${headingCounter++}`,
        level,
        text,
      });
    }
  }
  return headings;
}

function renderInlineMarkdown(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong key={`b-${keyIdx++}`} className="font-semibold text-slate-950">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code
          key={`c-${keyIdx++}`}
          className="px-1.5 py-0.5 rounded-md bg-[#F4F5F7] text-indigo-700 font-mono text-[12px]"
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      nodes.push(
        <em key={`i-${keyIdx++}`} className="italic text-slate-700">
          {token.slice(1, -1)}
        </em>,
      );
    }
    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

function parseTableCells(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
}

function isTableSeparatorLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes('|')) return false;
  const cells = parseTableCells(trimmed);
  return cells.length > 0 && cells.every((c) => /^:?-{2,}:?$/.test(c));
}

function MarkdownDocumentView({
  markdown,
  articleRef,
}: {
  markdown: string;
  articleRef: RefObject<HTMLElement | null>;
}) {
  const blocks = useMemo(() => {
    const lines = markdown.split('\n');
    const elements: ReactNode[] = [];
    let i = 0;
    let headingCounter = 0;
    let blockKey = 0;

    while (i < lines.length) {
      const line = lines[i];
      const trimmed = line.trim();

      if (!trimmed) {
        i++;
        continue;
      }

      // Fenced code block
      if (trimmed.startsWith('```')) {
        const codeLines: string[] = [];
        i++;
        while (i < lines.length && !lines[i].trim().startsWith('```')) {
          codeLines.push(lines[i]);
          i++;
        }
        i++; // skip closing fence
        elements.push(
          <pre
            key={`code-${blockKey++}`}
            className="bg-[#F4F5F7] text-slate-800 rounded-2xl p-4 overflow-x-auto text-[12px] leading-relaxed font-mono my-4"
          >
            <code>{codeLines.join('\n')}</code>
          </pre>,
        );
        continue;
      }

      // Horizontal rule
      if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
        elements.push(<hr key={`hr-${blockKey++}`} className="border-slate-200/80 my-6" />);
        i++;
        continue;
      }

      // Headings
      const headingMatch = /^(#{1,4})\s+(.+)$/.exec(trimmed);
      if (headingMatch) {
        const level = headingMatch[1].length;
        const content = headingMatch[2];
        if (level === 1) {
          const secId = `wp-sec-${headingCounter++}`;
          elements.push(
            <h1
              key={`h1-${blockKey++}`}
              id={secId}
              className="text-[24px] sm:text-[28px] font-bold tracking-[-0.03em] text-slate-950 leading-tight mt-2 mb-4 pb-3 border-b border-slate-100 scroll-mt-6"
            >
              {renderInlineMarkdown(content)}
            </h1>,
          );
        } else if (level === 2) {
          const secId = `wp-sec-${headingCounter++}`;
          elements.push(
            <h2
              key={`h2-${blockKey++}`}
              id={secId}
              className="text-[18px] sm:text-[20px] font-bold tracking-[-0.02em] text-slate-950 mt-8 mb-3 scroll-mt-6"
            >
              {renderInlineMarkdown(content)}
            </h2>,
          );
        } else if (level === 3) {
          elements.push(
            <h3
              key={`h3-${blockKey++}`}
              className="text-[15px] sm:text-[16px] font-bold text-slate-900 mt-5 mb-2"
            >
              {renderInlineMarkdown(content)}
            </h3>,
          );
        } else {
          elements.push(
            <h4
              key={`h4-${blockKey++}`}
              className="text-[13.5px] font-bold text-indigo-700 mt-4 mb-1.5"
            >
              {renderInlineMarkdown(content)}
            </h4>,
          );
        }
        i++;
        continue;
      }

      // Markdown table
      if (trimmed.includes('|') && i + 1 < lines.length && isTableSeparatorLine(lines[i + 1])) {
        const headerCells = parseTableCells(trimmed);
        i += 2;
        const bodyRows: string[][] = [];
        while (i < lines.length && lines[i].trim().includes('|') && !lines[i].trim().startsWith('#')) {
          bodyRows.push(parseTableCells(lines[i]));
          i++;
        }
        elements.push(
          <div
            key={`tbl-${blockKey++}`}
            className="my-5 overflow-x-auto rounded-2xl bg-[#F4F5F7]/65 p-1"
          >
            <table className="w-full text-left border-collapse text-[12.5px]">
              <thead>
                <tr className="text-slate-600 border-b border-slate-200/80">
                  {headerCells.map((cell, cIdx) => (
                    <th key={cIdx} className="py-2.5 px-3 font-semibold whitespace-nowrap">
                      {renderInlineMarkdown(cell)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/60 bg-white">
                {bodyRows.map((row, rIdx) => (
                  <tr key={rIdx} className="hover:bg-slate-50/70">
                    {headerCells.map((_, cIdx) => (
                      <td
                        key={cIdx}
                        className="py-2.5 px-3 text-slate-700 align-top leading-relaxed tabular-nums"
                      >
                        {renderInlineMarkdown(row[cIdx] ?? '')}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>,
        );
        continue;
      }

      // Blockquote
      if (trimmed.startsWith('>')) {
        const quoteLines: string[] = [];
        while (i < lines.length && lines[i].trim().startsWith('>')) {
          quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
          i++;
        }
        elements.push(
          <blockquote
            key={`bq-${blockKey++}`}
            className="my-4 bg-[#F4F5F7] rounded-2xl px-4 py-3.5 text-[13px] leading-relaxed text-slate-700"
          >
            {quoteLines.map((qLine, qIdx) => (
              <p key={qIdx} className={qIdx > 0 ? 'mt-1.5' : ''}>
                {renderInlineMarkdown(qLine)}
              </p>
            ))}
          </blockquote>,
        );
        continue;
      }

      // Unordered list
      if (/^[-*•]\s+/.test(trimmed)) {
        const items: string[] = [];
        while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
          items.push(lines[i].trim().replace(/^[-*•]\s+/, ''));
          i++;
        }
        elements.push(
          <ul
            key={`ul-${blockKey++}`}
            className="my-3 space-y-1.5 pl-5 list-disc marker:text-indigo-500 text-[13.5px] leading-[1.7] text-slate-700"
          >
            {items.map((item, idx) => (
              <li key={idx}>{renderInlineMarkdown(item)}</li>
            ))}
          </ul>,
        );
        continue;
      }

      // Ordered list
      if (/^\d+\.\s+/.test(trimmed)) {
        const items: string[] = [];
        while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
          items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
          i++;
        }
        elements.push(
          <ol
            key={`ol-${blockKey++}`}
            className="my-3 space-y-1.5 pl-5 list-decimal marker:text-indigo-600 marker:font-semibold text-[13.5px] leading-[1.7] text-slate-700"
          >
            {items.map((item, idx) => (
              <li key={idx}>{renderInlineMarkdown(item)}</li>
            ))}
          </ol>,
        );
        continue;
      }

      // Paragraph (combine consecutive plain text lines)
      const paraLines: string[] = [];
      while (
        i < lines.length &&
        lines[i].trim() !== '' &&
        !/^(#{1,4}\s+|```|[-*•]\s+|\d+\.\s+|>|---|\*\*\*)/.test(lines[i].trim()) &&
        !(lines[i].trim().includes('|') && i + 1 < lines.length && isTableSeparatorLine(lines[i + 1]))
      ) {
        paraLines.push(lines[i].trim());
        i++;
      }
      if (paraLines.length > 0) {
        elements.push(
          <p
            key={`p-${blockKey++}`}
            className="my-3 text-[13.5px] sm:text-[14px] leading-[1.78] text-slate-700"
          >
            {renderInlineMarkdown(paraLines.join(' '))}
          </p>,
        );
      } else {
        i++;
      }
    }

    return elements;
  }, [markdown]);

  return (
    <article ref={articleRef} className="max-w-none">
      {blocks}
    </article>
  );
}

const DOC_OPTIONS: {
  id: WhitepaperDocType;
  labelKo: string;
  labelEn: string;
  descKo: string;
  descEn: string;
}[] = [
  {
    id: 'full',
    labelKo: '공식 백서 + 사용설명서 (통합)',
    labelEn: 'Official Whitepaper + User Manual',
    descKo: '특허 아키텍처, 토크노믹스, 4개 탭 실무 조작 및 IR 시연 스크립트',
    descEn: 'Patent architecture, tokenomics, 4-tab operator guide & IR playbook',
  },
  {
    id: 'whitepaper',
    labelKo: '기술·토크노믹스 공식 백서',
    labelEn: 'Technical & Tokenomics Whitepaper',
    descKo: '투자자·금융기관 제출용 1초 파이프라인, 보안 거버넌스, SOLARTI 소각',
    descEn: 'Institutional whitepaper covering <1s pipeline, security & SOLARTI burn',
  },
  {
    id: 'manual',
    labelKo: '전 기능 실무 사용설명서',
    labelEn: 'Platform User & Operator Manual',
    descKo: 'B2C 모바일, B2B 어드민, 관제 모니터링, 100명 고객 DB 단계별 SOP',
    descEn: 'Step-by-step guide across B2C, B2B Admin, Monitoring & Customer DB',
  },
];

const QUICK_FOCUS_PRESETS = {
  ko: [
    '4-Zone NOC · 9대 심층 방어 보안 아키텍처 상세 강조',
    '기관 투자자 IR 발표용 핵심 특허 해자 강조',
    'ERC-3643·ZK-Compliance 글로벌 규제 대응 상세화',
    '신규 운영자용 비상 대응 SOP 체크리스트 보강',
  ],
  en: [
    'Detail 4-Zone NOC & 9-Layer Defense-in-Depth architecture',
    'Highlight patent moat for institutional IR pitch',
    'Expand ERC-3643 & ZK-Compliance regulatory posture',
    'Include operator incident-response SOP checklists',
  ],
};

export function WhitepaperStudioModal({
  lang,
  liveContext,
  onClose,
  onGenerated,
}: WhitepaperStudioModalProps) {
  const initialSaved = useMemo(() => loadSavedWhitepaper(), []);

  const [docType, setDocType] = useState<WhitepaperDocType>(initialSaved?.docType ?? 'full');
  const [docLang, setDocLang] = useState<AppLang>(initialSaved?.docLang ?? lang);
  const [includeLiveMetrics, setIncludeLiveMetrics] = useState<boolean>(true);
  const [customFocus, setCustomFocus] = useState<string>('');
  const [markdown, setMarkdown] = useState<string>(initialSaved?.markdown ?? '');
  const [generatedAt, setGeneratedAt] = useState<string>(initialSaved?.generatedAt ?? '');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [isExportingPdf, setIsExportingPdf] = useState<boolean>(false);
  const [pdfProgress, setPdfProgress] = useState<string>('');
  const [pdfDone, setPdfDone] = useState<boolean>(false);
  const [printFallbackNotice, setPrintFallbackNotice] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);

  const abortRef = useRef<AbortController | null>(null);
  const docScrollRef = useRef<HTMLDivElement | null>(null);
  const articleRef = useRef<HTMLElement | null>(null);

  const tocHeadings = useMemo(() => extractTocHeadings(markdown), [markdown]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const handleStop = () => {
    abortRef.current?.abort();
    setIsGenerating(false);
  };

  const handleGenerate = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsGenerating(true);
    setErrorMessage(null);
    setMarkdown('');

    let accumulated = '';

    try {
      const response = await fetch('/api/whitepaper/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          docType,
          lang: docLang,
          includeLiveMetrics,
          customFocus,
          liveContext,
        }),
        signal: controller.signal,
      });

      const contentType = response.headers.get('content-type') || '';

      if (!response.ok || !contentType.includes('text/event-stream')) {
        let errText =
          lang === 'ko'
            ? 'Gemini 백서 생성 요청을 처리할 수 없습니다.'
            : 'Unable to process the Gemini whitepaper request.';
        try {
          const errJson = (await response.json()) as { error?: string };
          if (errJson.error) errText = errJson.error;
        } catch {
          // keep default message
        }
        setErrorMessage(errText);
        setIsGenerating(false);
        return;
      }

      const reader = response.body?.getReader();
      if (!reader) {
        setErrorMessage(
          lang === 'ko'
            ? '응답 스트림을 열 수 없습니다. 잠시 후 다시 시도해 주세요.'
            : 'Could not open the response stream. Please retry shortly.',
        );
        setIsGenerating(false);
        return;
      }

      const decoder = new TextDecoder('utf-8');
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() ?? '';

        for (const rawEvent of events) {
          const dataLine = rawEvent
            .split('\n')
            .find((line) => line.startsWith('data:'));
          if (!dataLine) continue;
          const payloadStr = dataLine.slice(5).trim();
          if (!payloadStr) continue;

          try {
            const parsed = JSON.parse(payloadStr) as {
              text?: string;
              done?: boolean;
              error?: string;
            };
            if (parsed.error) {
              setErrorMessage(parsed.error);
              setIsGenerating(false);
              return;
            }
            if (parsed.text) {
              accumulated += parsed.text;
              setMarkdown(accumulated);
            }
          } catch {
            // ignore malformed SSE fragment
          }
        }
      }

      if (accumulated.trim().length > 0) {
        const stamp = new Date().toLocaleString(docLang === 'ko' ? 'ko-KR' : 'en-US', {
          hour12: false,
        });
        setGeneratedAt(stamp);
        try {
          const toSave: SavedWhitepaper = {
            markdown: accumulated,
            docType,
            docLang,
            generatedAt: stamp,
          };
          window.localStorage.setItem(WHITEPAPER_STORAGE_KEY, JSON.stringify(toSave));
        } catch {
          // ignore storage quota errors
        }
        onGenerated?.(docType, docLang, accumulated.length);
      }
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        // user manually stopped streaming
      } else {
        setErrorMessage(
          lang === 'ko'
            ? '네트워크 또는 서버 연결 중 오류가 발생했습니다. AI Studio Settings > Secrets에서 Gemini API 설정을 확인해 주세요.'
            : 'A network or server error occurred. Please check your Gemini API setup in AI Studio Settings > Secrets.',
        );
      }
    } finally {
      setIsGenerating(false);
    }
  }, [customFocus, docLang, docType, includeLiveMetrics, lang, liveContext, onGenerated]);

  const handleCopyMarkdown = async () => {
    if (!markdown) return;
    try {
      await navigator.clipboard.writeText(markdown);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  const handleDownloadMarkdown = () => {
    if (!markdown) return;
    const fileLabel =
      docType === 'whitepaper'
        ? 'Whitepaper'
        : docType === 'manual'
          ? 'User_Manual'
          : 'Whitepaper_And_Manual';
    const fileName = `Global_Solartique_${fileLabel}_${docLang.toUpperCase()}.md`;
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  const handleDownloadPdf = async () => {
    if (!markdown || !articleRef.current || isExportingPdf || isGenerating) return;
    setIsExportingPdf(true);
    setPdfDone(false);
    setErrorMessage(null);
    setPdfProgress(lang === 'ko' ? 'PDF 준비 중...' : 'Preparing PDF...');

    const fileLabel =
      docType === 'whitepaper'
        ? 'Whitepaper'
        : docType === 'manual'
          ? 'User_Manual'
          : 'Whitepaper_And_Manual';
    const fileName = `Global_Solartique_${fileLabel}_${docLang.toUpperCase()}.pdf`;
    const headerTitle =
      docType === 'whitepaper'
        ? 'GLOBAL SOLARTIQUE · TECHNICAL WHITEPAPER'
        : docType === 'manual'
          ? 'GLOBAL SOLARTIQUE · PLATFORM USER MANUAL'
          : 'GLOBAL SOLARTIQUE · OFFICIAL WHITEPAPER & USER MANUAL';
    const subtitle =
      docLang === 'ko'
        ? 'Zero-IP 객체 통신(OT-OCN) · 동적 RWA(SRET) 담보 유동화 글로벌 Visa 결제 플랫폼'
        : 'Zero-IP Object Network (OT-OCN) · Dynamic RWA Partial Liquidation Global Visa Platform';

    try {
      await exportArticleToPdf({
        sourceElement: articleRef.current,
        fileName,
        headerTitle,
        subtitle,
        generatedAt: generatedAt || new Date().toLocaleDateString(docLang === 'ko' ? 'ko-KR' : 'en-US'),
        onProgress: (cur, total) => {
          setPdfProgress(
            lang === 'ko' ? `PDF 생성 (${cur}/${total}p)` : `Rendering (${cur}/${total}p)`,
          );
        },
      });
      setPdfDone(true);
      window.setTimeout(() => setPdfDone(false), 2600);
    } catch {
      setErrorMessage(
        lang === 'ko'
          ? 'PDF 파일 생성 중 일시적인 오류가 발생했습니다. 다시 시도하거나 Markdown(.md)으로 저장해 주세요.'
          : 'An error occurred while generating the PDF. Please try again or export as Markdown (.md).',
      );
    } finally {
      setIsExportingPdf(false);
      setPdfProgress('');
    }
  };

  const handlePrintDocument = () => {
    if (!markdown || isGenerating || isExportingPdf) return;
    setPrintFallbackNotice(null);

    let printTriggered = false;
    const onBeforePrint = () => {
      printTriggered = true;
    };
    window.addEventListener('beforeprint', onBeforePrint, { once: true });

    try {
      window.print();
    } catch {
      window.removeEventListener('beforeprint', onBeforePrint);
      setPrintFallbackNotice(
        lang === 'ko'
          ? '미리보기 환경에서는 브라우저 인쇄 창 대신 인쇄용 A4 PDF 파일을 자동 다운로드합니다.'
          : 'Downloading a print-ready A4 PDF automatically for this embedded preview.',
      );
      void handleDownloadPdf();
      return;
    }

    window.setTimeout(() => {
      window.removeEventListener('beforeprint', onBeforePrint);
      if (!printTriggered) {
        setPrintFallbackNotice(
          lang === 'ko'
            ? '미리보기 창에서 브라우저 인쇄가 제한되어 인쇄용 A4 PDF 파일을 자동 다운로드합니다.'
            : 'Browser print is restricted in preview — downloading a print-ready A4 PDF instead.',
        );
        void handleDownloadPdf();
      }
    }, 180);
  };

  const scrollToHeading = (id: string) => {
    const el = docScrollRef.current?.querySelector(`#${id}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const isKoUi = lang === 'ko';

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5 print:static print:bg-white print:p-0"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={isKoUi ? 'Gemini 공식 백서·사용설명서 스튜디오' : 'Gemini Whitepaper & Manual Studio'}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[1340px] h-[92vh] bg-white rounded-[28px] shadow-2xl flex flex-col overflow-hidden print:h-auto print:max-w-none print:rounded-none print:shadow-none print:overflow-visible"
      >
        {/* 상단 스튜디오 헤더 */}
        <div className="px-5 sm:px-7 py-4 border-b border-slate-100 flex items-center justify-between gap-3 shrink-0 print:hidden">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={SOLARTI_COIN_IMG}
              alt="SOLARTI"
              referrerPolicy="no-referrer"
              className="w-9 h-9 object-contain rounded-full shrink-0"
            />
            <div className="min-w-0">
              <p className="text-[11px] font-mono font-bold text-indigo-600 tracking-wide">
                GEMINI DOCUMENT STUDIO · OFFICIAL DOCUMENTATION
              </p>
              <h2 className="text-[17px] sm:text-[19px] font-bold tracking-[-0.025em] text-slate-950 truncate">
                {isKoUi
                  ? 'Global Solartique 공식 백서 · 플랫폼 사용설명서'
                  : 'Global Solartique Official Whitepaper & User Manual'}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {markdown && (
              <>
                <button
                  type="button"
                  onClick={handleCopyMarkdown}
                  className="hidden md:inline-flex h-9 px-3 rounded-xl bg-[#F4F5F7] hover:bg-slate-200/80 text-[12px] font-semibold text-slate-800 items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copied ? (isKoUi ? '복사됨' : 'Copied') : isKoUi ? '복사' : 'Copy'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadMarkdown}
                  className="h-9 px-2.5 sm:px-3 rounded-xl bg-[#F4F5F7] hover:bg-slate-200/80 text-[12px] font-semibold text-slate-800 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                  <span className="hidden sm:inline">{isKoUi ? '.md 저장' : 'Export .md'}</span>
                </button>
                <button
                  type="button"
                  disabled={isGenerating || isExportingPdf}
                  onClick={() => void handleDownloadPdf()}
                  className="h-9 px-3 rounded-xl iridescent-gradient hover:opacity-95 disabled:opacity-60 text-white text-[12px] font-semibold inline-flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isExportingPdf ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  ) : pdfDone ? (
                    <Check className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <FileDown className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>
                    {isExportingPdf
                      ? pdfProgress
                      : pdfDone
                        ? isKoUi
                          ? 'PDF 저장됨'
                          : 'PDF Saved'
                        : isKoUi
                          ? 'PDF 다운로드'
                          : 'Download PDF'}
                  </span>
                </button>
                <button
                  type="button"
                  disabled={isGenerating}
                  onClick={handlePrintDocument}
                  title={isKoUi ? '브라우저 인쇄 대화상자 열기' : 'Open browser print dialog'}
                  className="hidden sm:inline-flex h-9 px-3 rounded-xl bg-slate-950 hover:bg-slate-800 disabled:opacity-60 text-white text-[12px] font-semibold items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 shrink-0" />
                  <span>{isKoUi ? '인쇄' : 'Print'}</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label={isKoUi ? '닫기' : 'Close'}
              className="w-9 h-9 rounded-xl bg-[#F4F5F7] hover:bg-slate-200/80 flex items-center justify-center text-slate-600 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 메인 2컬럼 스튜디오 */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 print:block">
          {/* 좌측: 생성 옵션 + 실시간 목차(TOC) */}
          <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-100 p-5 sm:p-6 overflow-y-auto space-y-5 bg-white print:hidden">
            {/* 문서 유형 선택 */}
            <div className="space-y-2">
              <p className="text-[12px] font-bold text-slate-900 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-indigo-600" />
                <span>{isKoUi ? '문서 유형 선택' : 'Document Scope'}</span>
              </p>
              <div className="space-y-2">
                {DOC_OPTIONS.map((opt) => {
                  const selected = docType === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={isGenerating}
                      onClick={() => setDocType(opt.id)}
                      className={`w-full text-left rounded-2xl p-3.5 transition-all cursor-pointer disabled:opacity-60 ${
                        selected
                          ? 'bg-slate-950 text-white shadow-sm'
                          : 'bg-[#F4F5F7] text-slate-800 hover:bg-slate-200/70'
                      }`}
                    >
                      <p className="text-[13px] font-bold">
                        {isKoUi ? opt.labelKo : opt.labelEn}
                      </p>
                      <p
                        className={`text-[11.5px] mt-0.5 leading-snug ${
                          selected ? 'text-slate-300' : 'text-slate-500'
                        }`}
                      >
                        {isKoUi ? opt.descKo : opt.descEn}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 작성 언어 & 실시간 지표 반영 */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="bg-[#F4F5F7] rounded-2xl p-3 space-y-2">
                <p className="text-[11px] font-semibold text-slate-500">
                  {isKoUi ? '문서 언어' : 'Output Language'}
                </p>
                <div className="grid grid-cols-2 gap-1 bg-white p-1 rounded-xl">
                  <button
                    type="button"
                    disabled={isGenerating}
                    onClick={() => setDocLang('ko')}
                    className={`py-1 rounded-lg text-[11.5px] font-bold transition-colors cursor-pointer ${
                      docLang === 'ko'
                        ? 'bg-slate-950 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    한국어
                  </button>
                  <button
                    type="button"
                    disabled={isGenerating}
                    onClick={() => setDocLang('en')}
                    className={`py-1 rounded-lg text-[11.5px] font-bold transition-colors cursor-pointer ${
                      docLang === 'en'
                        ? 'bg-slate-950 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    English
                  </button>
                </div>
              </div>

              <div className="bg-[#F4F5F7] rounded-2xl p-3 flex flex-col justify-between">
                <p className="text-[11px] font-semibold text-slate-500">
                  {isKoUi ? '실시간 세션 수치' : 'Live Metrics'}
                </p>
                <button
                  type="button"
                  disabled={isGenerating}
                  onClick={() => setIncludeLiveMetrics((prev) => !prev)}
                  className={`mt-2 w-full py-1.5 px-2.5 rounded-xl text-[11.5px] font-bold transition-colors cursor-pointer ${
                    includeLiveMetrics
                      ? 'bg-indigo-600 text-white'
                      : 'bg-white text-slate-600'
                  }`}
                >
                  {includeLiveMetrics
                    ? isKoUi
                      ? '실시간 스냅샷 반영'
                      : 'Snapshot Included'
                    : isKoUi
                      ? '표준 사양만 작성'
                      : 'Spec Only'}
                </button>
              </div>
            </div>

            {/* 반영될 실시간 지표 요약 */}
            {includeLiveMetrics && (
              <div className="bg-[#F4F5F7] rounded-2xl p-3.5 text-[11.5px] text-slate-600 space-y-1.5 tabular-nums">
                <p className="font-bold text-slate-900 text-[12px]">
                  {isKoUi ? '백서에 자동 삽입되는 실시간 지표' : 'Embedded Live Telemetry'}
                </p>
                <div className="flex justify-between">
                  <span>{isKoUi ? '실물 신탁 RWA 규모' : 'Trust RWA Capital'}</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {Math.round(liveContext.totalTrustKrw / 100_000_000)}억 원 ({liveContext.propertyCount}건)
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>{isKoUi ? '글로벌 고객 DB' : 'Global Accounts'}</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {liveContext.customerCount}명 · {liveContext.countryCount}개국
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>{isKoUi ? 'SOLARTI 누적 소각' : 'SOLARTI Burned'}</span>
                  <span className="font-mono font-semibold text-indigo-600">
                    {liveContext.cumulativeBurnedSolarti.toLocaleString('en-US', {
                      maximumFractionDigits: 1,
                    })}{' '}
                    SL
                  </span>
                </div>
                <div className="flex justify-between pt-1 border-t border-slate-200/70">
                  <span>{isKoUi ? 'NOC 9대 심층 방어' : 'NOC 9-Layer Defense'}</span>
                  <span className="font-mono font-semibold text-emerald-700">
                    {liveContext.nocHardeningActiveCount}/9 · {liveContext.nocScaleLabel}
                  </span>
                </div>
              </div>
            )}

            {/* 추가 강조 포인트 */}
            <div className="space-y-2">
              <label
                htmlFor="wp-custom-focus"
                className="text-[12px] font-bold text-slate-900 block"
              >
                {isKoUi ? '추가 강조 요청 (선택)' : 'Additional Focus (Optional)'}
              </label>
              <textarea
                id="wp-custom-focus"
                rows={2}
                disabled={isGenerating}
                value={customFocus}
                onChange={(e) => setCustomFocus(e.target.value)}
                placeholder={
                  isKoUi
                    ? '예: 기관 투자자 Q&A 섹션이나 특정 국가 규제 대응을 강조해 줘'
                    : 'e.g., Add institutional Q&A or regional compliance highlights'
                }
                className="w-full rounded-2xl bg-[#F4F5F7] px-3.5 py-2.5 text-[12.5px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
              />
              <div className="flex flex-wrap gap-1.5">
                {QUICK_FOCUS_PRESETS[lang].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    disabled={isGenerating}
                    onClick={() => setCustomFocus(preset)}
                    className="text-[11px] font-medium px-2.5 py-1 rounded-lg bg-[#F4F5F7] hover:bg-indigo-50 hover:text-indigo-700 text-slate-600 transition-colors cursor-pointer"
                  >
                    + {preset}
                  </button>
                ))}
              </div>
            </div>

            {/* 생성 / 중지 CTA */}
            <div className="space-y-2">
              {isGenerating ? (
                <button
                  type="button"
                  onClick={handleStop}
                  className="w-full min-h-[46px] rounded-2xl bg-slate-950 hover:bg-slate-800 text-white text-[13.5px] font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>{isKoUi ? '백서 생성 중지' : 'Stop Generation'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleGenerate}
                  className="w-full min-h-[46px] rounded-2xl iridescent-gradient text-white text-[13.5px] font-bold flex items-center justify-center gap-2 shadow-[0_8px_22px_-8px_rgba(99,102,241,0.65)] hover:opacity-95 active:scale-[0.99] transition-all cursor-pointer"
                >
                  {markdown ? (
                    <RefreshCw className="w-4 h-4" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  <span>
                    {markdown
                      ? isKoUi
                        ? 'Gemini로 백서·사용설명서 다시 생성'
                        : 'Regenerate with Gemini'
                      : isKoUi
                        ? 'Gemini로 백서·사용설명서 생성'
                        : 'Generate Whitepaper with Gemini'}
                  </span>
                </button>
              )}
              <p className="text-[11px] text-slate-400 leading-relaxed">
                {isKoUi
                  ? 'AI Studio Settings > Secrets에 연결된 Gemini 계정으로 실시간 스트리밍 작성됩니다.'
                  : 'Generated via live streaming using the Gemini account linked in AI Studio Settings > Secrets.'}
              </p>
            </div>

            {/* 자동 추출 목차(TOC) */}
            {tocHeadings.length > 0 && (
              <div className="pt-3 border-t border-slate-100 space-y-2">
                <p className="text-[12px] font-bold text-slate-900 flex items-center gap-1.5">
                  <ListTree className="w-3.5 h-3.5 text-indigo-600" />
                  <span>{isKoUi ? '문서 목차' : 'Table of Contents'}</span>
                </p>
                <nav className="space-y-1 max-h-56 overflow-y-auto pr-1">
                  {tocHeadings.map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => scrollToHeading(h.id)}
                      className={`w-full text-left rounded-lg px-2.5 py-1.5 text-[12px] transition-colors hover:bg-[#F4F5F7] cursor-pointer truncate block ${
                        h.level === 1
                          ? 'font-bold text-slate-900'
                          : 'pl-4 text-slate-600 hover:text-indigo-700'
                      }`}
                    >
                      {h.text}
                    </button>
                  ))}
                </nav>
              </div>
            )}
          </aside>

          {/* 우측: 공식 백서 & 사용설명서 문서 캔버스 */}
          <section
            ref={docScrollRef}
            className="lg:col-span-8 overflow-y-auto bg-white p-6 sm:p-10 print:p-0 print:overflow-visible"
          >
            {printFallbackNotice && (
              <div className="mb-5 rounded-2xl bg-indigo-50 px-4 py-3 text-[12.5px] font-medium text-indigo-800 flex items-center justify-between gap-3 print:hidden">
                <span>{printFallbackNotice}</span>
                <button
                  type="button"
                  onClick={() => setPrintFallbackNotice(null)}
                  className="text-indigo-500 hover:text-indigo-800 cursor-pointer shrink-0"
                  aria-label="Close notice"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {isExportingPdf && (
              <div className="mb-5 print:hidden">
                <SoltiLoader
                  compact
                  lang={lang}
                  mode="pdf"
                  label={pdfProgress || undefined}
                  className="bg-[#F4F5F7] shadow-none"
                />
              </div>
            )}

            {errorMessage && (
              <div className="mb-6 rounded-2xl bg-red-50 p-4 flex items-start gap-3 text-red-800 print:hidden">
                <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                <div className="space-y-1 text-[13px]">
                  <p className="font-bold">
                    {isKoUi ? 'Gemini 백서 생성 오류' : 'Gemini Generation Error'}
                  </p>
                  <p className="leading-relaxed">{errorMessage}</p>
                </div>
              </div>
            )}

            {!markdown && !isGenerating ? (
              <div className="max-w-[660px] mx-auto py-8 sm:py-12 space-y-7">
                <div className="space-y-3">
                  <div className="inline-flex items-center gap-2 text-[12px] font-mono font-bold text-indigo-600">
                    <BookOpen className="w-4 h-4" />
                    <span>GLOBAL SOLARTIQUE · WHITEPAPER & OPERATOR MANUAL</span>
                  </div>
                  <h3 className="text-[26px] sm:text-[32px] font-bold tracking-[-0.03em] text-slate-950 leading-[1.2]">
                    {isKoUi
                      ? 'Gemini와 함께 플랫폼 공식 백서 및 사용설명서를 즉시 발행하세요'
                      : 'Generate the Official Whitepaper & Platform User Manual with Gemini'}
                  </h3>
                  <p className="text-[14px] leading-relaxed text-slate-600">
                    {isKoUi
                      ? '현재 Global Solartique 프로토타입의 5단계 1초 결제 특허 파이프라인, 동적 RWA(SRET) 부분 유동화, 4-Zone 12-Node 글로벌 NOC 관제, 9대 심층 방어(Defense-in-Depth) 보안 체계, 3자 대사 서킷 브레이커, SOLARTI 자동 소각 및 100명 글로벌 고객 DB 운영 절차를 실시간 세션 수치와 함께 문서화합니다.'
                      : 'Drafts a structured institutional whitepaper and hands-on operator manual covering the 5-step <1s payment pipeline, dynamic SRET liquidation, 4-Zone 12-Node NOC, 9-layer defense-in-depth security hardening, SOLARTI burn, and 100-account customer DB.'}
                  </p>
                </div>

                {/* 미리보기 챕터 구조 */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    {
                      num: '01',
                      ko: 'Executive Summary & 특허 비전',
                      en: 'Executive Summary & Patent Vision',
                    },
                    {
                      num: '02',
                      ko: 'KCAT Zero-IP & 5단계 1초 파이프라인',
                      en: 'KCAT Zero-IP & 5-Step <1s Pipeline',
                    },
                    {
                      num: '03',
                      ko: '4-Zone NOC & 9대 심층 보안 방어 (DEF·GOV)',
                      en: '4-Zone NOC & 9-Layer Defense-in-Depth',
                    },
                    {
                      num: '04',
                      ko: '동적 RWA(SRET) · MEV 방어 · SOLARTI 소각',
                      en: 'Dynamic SRET · MEV Defense · SOLARTI Burn',
                    },
                    {
                      num: '05',
                      ko: 'B2C 모바일 앱 & NOC 실시간 추적 매뉴얼',
                      en: 'B2C Mobile & Live NOC Trace Manual',
                    },
                    {
                      num: '06',
                      ko: 'Four-Eyes 2인 승인 · 100명 고객 DB · IR SOP',
                      en: 'Four-Eyes FIDO2 · Customer DB · IR SOP',
                    },
                  ].map((chapter) => (
                    <div
                      key={chapter.num}
                      className="bg-[#F4F5F7] rounded-2xl p-4 flex items-start gap-3"
                    >
                      <span className="font-mono text-[12px] font-bold text-indigo-600 mt-0.5">
                        {chapter.num}
                      </span>
                      <p className="text-[13px] font-semibold text-slate-900">
                        {isKoUi ? chapter.ko : chapter.en}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={handleGenerate}
                    className="min-h-[48px] px-6 rounded-2xl iridescent-gradient text-white text-[14px] font-bold inline-flex items-center gap-2 shadow-[0_10px_24px_-8px_rgba(99,102,241,0.65)] hover:opacity-95 active:scale-[0.99] transition-all cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>
                      {isKoUi
                        ? '지금 Gemini로 공식 백서·사용설명서 생성하기'
                        : 'Generate Whitepaper & Manual Now'}
                    </span>
                  </button>
                  <span className="text-[12px] text-slate-500">
                    {isKoUi
                      ? '생성 완료 후 Markdown(.md) 다운로드 및 PDF 인쇄 가능'
                      : 'Export as Markdown (.md) or Print to PDF once generated'}
                  </span>
                </div>
              </div>
            ) : (
              <div className="max-w-[760px] mx-auto">
                {/* 문서 마스트헤드 */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-5 border-b border-slate-100 text-[12px] text-slate-500">
                  <div className="flex items-center gap-2 font-mono font-semibold text-slate-700">
                    <FileText className="w-3.5 h-3.5 text-indigo-600" />
                    <span>
                      Global Solartique ·{' '}
                      {docType === 'whitepaper'
                        ? 'Technical Whitepaper'
                        : docType === 'manual'
                          ? 'Platform User Manual'
                          : 'Official Whitepaper & Manual'}
                    </span>
                  </div>
                  <div className="font-mono tabular-nums">
                    {isGenerating
                      ? isKoUi
                        ? `Gemini 실시간 작성 중 · ${markdown.length.toLocaleString()}자`
                        : `Streaming from Gemini · ${markdown.length.toLocaleString()} chars`
                      : generatedAt
                        ? `${isKoUi ? '발행 시각' : 'Generated'}: ${generatedAt}`
                        : null}
                  </div>
                </div>

                {isGenerating && !markdown ? (
                  <div className="py-10 space-y-5">
                    <SoltiLoader
                      mode="whitepaper"
                      lang={lang}
                      sublabel={
                        isKoUi
                          ? '플랫폼 특허 아키텍처와 실시간 세션 지표를 바탕으로 문서를 작성 중입니다.'
                          : 'Drafting the architecture whitepaper and user manual with live telemetry.'
                      }
                      className="bg-[#F4F5F7]/70 shadow-none"
                    />
                    <div className="space-y-3 pt-1">
                      <div className="h-7 w-2/3 rounded-xl bg-[#F4F5F7] animate-pulse" />
                      <div className="h-4 w-full rounded-lg bg-[#F4F5F7] animate-pulse" />
                      <div className="h-4 w-5/6 rounded-lg bg-[#F4F5F7] animate-pulse" />
                    </div>
                  </div>
                ) : (
                  <MarkdownDocumentView markdown={markdown} articleRef={articleRef} />
                )}

                {isGenerating && markdown && (
                  <div className="mt-6 flex items-center gap-2 text-[12.5px] font-medium text-indigo-600 print:hidden">
                    <Sparkles className="w-3.5 h-3.5 animate-spin" />
                    <span>
                      {isKoUi
                        ? '다음 챕터를 스트리밍 작성 중입니다...'
                        : 'Streaming next section...'}
                    </span>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
