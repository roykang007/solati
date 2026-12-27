/**
 * ============================================================================
 * Global Solartique — Express + Vite 서버 & Gemini 백서/사용설명서 스트리밍 API
 * ============================================================================
 * [아키텍처 설명]
 * - 개발 환경에서는 Vite middlewareMode를 Express에 마운트하고, 배포 환경에서는 dist/를 서빙합니다.
 * - `/api/whitepaper/generate` 엔드포인트는 서버 측 `process.env.GEMINI_API_KEY`만을 사용하여
 *   `@google/genai` Interactions API(`ai.interactions.create`, `gemini-helium`)로
 *   공식 백서 및 플랫폼 사용설명서를 SSE(Server-Sent Events) 실시간 스트리밍으로 생성합니다.
 * - 프롬프트에는 특허 5단계 1초 결제 파이프라인, 동적 RWA(SRET) 유동화, 4-Zone 12-Node NOC 관제,
 *   그리고 9대 심층 방어(Defense-in-Depth: DEF-01~05 + GOV-06~09) 보안 보강 아키텍처가
 *   모두 자동 내장되어 최신 보안·운영 사양이 백서에 정확히 반영됩니다.
 */
import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

type DocType = 'full' | 'whitepaper' | 'manual';

/** 프론트엔드 현재 세션에서 전달받는 실시간 플랫폼·NOC·보안 텔레메트리 스냅샷 */
interface LiveContextPayload {
  totalTrustKrw?: number;
  propertyCount?: number;
  customerCount?: number;
  countryCount?: number;
  verifiedCustomerCount?: number;
  totalCustomerSretUsd?: number;
  otOcnAvgSec?: number;
  cumulativeFeeUsd?: number;
  pendingBuybackUsd?: number;
  cumulativeBurnedSolarti?: number;
  circuitBreakerActive?: boolean;
  fdsStats?: {
    normalCount: number;
    fallbackCount: number;
    blockedCount: number;
    avgScore: number;
  };
  /** 4-Zone 12-Node NOC & 9대 심층 방어 실시간 지표 */
  nocScaleLabel?: string;
  nocDdosBlockedCount?: number;
  nocHardeningActiveCount?: number;
  nocFourEyesVerified?: boolean;
  nocLastChaosAuditAt?: string;
}

/**
 * Gemini Interactions API 시스템 지시문 생성
 * - 한국어/영어 및 문서 유형(통합/기술백서/실무사용설명서)에 맞춰
 *   4-Zone 12-Node NOC 및 9대 심층 방어(Defense-in-Depth) 보안 아키텍처까지 의무 반영합니다.
 */
function buildSystemInstruction(lang: 'ko' | 'en', docType: DocType): string {
  if (lang === 'en') {
    const scope =
      docType === 'whitepaper'
        ? 'an institutional-grade Technical & Economic Whitepaper'
        : docType === 'manual'
          ? 'a comprehensive Platform User & Operator Manual'
          : 'a comprehensive Official Whitepaper & Platform User Manual';
    return [
      `You are the Chief Architect, CISO, and Head of Investor Relations at Global Solartique.`,
      `Write ${scope} in polished executive English using clean Markdown formatting (H1 #, H2 ##, H3 ###, tables, bullet lists, numbered procedures).`,
      `Be precise, authoritative, concrete, and directly grounded in the Global Solartique platform specifications provided in the user prompt, including the 4-Zone 12-Node NOC topology and all 9 Defense-in-Depth security hardening layers (DEF-01 through DEF-05 and GOV-06 through GOV-09).`,
      `Do not invent unmentioned API keys or fictional team biographies. Include structured tables for architecture latency budgets, 9-layer defense-in-depth controls, tokenomics, and operational SOPs.`,
    ].join(' ');
  }

  const scopeKo =
    docType === 'whitepaper'
      ? '기관 투자자 및 금융 규제 기관 제출 수준의 공식 기술·보안·토크노믹스 백서(Whitepaper)'
      : docType === 'manual'
        ? '고객(B2C)과 기관 어드민·보안 관제팀(B2B/NOC) 모두가 즉시 활용할 수 있는 실무 플랫폼 사용설명서(User & Operator Manual)'
        : '공식 기술·보안 백서(Whitepaper)와 전 기능 실무 사용설명서(User Manual)가 통합된 마스터 문서';

  return [
    `당신은 글로벌솔라티크(Global Solartique)의 수석 아키텍트이자 CISO·IR 총괄 책임자입니다.`,
    `${scopeKo}를 자연스럽고 격조 있는 전문 한국어 Markdown 형식(#, ##, ###, 표, 번호 목록, 체크리스트)으로 작성하세요.`,
    `제공된 플랫폼 실제 기능, 특허 파이프라인(5단계 1,000ms 이내 · Visa 0.78s), 동적 RWA(SRET) 부분 유동화, KCAT Zero-IP(OT-OCN · 0.219s), AI-FDS(Fallback/Fail-Closed), 3자 자동 대사·1원 서킷 브레이커, 3-of-5 멀티시그 48시간 타임락, 24h AMM·CEX MM·SOLARTI 자동 소각, 4-Zone 12-Node 글로벌 NOC 통합 관제(10만/100만/1억 명 오토스케일 · 유저당 월 DB 원가 6.2원), 그리고 9대 심층 방어(Defense-in-Depth: DEF-01~05 외부 공격 방어 + GOV-06~09 기관급 보강 레이어), 실시간 통합 모니터링, 16개국 100명 글로벌 고객 DB 관리 기능을 빠짐없이 정확히 반영하세요.`,
    `실제 수치 표(밀리초 지연 예산표, 9대 심층 방어 매트릭스 표)와 단계별 조작 가이드를 포함하여 바로 투자자 배포 및 금융권 감사 대응 매뉴얼로 활용할 수 있는 완성도로 작성하세요.`,
  ].join(' ');
}

/**
 * 9대 심층 방어(Defense-in-Depth) 및 4-Zone 12-Node NOC 기술 명세 블록을 반환합니다.
 * 백서/사용설명서 생성 시 항상 최신 보안 보강 사항이 누락 없이 포함되도록 강제합니다.
 */
function buildDefenseArchitectureSpec(lang: 'ko' | 'en'): string {
  if (lang === 'en') {
    return [
      `[4-Zone 12-Node Global NOC & 9-Layer Defense-in-Depth Architecture Specification]`,
      `- 4-Zone 12-Node Topology (Scalable 100K / 1M / 100M users · ~6.2 KRW/user/month DB cost):`,
      `  * ZONE 1 (Edge & Security Perimeter): (1) Global App & Visa POS (TLS 1.3 + Cert Pinning + App Attest/Play Integrity + DPoP), (2) L7 WAF & DDoS Firewall (eBPF/XDP + JA4 TLS Fingerprint), (3) KCAT Zero-IP GW (OT-OCN HW Appliance · 0.219s · 0 External IP).`,
      `  * ZONE 2 (Core Payment Engine): (4) API GW & Global LB (Envoy Anycast + DPoP/Nonce Validation), (5) Visa 1-Sec Pre-Auth & RWA Engine (K8s HPA ×2.4 + $0.01 Circuit Breaker + Server Composite Idempotency + Fallback Velocity Cap), (6) AI-FDS Risk Engine (GPU MIG Isolated Queue · 0.15s + Async Audit).`,
      `  * ZONE 3 (3-Tier Financial DB): (7) Redis Enterprise L1 (0.01s + 3-of-5 Multi-Oracle Median + ±2% Price CB), (8) CockroachDB L2 (Double-Entry ACID + Country Geo-Partitioning + Home-Region Leaseholder Pinning + Envelope KMS 90-day Rotation), (9) ClickHouse WORM L3 (Immutable Audit Log + OTel PII Scrubber + ZK Proof of Reserve).`,
      `  * ZONE 4 (External Settlement & Chain): (10) Visa Global BIN (ISO 8583 PCI-DSS Direct Line + STIP Fail-Closed Policy), (11) MPC·HSM Custody (FIPS 140-3 Air-Gapped + 3-of-5 Policy Engine + 48h Timelock + Four-Eyes FIDO2), (12) L2 RPC & Smart Contracts (Flashbots Private MEV RPC + 0.1% Slippage Hard-Cap Revert + On-Chain 1-Block Auto-Pause Guardian).`,
      `- 9 Defense-in-Depth Controls:`,
      `  1) DEF-01: Mobile/POS App Attest & Play Integrity + RFC 9449 DPoP Hardware-Key Token Binding + Cert Pinning.`,
      `  2) DEF-02: AI-FDS GPU Queue Isolation (MIG) + Fallback Velocity Cap ($200/3m, max 3 tx/10m) to defeat smurfing/split-payment bypasses.`,
      `  3) DEF-03: 3-of-5 Multi-Oracle Median Consensus (Chainlink/Pyth/Bloomberg/Reuters/CEX) + ±2% / 30s Price Circuit Breaker & TWAP Cap.`,
      `  4) DEF-04: Account Home-Region Leaseholder Pinning + Server-Side Composite Idempotency Key (Account+Merchant+Amount+30s Bucket) eliminating cross-region double-spend.`,
      `  5) DEF-05: MEV-Protected Private RPC + Smart Contract 0.1% Slippage Hard-Cap Revert + On-Chain 1-Block Auto-Pause Guardian + 48h Upgrade Timelock.`,
      `  6) GOV-06: Admin Four-Eyes 2-Person FIDO2 Cross-Approval + OpenTelemetry PII Auto-Scrubber + Cosign Signed Container SBOM.`,
      `  7) GOV-07: Trust Bank Dedicated mTLS API & Daily Zero-Knowledge Proof of Reserve (ZK PoR) Attestation.`,
      `  8) GOV-08: VisaNet Outage Stand-In Processing (STIP) Fail-Closed Policy (low-value caps only; zero unverified large SRET liquidation).`,
      `  9) GOV-09: Per-Country Envelope KMS 90-Day Automatic Key Rotation (GDPR/PIPA) & Regular Automated Chaos Red-Team Drills.`,
    ].join('\n');
  }

  return [
    `[4-Zone 12-Node 글로벌 NOC 및 9대 심층 방어(Defense-in-Depth) 보안 보강 명세]`,
    `- 4-Zone 12-Node 토폴로지 (10만/100만/1억 명 오토스케일 · 유저당 월 DB 원가 6.2원 · OpenTelemetry PII 마스킹 → Prometheus/ClickHouse WORM → Grafana/PagerDuty/Chaos Red-Team):`,
    `  * ZONE 1 (엣지 & 보안 관문): ① 글로벌 앱·Visa POS(TLS 1.3·Cert Pinning·App Attest/Play Integrity·DPoP), ② WAF·DDoS 방화벽(L7·eBPF/XDP·JA4 TLS 핑거프린트), ③ KCAT Zero-IP GW(특허 OT-OCN HW 전용 어플라이언스·0.219s·외부 IP 노출 0건).`,
    `  * ZONE 2 (코어 서버 & 결제 엔진): ④ API GW·글로벌 LB(Envoy Anycast·DPoP/Nonce 검증), ⑤ Visa 1초 선승인·RWA 엔진(K8s HPA ×2.4·1원 서킷브레이커·서버 복합 멱등성·Fallback Velocity Cap), ⑥ AI-FDS 이상거래 탐지(GPU MIG 큐 격리·0.15s·Async Audit).`,
    `  * ZONE 3 (3계층 금융 DB): ⑦ Redis Enterprise(Layer 1·0.01s·3-of-5 다중 오라클 중앙값·±2% 가격 급변 서킷브레이커), ⑧ CockroachDB(Layer 2·복식부기 ACID·국가별 Geo-Partitioning·계정 홈 리전 Leaseholder 고정·Envelope KMS 90일 키 순환), ⑨ ClickHouse·WORM(Layer 3·불변 감사로그·OTel PII Scrubber·일일 ZK 준비금 증명).`,
    `  * ZONE 4 (외부 정산 & 체인): ⑩ Visa 글로벌 BIN(ISO 8583 PCI-DSS 전용선·STIP Fail-Closed 정책), ⑪ MPC·HSM 커스터디(FIPS 140-3 물리 격리 금고·3-of-5 정책 엔진·48h 타임락·어드민 2인 교차 승인 FIDO2), ⑫ L2 RPC·스마트 컨트랙트(Flashbots MEV 보호 프라이빗 RPC·0.1% 슬리피지 하드캡 Revert·온체인 1블록 자동 Pause 가디언).`,
    `- 9대 심층 방어(Defense-in-Depth) 필수 반영 항목:`,
    `  1) [DEF-01] 단말 무결성(App Attest/Play Integrity) · DPoP(RFC 9449) 하드웨어 키 토큰 바인딩 · Certificate Pinning (앱 위변조·탈취 세션·MITM 원천 차단)`,
    `  2) [DEF-02] AI-FDS GPU 요청 큐 격리(MIG) & Fallback 분할결제 속도 제한(Velocity Cap: 3분 누적 $200 · 10분 3회 초과 시 즉시 Fail-Closed 전환)`,
    `  3) [DEF-03] 5대 다중 오라클 중앙값 합의(Chainlink·Pyth·Bloomberg·Reuters·CEX) & 30초 내 ±2% 가격 급변 서킷브레이커 · TWAP 상한선`,
    `  4) [DEF-04] CockroachDB 계정 홈 리전 Leaseholder 고정 & 서버 복합 멱등성 키(Account+Merchant+Amount+30s Bucket)로 대륙 간 찰나 이중 지불(Double-Spend) 원천 차단`,
    `  5) [DEF-05] Flashbots/MEV-Share 프라이빗 RPC · 컨트랙트 0.1% 슬리피지 하드캡 Revert · 온체인 1블록 이상 출금 자동 Pause 가디언 · 48h 업그레이드 타임락`,
    `  6) [GOV-06] 어드민 2인 교차 승인(Four-Eyes Principle · 물리 FIDO2 2인 서명) · OpenTelemetry 로그 PII 자동 마스킹(Scrubber) · Cosign 서명 컨테이너 SBOM 공급망 검증`,
    `  7) [GOV-07] 신탁은행 전용선 mTLS 잔액 검증 API 및 일일 영지식 준비금 증명(ZK Proof of Reserve) 자동 온체인 게시`,
    `  8) [GOV-08] VisaNet 장애 대비 STIP(Stand-In Processing) Fail-Closed 정책 (소액 한도 내 제한 승인 · 미검증 고액 SRET 유동화 전면 보류)`,
    `  9) [GOV-09] 국가별 독립 Envelope KMS 90일 자동 키 순환(GDPR·PIPA 주권 보장) & 정기 자동 카오스 레드팀(Chaos Red-Team) 모의 침투 훈련`,
  ].join('\n');
}

function buildPrompt(
  lang: 'ko' | 'en',
  docType: DocType,
  includeLiveMetrics: boolean,
  customFocus: string,
  liveContext?: LiveContextPayload,
): string {
  const liveSection =
    includeLiveMetrics && liveContext
      ? [
          `[현재 플랫폼 실시간 세션 스냅샷]`,
          `- 실물 신탁 RWA 감정평가액: ${Math.round((liveContext.totalTrustKrw ?? 4_000_000_000) / 100_000_000)}억 원 (${liveContext.propertyCount ?? 3}개 매물: 강남 프라임 오피스, 제주 오션뷰 신탁 부지, 용인 프리미엄 골프장)`,
          `- KCAT Zero-IP(OT-OCN) 외부 IP 노출: 0건 / 평균 응답속도: ${(liveContext.otOcnAvgSec ?? 0.219).toFixed(3)}초`,
          `- 글로벌 고객 DB: 총 ${liveContext.customerCount ?? 100}명 (${liveContext.countryCount ?? 16}개국, ERC-3643 인증 ${liveContext.verifiedCustomerCount ?? 79}명, 고객 SRET TVL $${(liveContext.totalCustomerSretUsd ?? 0).toLocaleString('en-US')})`,
          `- AI-FDS 누적 처리: 정상 ${liveContext.fdsStats?.normalCount ?? 1248}건 / 소액 Fallback 우회 ${liveContext.fdsStats?.fallbackCount ?? 6}건 / 고액 Fail-Closed 차단 ${liveContext.fdsStats?.blockedCount ?? 2}건 (평균 위험점수 ${liveContext.fdsStats?.avgScore ?? 13.8}점)`,
          `- SOLARTI 바이백·소각 현황: 누적 Visa 수수료 $${(liveContext.cumulativeFeeUsd ?? 18420.5).toFixed(2)} / 바이백 대기액 $${(liveContext.pendingBuybackUsd ?? 642.8).toFixed(2)} / 누적 영구 소각 ${(liveContext.cumulativeBurnedSolarti ?? 142857.14).toLocaleString('en-US')} SOLARTI`,
          `- 3자 원장 대사 서킷 브레이커 상태: ${liveContext.circuitBreakerActive ? '경보 발동 중(발행·출금 정지)' : '오차 $0.00 정상 가동'}`,
          `- 4-Zone 12-Node NOC 관제 현황: 규모 모드 ${liveContext.nocScaleLabel ?? '1억 명'} / KCAT·WAF 누적 침입 차단 ${(liveContext.nocDdosBlockedCount ?? 128492).toLocaleString('en-US')}건 / 9대 심층 방어 활성 ${liveContext.nocHardeningActiveCount ?? 9}/9 / 어드민 2인 교차 승인(Four-Eyes): ${liveContext.nocFourEyesVerified ? '2/2 FIDO2 검증 완료' : '잠금(2인 서명 대기)'} / 최근 카오스 레드팀 감사 ${liveContext.nocLastChaosAuditAt ?? '09:12:04'}`,
        ].join('\n')
      : '';

  const defenseSpec = buildDefenseArchitectureSpec(lang);

  const outlineKo =
    docType === 'whitepaper'
      ? `다음 목차로 작성해줘:
1. Executive Summary (비전 및 핵심 문제 해결)
2. 핵심 특허 기술 아키텍처 (KCAT Zero-IP OT-OCN, 5단계 1초 결제 파이프라인 밀리초 예산 표)
3. 4-Zone 12-Node 글로벌 NOC 인프라 설계 (10만/100만/1억 명 오토스케일 · 3계층 금융 DB · 유저당 월 DB 원가 6.2원)
4. 동적 부동산 RWA(SRET) 부분 유동화 및 배당 권리 보존 메커니즘
5. 9대 심층 방어(Defense-in-Depth) 보안 보강 아키텍처 (5대 외부 공격 방어 DEF-01~05 및 4대 기관 거버넌스 보강 GOV-06~09 전체 표 및 기술 상세)
6. 유동성(24h AMM·CEX MM·MEV 방어) 및 SOLARTI 자동 바이백·소각 토크노믹스
7. 글로벌 확장 전략, 규제 준수(ERC-3643·ZK PoR·GDPR) 및 IR 핵심 KPI 요약`
      : docType === 'manual'
        ? `다음 목차로 실무 사용설명서를 작성해줘:
1. 플랫폼 개요 및 상단 글로벌 컨트롤(4대 탭, KO/EN 전환, IR 리포트, 알림 센터, 데모 초기화, 6단계 투자자 투어)
2. [탭 1] B2C 모바일 앱 사용 가이드 (패스키·Visa 디지털 카드, 거래·ZK 영수증 보관함, RWA 마켓·Zero-Touch 토글·월별 임대 배당 시뮬레이터, Visa 1초 결제 시뮬레이터 및 NOC 실시간 패킷 점프)
3. [탭 2-A/B] B2B·기관·어드민 운영 매뉴얼 (3자 대사 & 1원 서킷 브레이커, 3-of-5 멀티시그, 온체인 배치 정산, Async Audit, AMM 슬리피지 견적 및 SOLARTI 수동 소각)
4. [탭 2-C] 글로벌 통합 관제(NOC) & 9대 심층 방어 운영 매뉴얼 (규모 전환, 5대 시나리오 시뮬레이션, 12개 노드 인스펙터, 어드민 2인 교차 승인 Four-Eyes FIDO2, 정기 카오스 레드팀 점검)
5. [탭 3 & 탭 4] 실시간 통합 모니터링 & 100명 글로벌 고객 DB 관리자 가이드 (헬스체크, 검색·필터·CSV, KYC 승인·동결, B2C 계정 실시간 전환)
6. 장애·침해·비상 상황 대응 SOP (DDoS/오라클 급변/MEV 탐지 시, 서킷 브레이커 발동 시, AI-FDS 지연·STIP 전환 시, 2인 교차 승인 복구 절차)`
        : `다음 목차로 공식 백서와 플랫폼 사용설명서를 통합 작성해줘:
1. Executive Summary — Global Solartique 플랫폼 비전 및 핵심 가치
2. 특허 아키텍처 백서 — KCAT Zero-IP(OT-OCN) & 5단계 1,000ms 결제 파이프라인 (단계별 ms 표 포함)
3. 4-Zone 12-Node 글로벌 NOC 아키텍처 & 9대 심층 방어(Defense-in-Depth) 보안 체계 (DEF-01~05 외부 공격 방어 + GOV-06~09 기관 보강 레이어 매트릭스 표 포함)
4. 동적 RWA(SRET) 담보 유동화 · ZK-Compliance · 유동성(AMM/MEV 방어) 및 SOLARTI 자동 소각 토크노믹스
5. [사용설명서 Part 1] B2C 모바일 앱 & 실시간 파이프라인 모니터 조작 가이드 (카드·ZK 영수증, RWA 마켓·배당 시뮬레이터, 1초 결제 → NOC 실시간 추적 연동)
6. [사용설명서 Part 2] B2B 어드민 · 글로벌 NOC(5대 시나리오 & Four-Eyes 2인 교차 승인 & 카오스 레드팀) · 실시간 모니터링 · 100명 고객 DB 운영 매뉴얼
7. 비상 대응 SOP 및 투자자 IR 데모 시연 스크립트 (6단계 투어 & IR 요약 리포트 활용법)`;

  const outlineEn =
    docType === 'whitepaper'
      ? `Follow this structure:
1. Executive Summary
2. Core Patent Architecture (KCAT Zero-IP OT-OCN & 5-Step <1,000ms Pipeline Table)
3. 4-Zone 12-Node Global NOC Infrastructure (100K/1M/100M Autoscale · 3-Tier Financial DB · 6.2 KRW/user/month)
4. Dynamic Real Estate RWA (SRET) Partial Liquidation & Dividend Preservation
5. 9-Layer Defense-in-Depth Security Architecture (Complete Matrix & Controls for DEF-01~05 & GOV-06~09)
6. 24/7 Multi-Swap AMM, MEV Protection, Tier-1 CEX MM & SOLARTI Buyback-and-Burn Tokenomics
7. Global Regulatory Posture (ERC-3643, ZK PoR, GDPR Envelope KMS) & Executive KPI Summary`
      : docType === 'manual'
        ? `Follow this structure:
1. Platform Overview & Top Controls (4 Tabs, KO/EN, IR Brief, Alert Center, Demo Reset, 6-Step Tour)
2. Tab 1: B2C Mobile App Guide (Passkey, Visa Digital Card, ZK Receipt Archive, SRET Market, Monthly Yield Simulator, 1-Sec Checkout & Live NOC Packet Jump)
3. Tab 2 (Security & Liquidity): B2B Institutional Admin Manual (3-Party Reconciliation & $0.01 Circuit Breaker, 3-of-5 Multisig, Batch Settlement, Async Audit, AMM & SOLARTI Burn)
4. Tab 2 (NOC): 4-Zone 12-Node Global NOC & 9-Layer Security Hardening Manual (Scale Switch, 5 Interactive Scenarios, 12-Node Inspector, Admin Four-Eyes FIDO2 Simulator, Chaos Red-Team Audit)
5. Tabs 3 & 4: Real-Time Monitoring & 100-Account Global Customer DB Admin Guide
6. Incident Response & Emergency SOP (DDoS, Oracle Surge, MEV Revert, STIP Fail-Closed, Four-Eyes Recovery)`
        : `Follow this comprehensive combined Whitepaper & User Manual structure:
1. Executive Summary — Global Solartique Vision & Value Proposition
2. Technical Whitepaper — KCAT Zero-IP (OT-OCN) & 5-Step <1,000ms Pipeline (with latency budget table)
3. 4-Zone 12-Node Global NOC & 9-Layer Defense-in-Depth Security Hardening (Full Matrix for DEF-01~05 & GOV-06~09)
4. Dynamic RWA (SRET) Liquidation, Dual-View ZK-Compliance, MEV-Protected AMM & SOLARTI Auto-Burn Tokenomics
5. User Manual Part 1 — B2C Mobile App (Visa Card, ZK Archive, RWA Market, 1-Sec Checkout & NOC Packet Jump)
6. User Manual Part 2 — B2B Admin, Global NOC (5 Scenarios, Four-Eyes FIDO2, Chaos Red-Team), Live Monitoring & 100-Account Customer DB
7. Incident Response SOP & Investor IR Presentation Playbook`;

  const focusNote = customFocus.trim()
    ? lang === 'ko'
      ? `\n[사용자 추가 강조 요청]\n${customFocus.trim()}`
      : `\n[Additional Focus Requested]\n${customFocus.trim()}`
    : '';

  return [
    lang === 'ko'
      ? 'Global Solartique 플랫폼의 공식 문서를 작성해 주세요.'
      : 'Please author the official Global Solartique platform document.',
    liveSection,
    defenseSpec,
    lang === 'ko' ? outlineKo : outlineEn,
    focusNote,
  ]
    .filter(Boolean)
    .join('\n\n');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // 서버 헬스체크 및 Gemini API 키 구성 여부 확인 엔드포인트
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, geminiConfigured: Boolean(process.env.GEMINI_API_KEY) });
  });

  // Server-side Gemini Streaming Whitepaper & User Manual Generator
  app.post('/api/whitepaper/generate', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY가 연결되어 있지 않습니다. AI Studio 우측 Settings > Secrets 패널에서 Gemini API 키가 설정되어 있는지 확인해 주세요.',
      });
      return;
    }

    const body = req.body as {
      docType?: DocType;
      lang?: 'ko' | 'en';
      includeLiveMetrics?: boolean;
      customFocus?: string;
      liveContext?: LiveContextPayload;
    };

    const docType: DocType =
      body.docType === 'whitepaper' || body.docType === 'manual' ? body.docType : 'full';
    const lang: 'ko' | 'en' = body.lang === 'en' ? 'en' : 'ko';
    const includeLiveMetrics = body.includeLiveMetrics !== false;
    const customFocus = typeof body.customFocus === 'string' ? body.customFocus.slice(0, 600) : '';

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    try {
      const stream = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: buildSystemInstruction(lang, docType),
        input: buildPrompt(lang, docType, includeLiveMetrics, customFocus, body.liveContext),
        generation_config: { thinking_level: 'low' },
        stream: true,
        store: false,
      });

      for await (const event of stream) {
        if (
          event.event_type === 'step.delta' &&
          event.delta &&
          event.delta.type === 'text' &&
          event.delta.text
        ) {
          res.write(`data: ${JSON.stringify({ text: event.delta.text })}\n\n`);
        }
      }

      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    } catch (err: unknown) {
      const rawMsg = err instanceof Error ? err.message : 'Unknown Gemini API error';
      const friendlyMsg =
        rawMsg.includes('API_KEY_INVALID') || rawMsg.includes('PERMISSION_DENIED') || rawMsg.includes('403')
          ? 'Gemini API 키 인증에 실패했습니다. AI Studio의 Settings > Secrets 패널에서 연결된 키를 확인해 주세요.'
          : rawMsg.includes('429') || rawMsg.includes('RESOURCE_EXHAUSTED')
            ? 'Gemini API 요청 한도에 도달했습니다. 잠시 후 다시 시도하거나 Settings > Secrets에서 유료 등급 키를 확인해 주세요.'
            : `Gemini 백서 생성 중 오류가 발생했습니다: ${rawMsg}`;

      res.write(`data: ${JSON.stringify({ error: friendlyMsg })}\n\n`);
      res.end();
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Global Solartique server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
