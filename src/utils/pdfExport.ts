import html2canvas from 'html2canvas-pro';
import { jsPDF } from 'jspdf';

const A4_WIDTH_PX = 794; // 210mm at 96 DPI
const A4_HEIGHT_PX = 1123; // 297mm at 96 DPI
const PAGE_PAD_X = 46;
const PAGE_PAD_TOP = 38;
const PAGE_PAD_BOTTOM = 34;
const CONTENT_WIDTH_PX = A4_WIDTH_PX - PAGE_PAD_X * 2;
const HEADER_HEIGHT_P1 = 52;
const HEADER_HEIGHT_NEXT = 32;
const FOOTER_HEIGHT = 34;

export interface PdfExportOptions {
  sourceElement: HTMLElement;
  fileName: string;
  headerTitle: string;
  subtitle?: string;
  generatedAt?: string;
  onProgress?: (currentPage: number, totalPages: number) => void;
}

function triggerBlobDownload(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function isHeadingTag(el: Element): boolean {
  return ['H1', 'H2', 'H3', 'H4'].includes(el.tagName);
}

function createTextElement(
  tag: keyof HTMLElementTagNameMap,
  text: string,
  styles: Partial<CSSStyleDeclaration>,
): HTMLElement {
  const el = document.createElement(tag);
  el.textContent = text;
  Object.assign(el.style, styles);
  return el;
}

function buildPageShell(
  pageNumber: number,
  totalPages: number,
  headerTitle: string,
  subtitle?: string,
  generatedAt?: string,
): { pageEl: HTMLDivElement; bodyEl: HTMLDivElement } {
  const pageEl = document.createElement('div');
  Object.assign(pageEl.style, {
    width: `${A4_WIDTH_PX}px`,
    height: `${A4_HEIGHT_PX}px`,
    backgroundColor: '#ffffff',
    color: '#0f172a',
    padding: `${PAGE_PAD_TOP}px ${PAGE_PAD_X}px ${PAGE_PAD_BOTTOM}px`,
    boxSizing: 'border-box',
    display: 'flex',
    flexDirection: 'column',
    fontFamily:
      '"Pretendard Variable", "Pretendard", "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, system-ui, sans-serif',
    overflow: 'hidden',
  });

  // Running Header
  const headerEl = document.createElement('div');
  Object.assign(headerEl.style, {
    display: 'flex',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: '12px',
    paddingBottom: pageNumber === 1 ? '12px' : '8px',
    marginBottom: pageNumber === 1 ? '14px' : '10px',
    borderBottom: '1px solid #e2e8f0',
    flexShrink: '0',
  });

  const leftHeader = document.createElement('div');
  leftHeader.appendChild(
    createTextElement('div', headerTitle, {
      fontSize: pageNumber === 1 ? '13px' : '10.5px',
      fontWeight: '700',
      color: pageNumber === 1 ? '#4f46e5' : '#64748b',
      letterSpacing: '0.02em',
    }),
  );
  if (pageNumber === 1 && subtitle) {
    leftHeader.appendChild(
      createTextElement('div', subtitle, {
        fontSize: '11px',
        color: '#64748b',
        marginTop: '3px',
      }),
    );
  }
  headerEl.appendChild(leftHeader);

  if (generatedAt) {
    headerEl.appendChild(
      createTextElement('div', generatedAt, {
        fontSize: '10px',
        color: '#94a3b8',
        fontFamily: '"JetBrains Mono", ui-monospace, monospace',
        whiteSpace: 'nowrap',
      }),
    );
  }

  pageEl.appendChild(headerEl);

  // Content area
  const bodyEl = document.createElement('div');
  Object.assign(bodyEl.style, {
    flex: '1',
    minHeight: '0',
    overflow: 'hidden',
  });
  pageEl.appendChild(bodyEl);

  // Running Footer
  const footerEl = document.createElement('div');
  Object.assign(footerEl.style, {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: '10px',
    marginTop: '10px',
    borderTop: '1px solid #f1f5f9',
    fontSize: '10px',
    color: '#94a3b8',
    flexShrink: '0',
  });

  footerEl.appendChild(
    createTextElement('span', 'Global Solartique · Official Platform Documentation', {
      fontWeight: '500',
    }),
  );
  footerEl.appendChild(
    createTextElement('span', `Page ${pageNumber} / ${totalPages}`, {
      fontFamily: '"JetBrains Mono", ui-monospace, monospace',
      fontWeight: '600',
      color: '#64748b',
    }),
  );
  pageEl.appendChild(footerEl);

  return { pageEl, bodyEl };
}

/**
 * Generates a crisp multi-page A4 PDF from a rendered article DOM element
 * with block-level pagination (avoiding sliced text lines and orphaned headings)
 * and direct Blob download compatible with sandboxed iframes.
 */
export async function exportArticleToPdf({
  sourceElement,
  fileName,
  headerTitle,
  subtitle,
  generatedAt,
  onProgress,
}: PdfExportOptions): Promise<void> {
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  const sandbox = document.createElement('div');
  Object.assign(sandbox.style, {
    position: 'fixed',
    left: '-100000px',
    top: '0',
    width: `${A4_WIDTH_PX}px`,
    backgroundColor: '#ffffff',
    zIndex: '-1',
    pointerEvents: 'none',
  });
  document.body.appendChild(sandbox);

  try {
    // 1. Measure every direct block child at exact A4 content width
    const measureHost = document.createElement('div');
    Object.assign(measureHost.style, {
      width: `${CONTENT_WIDTH_PX}px`,
      boxSizing: 'border-box',
      backgroundColor: '#ffffff',
      fontFamily:
        '"Pretendard Variable", "Pretendard", "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, system-ui, sans-serif',
    });
    sandbox.appendChild(measureHost);

    const rawChildren = Array.from(sourceElement.children);
    const measuredBlocks: { node: HTMLElement; height: number; isHeading: boolean }[] = [];

    for (const child of rawChildren) {
      const clone = child.cloneNode(true) as HTMLElement;
      // Ensure wide tables/code blocks fit cleanly inside A4 content width without scrollbars
      clone.style.maxWidth = '100%';
      clone.style.overflow = 'visible';
      clone.querySelectorAll('table').forEach((tbl) => {
        (tbl as HTMLElement).style.fontSize = '11px';
      });
      clone.querySelectorAll('pre').forEach((pre) => {
        (pre as HTMLElement).style.whiteSpace = 'pre-wrap';
        (pre as HTMLElement).style.wordBreak = 'break-word';
      });

      measureHost.appendChild(clone);
      const style = window.getComputedStyle(clone);
      const marginTop = parseFloat(style.marginTop) || 0;
      const marginBottom = parseFloat(style.marginBottom) || 0;
      const rect = clone.getBoundingClientRect();
      const totalHeight = Math.ceil(rect.height + marginTop + marginBottom);

      measuredBlocks.push({
        node: clone,
        height: totalHeight,
        isHeading: isHeadingTag(clone),
      });
    }

    // 2. Paginate blocks into A4 buckets
    const maxBodyPage1 =
      A4_HEIGHT_PX - PAGE_PAD_TOP - PAGE_PAD_BOTTOM - HEADER_HEIGHT_P1 - FOOTER_HEIGHT - 16;
    const maxBodyNext =
      A4_HEIGHT_PX - PAGE_PAD_TOP - PAGE_PAD_BOTTOM - HEADER_HEIGHT_NEXT - FOOTER_HEIGHT - 16;

    type PageBucket = { blocks: HTMLElement[]; oversized: boolean };
    const pages: PageBucket[] = [];
    let currentBlocks: HTMLElement[] = [];
    let currentHeight = 0;

    const getLimit = () => (pages.length === 0 ? maxBodyPage1 : maxBodyNext);

    for (const block of measuredBlocks) {
      const limit = getLimit();

      // Oversized single block (e.g., very tall table) gets dedicated canvas slicing
      if (block.height > limit) {
        if (currentBlocks.length > 0) {
          pages.push({ blocks: currentBlocks, oversized: false });
          currentBlocks = [];
          currentHeight = 0;
        }
        pages.push({ blocks: [block.node], oversized: true });
        continue;
      }

      if (currentHeight + block.height > limit && currentBlocks.length > 0) {
        // Avoid orphaned heading at bottom of page
        const lastBlock = currentBlocks[currentBlocks.length - 1];
        if (currentBlocks.length > 1 && isHeadingTag(lastBlock)) {
          currentBlocks.pop();
          pages.push({ blocks: currentBlocks, oversized: false });
          currentBlocks = [lastBlock, block.node];
          const lastStyle = window.getComputedStyle(lastBlock);
          const lastH =
            lastBlock.getBoundingClientRect().height +
            (parseFloat(lastStyle.marginTop) || 0) +
            (parseFloat(lastStyle.marginBottom) || 0);
          currentHeight = Math.ceil(lastH) + block.height;
        } else {
          pages.push({ blocks: currentBlocks, oversized: false });
          currentBlocks = [block.node];
          currentHeight = block.height;
        }
      } else {
        currentBlocks.push(block.node);
        currentHeight += block.height;
      }
    }

    if (currentBlocks.length > 0) {
      pages.push({ blocks: currentBlocks, oversized: false });
    }

    if (pages.length === 0) {
      return;
    }

    // Clear measurement host before rendering final page shells
    sandbox.replaceChildren();

    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true,
    });

    const pdfWidthMm = pdf.internal.pageSize.getWidth();
    const pdfHeightMm = pdf.internal.pageSize.getHeight();
    let pdfPageIndex = 0;

    for (let idx = 0; idx < pages.length; idx++) {
      const bucket = pages[idx];
      onProgress?.(idx + 1, pages.length);

      if (!bucket.oversized) {
        const { pageEl, bodyEl } = buildPageShell(
          idx + 1,
          pages.length,
          headerTitle,
          subtitle,
          generatedAt,
        );
        for (const node of bucket.blocks) {
          bodyEl.appendChild(node);
        }
        sandbox.appendChild(pageEl);

        const canvas = await html2canvas(pageEl, {
          scale: 2,
          backgroundColor: '#ffffff',
          useCORS: true,
          logging: false,
          width: A4_WIDTH_PX,
          height: A4_HEIGHT_PX,
        });

        const imgData = canvas.toDataURL('image/jpeg', 0.94);
        if (pdfPageIndex > 0) {
          pdf.addPage();
        }
        pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidthMm, pdfHeightMm, undefined, 'FAST');
        pdfPageIndex++;
        sandbox.removeChild(pageEl);
      } else {
        // Render oversized single block full height and slice cleanly across A4 pages
        const tallWrap = document.createElement('div');
        Object.assign(tallWrap.style, {
          width: `${A4_WIDTH_PX}px`,
          backgroundColor: '#ffffff',
          padding: `${PAGE_PAD_TOP}px ${PAGE_PAD_X}px ${PAGE_PAD_BOTTOM}px`,
          boxSizing: 'border-box',
        });
        tallWrap.appendChild(bucket.blocks[0]);
        sandbox.appendChild(tallWrap);

        const fullCanvas = await html2canvas(tallWrap, {
          scale: 2,
          backgroundColor: '#ffffff',
          useCORS: true,
          logging: false,
          width: A4_WIDTH_PX,
        });

        const sliceHeightPx = Math.floor((A4_HEIGHT_PX / A4_WIDTH_PX) * fullCanvas.width);
        let yOffset = 0;
        while (yOffset < fullCanvas.height) {
          const currentSliceH = Math.min(sliceHeightPx, fullCanvas.height - yOffset);
          const sliceCanvas = document.createElement('canvas');
          sliceCanvas.width = fullCanvas.width;
          sliceCanvas.height = sliceHeightPx;
          const ctx = sliceCanvas.getContext('2d');
          if (ctx) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);
            ctx.drawImage(
              fullCanvas,
              0,
              yOffset,
              fullCanvas.width,
              currentSliceH,
              0,
              0,
              fullCanvas.width,
              currentSliceH,
            );
          }
          const imgData = sliceCanvas.toDataURL('image/jpeg', 0.94);
          if (pdfPageIndex > 0) {
            pdf.addPage();
          }
          pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidthMm, pdfHeightMm, undefined, 'FAST');
          pdfPageIndex++;
          yOffset += sliceHeightPx;
        }
        sandbox.removeChild(tallWrap);
      }
    }

    const pdfBlob = pdf.output('blob');
    triggerBlobDownload(pdfBlob, fileName);
  } finally {
    if (sandbox.parentNode) {
      sandbox.parentNode.removeChild(sandbox);
    }
  }
}

/**
 * Exports a single card/report container (e.g. Executive IR Brief) to an A4 PDF.
 */
export async function exportCardToPdf(element: HTMLElement, fileName: string): Promise<void> {
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  const sandbox = document.createElement('div');
  Object.assign(sandbox.style, {
    position: 'fixed',
    left: '-100000px',
    top: '0',
    width: `${A4_WIDTH_PX}px`,
    padding: '28px',
    boxSizing: 'border-box',
    backgroundColor: '#ffffff',
    zIndex: '-1',
    pointerEvents: 'none',
  });

  const clone = element.cloneNode(true) as HTMLElement;
  clone.style.maxHeight = 'none';
  clone.style.overflow = 'visible';
  clone.style.boxShadow = 'none';
  clone.style.width = '100%';
  clone.querySelectorAll('.print\\:hidden').forEach((el) => el.remove());

  sandbox.appendChild(clone);
  document.body.appendChild(sandbox);

  try {
    const canvas = await html2canvas(sandbox, {
      scale: 2,
      backgroundColor: '#ffffff',
      useCORS: true,
      logging: false,
      width: A4_WIDTH_PX,
    });

    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true,
    });
    const pdfWidthMm = pdf.internal.pageSize.getWidth();
    const pdfHeightMm = pdf.internal.pageSize.getHeight();
    const imgHeightMm = (canvas.height * pdfWidthMm) / canvas.width;

    let remainingHeight = imgHeightMm;
    let positionY = 0;
    const imgData = canvas.toDataURL('image/jpeg', 0.94);

    pdf.addImage(imgData, 'JPEG', 0, positionY, pdfWidthMm, imgHeightMm, undefined, 'FAST');
    remainingHeight -= pdfHeightMm;

    while (remainingHeight > 2) {
      positionY -= pdfHeightMm;
      pdf.addPage();
      pdf.addImage(imgData, 'JPEG', 0, positionY, pdfWidthMm, imgHeightMm, undefined, 'FAST');
      remainingHeight -= pdfHeightMm;
    }

    const blob = pdf.output('blob');
    triggerBlobDownload(blob, fileName);
  } finally {
    if (sandbox.parentNode) {
      sandbox.parentNode.removeChild(sandbox);
    }
  }
}
