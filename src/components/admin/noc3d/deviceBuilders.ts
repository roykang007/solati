/**
 * ============================================================================
 * Global Solartique — 4-Zone 12-Node 프로시저럴 3D 하드웨어/소프트웨어 디바이스 빌더
 * ============================================================================
 * [설계 원칙]
 * - 12개 인프라 노드를 단순 박스가 아닌, 실제 장비(HW 어플라이언스·GPU 추론 서버·HSM 금고·
 *   POS 단말) 및 소프트웨어 클러스터(K8s 오토스케일 파드·Redis 메모리 디스크·CockroachDB
 *   분산 클러스터·L2 블록체인 노드)의 실루엣을 반영한 5~12개 복합 파츠 THREE.Group으로 조립합니다.
 * - 인접 파츠 간 PBR roughness/metalness 대비(>= 0.25)를 부여하고, 모든 디바이스의 피벗을
 *   하단 중앙(y = 0)에 정렬해 각 Zone 데크 위에 정확히 안착시킵니다.
 * - 외부 텍스처(PNG/GLB) 의존 없이 HTML5 2D Canvas로 고해상도 OLED 패널 및 네임플레이트를
 *   프로시저럴 생성(SRGBColorSpace + maxAnisotropy)합니다.
 */
import * as THREE from 'three';
import type { NocNodeId } from '../../../data/nocTopology';

export type DeviceKind = 'HW' | 'SW' | 'HW+SW';

export interface Device3DMeta {
  id: NocNodeId;
  kind: DeviceKind;
  kindLabel: string;
  deviceFormFactor: string;
  zone: 1 | 2 | 3 | 4;
  /** 3D 월드 기준 좌표 (X: 좌-중-우, Z: Zone 1 -> Zone 4 깊이) */
  position: [number, number, number];
  accentHex: number;
}

/** 4-Zone 12-Node 3D 공간 좌표 및 HW/SW 디바이스 유형 메타데이터 */
export const DEVICE_3D_META: Record<NocNodeId, Device3DMeta> = {
  'pos-app': {
    id: 'pos-app',
    kind: 'HW',
    kindLabel: 'HW 단말',
    deviceFormFactor: '모바일 패스키 · NFC Visa POS 터미널',
    zone: 1,
    position: [-6.4, 0, -6.9],
    accentHex: 0x6366f1,
  },
  'waf-ddos': {
    id: 'waf-ddos',
    kind: 'HW',
    kindLabel: 'HW 어플라이언스',
    deviceFormFactor: '2U 엣지 L7 WAF · 육각 에너지 방화벽',
    zone: 1,
    position: [0, 0, -6.9],
    accentHex: 0x6366f1,
  },
  'kcat-gw': {
    id: 'kcat-gw',
    kind: 'HW',
    kindLabel: 'HW 특허 코어',
    deviceFormFactor: 'KCAT Zero-IP 옥타곤 광학 보안 어플라이언스',
    zone: 1,
    position: [6.4, 0, -6.9],
    accentHex: 0x6366f1,
  },
  'api-gw': {
    id: 'api-gw',
    kind: 'SW',
    kindLabel: 'SW 라우터',
    deviceFormFactor: 'Envoy Anycast 글로벌 로드밸런서 섀시',
    zone: 2,
    position: [-6.4, 0, -2.3],
    accentHex: 0x8b5cf6,
  },
  'visa-engine': {
    id: 'visa-engine',
    kind: 'SW',
    kindLabel: 'SW K8s 클러스터',
    deviceFormFactor: 'K8s 오토스케일 컨테이너 파드 랙 (×2.4 확장)',
    zone: 2,
    position: [0, 0, -2.3],
    accentHex: 0x8b5cf6,
  },
  'ai-fds': {
    id: 'ai-fds',
    kind: 'HW+SW',
    kindLabel: 'HW+SW GPU',
    deviceFormFactor: 'AI-FDS GPU 추론 섀시 · 뉴럴 코어 노드',
    zone: 2,
    position: [6.4, 0, -2.3],
    accentHex: 0x8b5cf6,
  },
  redis: {
    id: 'redis',
    kind: 'SW',
    kindLabel: 'SW 인메모리',
    deviceFormFactor: 'Redis L1 초고속 광학 메모리 스택 (0.01s)',
    zone: 3,
    position: [-6.4, 0, 2.3],
    accentHex: 0x10b981,
  },
  cockroach: {
    id: 'cockroach',
    kind: 'SW',
    kindLabel: 'SW 분산 DB',
    deviceFormFactor: 'CockroachDB 3-리전 ACID 분산 드럼 클러스터',
    zone: 3,
    position: [0, 0, 2.3],
    accentHex: 0x10b981,
  },
  clickhouse: {
    id: 'clickhouse',
    kind: 'HW+SW',
    kindLabel: 'HW+SW WORM',
    deviceFormFactor: 'ClickHouse 불변 WORM 스토리지 모놀리스',
    zone: 3,
    position: [6.4, 0, 2.3],
    accentHex: 0x10b981,
  },
  'visa-bin': {
    id: 'visa-bin',
    kind: 'HW+SW',
    kindLabel: 'HW+SW 전용선',
    deviceFormFactor: 'Visa 글로벌 ISO 8583 궤도 게이트웨이',
    zone: 4,
    position: [-6.4, 0, 6.9],
    accentHex: 0xf59e0b,
  },
  'mpc-hsm': {
    id: 'mpc-hsm',
    kind: 'HW',
    kindLabel: 'HW 물리 금고',
    deviceFormFactor: 'FIPS 140-3 MPC·HSM 물리 격리 금고 (3-of-5)',
    zone: 4,
    position: [0, 0, 6.9],
    accentHex: 0xf59e0b,
  },
  'l2-rpc': {
    id: 'l2-rpc',
    kind: 'SW',
    kindLabel: 'SW 온체인 노드',
    deviceFormFactor: 'L2 스마트 컨트랙트 블록체인 스택 & MEV 실드',
    zone: 4,
    position: [6.4, 0, 6.9],
    accentHex: 0xf59e0b,
  },
};

export interface BuiltDeviceHandle {
  id: NocNodeId;
  root: THREE.Group;
  hitProxy: THREE.Mesh;
  statusRingMat: THREE.MeshBasicMaterial;
  accentLightMat: THREE.MeshStandardMaterial;
  /** 애니메이션 틱에서 회전/부유/스케일링할 동적 파츠 레퍼런스 */
  spinners: { obj: THREE.Object3D; axis: 'x' | 'y' | 'z'; speed: number }[];
  floaters: { obj: THREE.Object3D; baseY: number; amp: number; freq: number; phase: number }[];
  autoscalePods?: THREE.Object3D[];
  shieldBarrier?: THREE.Mesh;
}

/** 공유 PBR 재질 팔레트 (GPU 드로우콜·메모리 최적화 및 일관된 하이엔드 메탈/글래스 질감) */
export interface SharedMaterials {
  darkChassis: THREE.MeshStandardMaterial;
  titaniumBrushed: THREE.MeshStandardMaterial;
  matteSlate: THREE.MeshStandardMaterial;
  copperSink: THREE.MeshStandardMaterial;
  goldTrim: THREE.MeshStandardMaterial;
  glassEnclosure: THREE.MeshPhysicalMaterial;
  dispose: () => void;
}

export function createSharedMaterials(isSoftwareGl: boolean): SharedMaterials {
  const darkChassis = new THREE.MeshStandardMaterial({
    color: 0x161f33,
    roughness: 0.42,
    metalness: 0.78,
  });
  const titaniumBrushed = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.22,
    metalness: 0.88,
  });
  const matteSlate = new THREE.MeshStandardMaterial({
    color: 0x263249,
    roughness: 0.72,
    metalness: 0.25,
  });
  const copperSink = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.28,
    metalness: 0.9,
  });
  const goldTrim = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.18,
    metalness: 0.92,
  });
  const glassEnclosure = new THREE.MeshPhysicalMaterial({
    color: 0xe0e7ff,
    roughness: 0.08,
    metalness: 0.05,
    transmission: isSoftwareGl ? 0 : 0.78,
    transparent: true,
    opacity: isSoftwareGl ? 0.28 : 0.92,
    ior: 1.48,
    thickness: 0.35,
    clearcoat: 1.0,
    depthWrite: false,
  });

  return {
    darkChassis,
    titaniumBrushed,
    matteSlate,
    copperSink,
    goldTrim,
    glassEnclosure,
    dispose: () => {
      darkChassis.dispose();
      titaniumBrushed.dispose();
      matteSlate.dispose();
      copperSink.dispose();
      goldTrim.dispose();
      glassEnclosure.dispose();
    },
  };
}

/**
 * 프로시저럴 2D Canvas로 디바이스 앞면 바닥 명판(번호 + 이름 + HW/SW 배지)을 생성합니다.
 * SRGBColorSpace와 최대 이방성 필터링으로 낮은 시야각에서도 글자가 선명하게 유지됩니다.
 */
function createPlaqueTexture(
  indexLabel: string,
  name: string,
  kind: DeviceKind,
  accentHex: number,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 136;
  const ctx = canvas.getContext('2d')!;

  const hexStr = `#${accentHex.toString(16).padStart(6, '0')}`;

  // 다크 슬레이트 유리 명판 배경
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.roundRect(4, 4, 504, 128, 22);
  ctx.fill();

  // 테두리
  ctx.strokeStyle = hexStr;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(6, 6, 500, 124, 20);
  ctx.stroke();

  // 좌측 HW / SW 구분 뱃지 영역
  const badgeColor = kind === 'HW' ? '#4F46E5' : kind === 'SW' ? '#059669' : '#7C3AED';
  ctx.fillStyle = badgeColor;
  ctx.beginPath();
  ctx.roundRect(22, 22, 108, 40, 10);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(kind, 76, 43);

  // 우측 번호 배지
  ctx.fillStyle = '#94A3B8';
  ctx.font = '700 24px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(indexLabel, 488, 43);

  // 메인 디바이스 명칭
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 32px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(name, 24, 98);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * 프로시저럴 2D Canvas로 POS/서버 앞면 OLED 디스플레이 텍스처를 생성합니다.
 */
function createScreenTexture(
  line1: string,
  line2: string,
  accentHex: number,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;
  const hexStr = `#${accentHex.toString(16).padStart(6, '0')}`;

  ctx.fillStyle = '#070D19';
  ctx.fillRect(0, 0, 256, 160);

  // 미세 스캔라인
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  for (let y = 0; y < 160; y += 8) {
    ctx.fillRect(0, y, 256, 2);
  }

  ctx.fillStyle = hexStr;
  ctx.fillRect(14, 14, 228, 6);

  ctx.fillStyle = '#E2E8F0';
  ctx.font = '700 28px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(line1, 128, 74);

  ctx.fillStyle = hexStr;
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillText(line2, 128, 122);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * 각 노드의 실제 HW/SW 역할에 맞는 복합 3D 가상 디바이스 모델을 생성합니다.
 */
export function buildDeviceModel(
  id: NocNodeId,
  indexLabel: string,
  name: string,
  shared: SharedMaterials,
  maxAnisotropy: number,
): BuiltDeviceHandle {
  const meta = DEVICE_3D_META[id];
  const root = new THREE.Group();
  root.name = `device-${id}`;

  const spinners: BuiltDeviceHandle['spinners'] = [];
  const floaters: BuiltDeviceHandle['floaters'] = [];
  let autoscalePods: THREE.Object3D[] | undefined;
  let shieldBarrier: THREE.Mesh | undefined;

  // 디바이스별 동적 발광 재질 (선택·경보·방어 시 실시간 색상/강도 제어)
  const accentLightMat = new THREE.MeshStandardMaterial({
    color: meta.accentHex,
    emissive: new THREE.Color(meta.accentHex),
    emissiveIntensity: 1.35,
    roughness: 0.25,
    metalness: 0.3,
  });

  // 1) 공통 저프로파일 하이테크 장비 받침대(Plinth) + 상태 발광 링 (y = 0 바닥 밀착)
  const basePlate = new THREE.Mesh(
    new THREE.CylinderGeometry(1.42, 1.52, 0.14, 8),
    shared.matteSlate,
  );
  basePlate.position.y = 0.07;
  basePlate.receiveShadow = true;
  basePlate.castShadow = true;
  root.add(basePlate);

  const statusRingMat = new THREE.MeshBasicMaterial({
    color: meta.accentHex,
    transparent: true,
    opacity: 0.85,
  });
  const statusRing = new THREE.Mesh(new THREE.RingGeometry(1.48, 1.62, 32), statusRingMat);
  statusRing.rotation.x = -Math.PI / 2;
  statusRing.position.y = 0.025;
  root.add(statusRing);

  // 2) 전면 바닥 명판 (번호 + HW/SW 구분 + 한글 노드명)
  const plaqueTex = createPlaqueTexture(indexLabel, name, meta.kind, meta.accentHex, maxAnisotropy);
  const plaqueMat = new THREE.MeshBasicMaterial({ map: plaqueTex });
  const plaque = new THREE.Mesh(new THREE.PlaneGeometry(2.75, 0.73), plaqueMat);
  plaque.position.set(0, 0.42, 1.88);
  plaque.rotation.x = -0.52;
  root.add(plaque);

  // 장비 본체 컨테이너 (받침대 y=0.14 위에 배치)
  const body = new THREE.Group();
  body.position.y = 0.14;
  root.add(body);

  // ============================================================================
  // 12개 노드별 전용 3D HW / SW 가상 디바이스 모델링
  // ============================================================================
  switch (id) {
    case 'pos-app': {
      // ① 글로벌 앱·Visa POS: 무선 도킹 크래들 + 경사진 스마트폰 + Visa NFC POS 리더기
      const dock = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.16, 1.2), shared.darkChassis);
      dock.position.y = 0.08;
      dock.castShadow = true;
      body.add(dock);

      // 스마트폰 본체 (좌측)
      const phoneGroup = new THREE.Group();
      phoneGroup.position.set(-0.46, 0.72, 0);
      phoneGroup.rotation.x = -0.22;
      phoneGroup.rotation.y = 0.18;
      const phoneFrame = new THREE.Mesh(
        new THREE.BoxGeometry(0.66, 1.22, 0.09),
        shared.titaniumBrushed,
      );
      phoneFrame.castShadow = true;
      phoneGroup.add(phoneFrame);

      const phoneScreenTex = createScreenTexture('VISA 1s', 'PASSKEY', 0x6366f1, maxAnisotropy);
      const phoneScreen = new THREE.Mesh(
        new THREE.PlaneGeometry(0.58, 1.08),
        new THREE.MeshBasicMaterial({ map: phoneScreenTex }),
      );
      phoneScreen.position.z = 0.048;
      phoneGroup.add(phoneScreen);
      body.add(phoneGroup);

      // Visa NFC POS 단말기 (우측)
      const posBody = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.56, 0.85), shared.darkChassis);
      posBody.position.set(0.46, 0.36, 0.05);
      posBody.rotation.x = 0.25;
      posBody.castShadow = true;
      body.add(posBody);

      const nfcPad = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.04, 0.36), accentLightMat);
      nfcPad.position.set(0.46, 0.66, -0.05);
      nfcPad.rotation.x = 0.25;
      body.add(nfcPad);

      // 상단 부유 NFC 무선 결제 웨이브 링
      const nfcWave = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.028, 12, 32), accentLightMat);
      nfcWave.position.set(0.15, 1.48, 0);
      nfcWave.rotation.x = Math.PI / 2;
      body.add(nfcWave);
      floaters.push({ obj: nfcWave, baseY: 1.48, amp: 0.08, freq: 2.2, phase: 0 });
      break;
    }

    case 'waf-ddos': {
      // ② WAF·DDoS 방화벽: 2U 보안 어플라이언스 랙 + 전면 육각 에너지 방패 배리어
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.86, 1.35), shared.darkChassis);
      chassis.position.y = 0.43;
      chassis.castShadow = true;
      body.add(chassis);

      // 브러시드 티타늄 전면 베젤 & 양쪽 랙 핸들
      const bezel = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.14, 0.1), shared.titaniumBrushed);
      bezel.position.set(0, 0.78, 0.65);
      body.add(bezel);
      for (const sx of [-0.92, 0.92]) {
        const handle = new THREE.Mesh(
          new THREE.BoxGeometry(0.08, 0.58, 0.18),
          shared.titaniumBrushed,
        );
        handle.position.set(sx, 0.43, 0.72);
        body.add(handle);
      }

      // 4개 광포트 LED 슬롯
      for (let i = 0; i < 4; i++) {
        const led = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.06), accentLightMat);
        led.position.set(-0.54 + i * 0.36, 0.45, 0.68);
        body.add(led);
      }

      // 상단 육각 에너지 방화벽 실드
      const shieldGeo = new THREE.CylinderGeometry(0.86, 0.86, 0.08, 6);
      const shieldMat = new THREE.MeshPhysicalMaterial({
        color: 0x818cf8,
        emissive: new THREE.Color(0x4f46e5),
        emissiveIntensity: 0.55,
        roughness: 0.12,
        metalness: 0.2,
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
      });
      const shield = new THREE.Mesh(shieldGeo, shieldMat);
      shield.position.set(0, 1.48, 0.1);
      shield.rotation.x = Math.PI / 2;
      body.add(shield);
      shieldBarrier = shield;
      floaters.push({ obj: shield, baseY: 1.48, amp: 0.07, freq: 1.8, phase: 0.7 });
      break;
    }

    case 'kcat-gw': {
      // ③ KCAT Zero-IP GW (특허 핵심 HW 어플라이언스): 옥타곤 티타늄 금고 + 이중 광학 암호화 링
      const coreBase = new THREE.Mesh(
        new THREE.CylinderGeometry(0.95, 1.12, 0.62, 8),
        shared.darkChassis,
      );
      coreBase.position.y = 0.31;
      coreBase.castShadow = true;
      body.add(coreBase);

      // 8방향 히트싱크 방열 핀
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2;
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.54, 0.24), shared.titaniumBrushed);
        fin.position.set(Math.cos(angle) * 0.96, 0.32, Math.sin(angle) * 0.96);
        fin.rotation.y = -angle;
        body.add(fin);
      }

      // 중앙 다크 크리스탈 광학 코어 돔
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.54, 24, 24), shared.glassEnclosure);
      dome.position.y = 1.05;
      body.add(dome);

      const innerCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), accentLightMat);
      innerCore.position.y = 1.05;
      body.add(innerCore);
      spinners.push({ obj: innerCore, axis: 'y', speed: 1.4 });

      // 이중 회전 Zero-IP 광학 암호화 링 (골드 + 인디고)
      const ringA = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.036, 12, 36), shared.goldTrim);
      ringA.position.y = 1.05;
      ringA.rotation.x = 0.72;
      body.add(ringA);
      spinners.push({ obj: ringA, axis: 'z', speed: 0.9 });

      const ringB = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.028, 12, 36), accentLightMat);
      ringB.position.y = 1.05;
      ringB.rotation.x = -0.62;
      ringB.rotation.y = 0.4;
      body.add(ringB);
      spinners.push({ obj: ringB, axis: 'y', speed: -0.75 });
      break;
    }

    case 'api-gw': {
      // ④ API GW·글로벌 LB: Anycast 코어 라우터 + 3중 지향성 안테나 + Envoy 트래픽 링
      const routerBody = new THREE.Mesh(
        new THREE.BoxGeometry(1.85, 0.56, 1.3),
        shared.darkChassis,
      );
      routerBody.position.y = 0.28;
      routerBody.castShadow = true;
      body.add(routerBody);

      const topPlate = new THREE.Mesh(
        new THREE.BoxGeometry(1.65, 0.08, 1.1),
        shared.titaniumBrushed,
      );
      topPlate.position.y = 0.6;
      body.add(topPlate);

      // 3중 Anycast 방향성 안테나
      for (const ax of [-0.62, 0, 0.62]) {
        const mast = new THREE.Mesh(
          new THREE.CylinderGeometry(0.035, 0.05, 0.95, 12),
          shared.titaniumBrushed,
        );
        mast.position.set(ax, 1.05, -0.32);
        body.add(mast);

        const tip = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 12), accentLightMat);
        tip.position.set(ax, 1.56, -0.32);
        body.add(tip);
      }

      // 전면 트래픽 분산 바
      const frontBar = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.1, 0.06), accentLightMat);
      frontBar.position.set(0, 0.3, 0.66);
      body.add(frontBar);

      // 부유 Envoy 라우팅 링
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.03, 12, 32), accentLightMat);
      halo.position.set(0, 1.22, 0.12);
      halo.rotation.x = Math.PI / 2;
      body.add(halo);
      spinners.push({ obj: halo, axis: 'z', speed: 1.1 });
      break;
    }

    case 'visa-engine': {
      // ⑤ Visa 1초·RWA 엔진: K8s 컨테이너 파드 타워 (오토스케일 ×2.4 시 상단 확장 파드 동적 부상!)
      const rackFrame = new THREE.Mesh(
        new THREE.BoxGeometry(1.68, 1.38, 1.36),
        shared.glassEnclosure,
      );
      rackFrame.position.y = 0.72;
      body.add(rackFrame);

      // 4개 모서리 티타늄 랙 기둥
      for (const sx of [-0.82, 0.82]) {
        for (const sz of [-0.66, 0.66]) {
          const post = new THREE.Mesh(
            new THREE.CylinderGeometry(0.045, 0.045, 1.44, 10),
            shared.titaniumBrushed,
          );
          post.position.set(sx, 0.72, sz);
          body.add(post);
        }
      }

      // 기본 3단 K8s 서버 블레이드
      for (let i = 0; i < 3; i++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.26, 1.14), shared.darkChassis);
        blade.position.y = 0.26 + i * 0.38;
        blade.castShadow = true;
        body.add(blade);

        const strip = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.055, 0.04), accentLightMat);
        strip.position.set(0, 0.26 + i * 0.38, 0.58);
        body.add(strip);
      }

      // 오토스케일 ×2.4 시 위로 확장 전개되는 추가 K8s 파드 2기
      autoscalePods = [];
      for (let k = 0; k < 2; k++) {
        const podGroup = new THREE.Group();
        const podBox = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.24, 1.04), shared.matteSlate);
        const podGlow = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.06, 0.05), accentLightMat);
        podGlow.position.z = 0.53;
        podGroup.add(podBox, podGlow);
        podGroup.position.y = 1.24; // 평상시 랙 상단에 수납, 오토스케일 시 1.68 / 2.02로 확장
        podGroup.scale.setScalar(0.01);
        body.add(podGroup);
        autoscalePods.push(podGroup);
      }
      break;
    }

    case 'ai-fds': {
      // ⑥ AI-FDS 이상거래 탐지: NVIDIA DGX 스타일 GPU 추론 섀시 + 구리 히트싱크 + 부유 뉴럴 코어
      const gpuBase = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.72, 1.44), shared.darkChassis);
      gpuBase.position.y = 0.36;
      gpuBase.castShadow = true;
      body.add(gpuBase);

      // 4개 구리 GPU 히트싱크 모듈
      for (let i = 0; i < 4; i++) {
        const sink = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 1.12), shared.copperSink);
        sink.position.set(-0.62 + i * 0.41, 0.82, 0);
        sink.castShadow = true;
        body.add(sink);
      }

      // 전면 듀얼 냉각 팬 로터
      for (const fx of [-0.46, 0.46]) {
        const fanRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.24, 0.035, 10, 24),
          shared.titaniumBrushed,
        );
        fanRing.position.set(fx, 0.36, 0.73);
        body.add(fanRing);

        const fanRotor = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 0.03), accentLightMat);
        fanRotor.position.set(fx, 0.36, 0.74);
        body.add(fanRotor);
        spinners.push({ obj: fanRotor, axis: 'z', speed: 4.5 });
      }

      // 상단 부유 뉴럴 네트워크 아이코사헤드론 코어
      const neuralCore = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.42, 0),
        new THREE.MeshStandardMaterial({
          color: 0xa78bfa,
          emissive: new THREE.Color(0x8b5cf6),
          emissiveIntensity: 1.1,
          wireframe: true,
        }),
      );
      neuralCore.position.y = 1.56;
      body.add(neuralCore);
      spinners.push({ obj: neuralCore, axis: 'y', speed: 1.2 });
      floaters.push({ obj: neuralCore, baseY: 1.56, amp: 0.09, freq: 2.0, phase: 1.2 });
      break;
    }

    case 'redis': {
      // ⑦ Redis Enterprise L1 (0.01s): 초고속 적층 광학 인메모리 디스크 스택
      const spindle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.24, 1.56, 16),
        shared.titaniumBrushed,
      );
      spindle.position.y = 0.78;
      body.add(spindle);

      // 4단 초고속 메모리 플래터 + 에메랄드 발광 링
      for (let i = 0; i < 4; i++) {
        const y = 0.28 + i * 0.34;
        const platter = new THREE.Mesh(
          new THREE.CylinderGeometry(0.92 - i * 0.06, 0.96 - i * 0.06, 0.14, 24),
          shared.darkChassis,
        );
        platter.position.y = y;
        platter.castShadow = true;
        body.add(platter);

        const edgeGlow = new THREE.Mesh(
          new THREE.TorusGeometry(0.95 - i * 0.06, 0.026, 10, 32),
          accentLightMat,
        );
        edgeGlow.position.y = y;
        edgeGlow.rotation.x = Math.PI / 2;
        body.add(edgeGlow);
        spinners.push({ obj: platter, axis: 'y', speed: (i % 2 === 0 ? 1 : -1) * (1.2 + i * 0.2) });
      }
      break;
    }

    case 'cockroach': {
      // ⑧ CockroachDB L2: 3개 대륙 리전 ACID 드럼이 중앙 Raft 락 코어로 연결된 분산 클러스터
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 1.05, 6), accentLightMat);
      hub.position.y = 0.54;
      body.add(hub);

      for (let i = 0; i < 3; i++) {
        const angle = (i / 3) * Math.PI * 2 - Math.PI / 2;
        const cx = Math.cos(angle) * 0.82;
        const cz = Math.sin(angle) * 0.82;

        const drum = new THREE.Mesh(
          new THREE.CylinderGeometry(0.42, 0.44, 1.24, 20),
          shared.darkChassis,
        );
        drum.position.set(cx, 0.62, cz);
        drum.castShadow = true;
        body.add(drum);

        const cap = new THREE.Mesh(
          new THREE.CylinderGeometry(0.38, 0.42, 0.1, 20),
          shared.titaniumBrushed,
        );
        cap.position.set(cx, 1.26, cz);
        body.add(cap);

        const band = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.025, 8, 24), accentLightMat);
        band.position.set(cx, 0.72, cz);
        band.rotation.x = Math.PI / 2;
        body.add(band);

        // 중앙 Raft 합의 브릿지 바
        const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.08, 0.08), accentLightMat);
        bridge.position.set(cx * 0.5, 0.68, cz * 0.5);
        bridge.rotation.y = -angle;
        body.add(bridge);
      }
      break;
    }

    case 'clickhouse': {
      // ⑨ ClickHouse·WORM L3: 6단 불변 감사 스토리지 모놀리스 + 상단 WORM 봉인 링
      const tower = new THREE.Mesh(new THREE.BoxGeometry(1.48, 1.66, 1.26), shared.darkChassis);
      tower.position.y = 0.83;
      tower.castShadow = true;
      body.add(tower);

      // 6개 브러시드 알루미늄 NVMe/WORM 드라이브 베이
      for (let i = 0; i < 6; i++) {
        const bay = new THREE.Mesh(
          new THREE.BoxGeometry(1.26, 0.16, 0.08),
          shared.titaniumBrushed,
        );
        bay.position.set(0, 0.22 + i * 0.24, 0.64);
        body.add(bay);

        const led = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.09), accentLightMat);
        led.position.set(0.45, 0.22 + i * 0.24, 0.65);
        body.add(led);
      }

      // 상단 WORM 불변 봉인 골드 링
      const wormSeal = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.04, 12, 32), shared.goldTrim);
      wormSeal.position.y = 1.84;
      wormSeal.rotation.x = Math.PI / 2;
      body.add(wormSeal);
      floaters.push({ obj: wormSeal, baseY: 1.84, amp: 0.05, freq: 1.5, phase: 2.1 });
      break;
    }

    case 'visa-bin': {
      // ⑩ Visa 글로벌 BIN: 골드 트림 전용선 게이트웨이 + 회전 글로벌 ISO 8583 지구본
      const pedestal = new THREE.Mesh(
        new THREE.CylinderGeometry(0.82, 1.02, 0.56, 16),
        shared.darkChassis,
      );
      pedestal.position.y = 0.28;
      pedestal.castShadow = true;
      body.add(pedestal);

      const trim = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.04, 12, 32), shared.goldTrim);
      trim.position.y = 0.56;
      trim.rotation.x = Math.PI / 2;
      body.add(trim);

      const globe = new THREE.Mesh(
        new THREE.SphereGeometry(0.62, 18, 14),
        new THREE.MeshStandardMaterial({
          color: 0xfbbf24,
          emissive: new THREE.Color(0xd97706),
          emissiveIntensity: 0.85,
          wireframe: true,
        }),
      );
      globe.position.y = 1.32;
      body.add(globe);
      spinners.push({ obj: globe, axis: 'y', speed: 0.65 });

      const orbitRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.92, 0.032, 10, 36),
        shared.goldTrim,
      );
      orbitRing.position.y = 1.32;
      orbitRing.rotation.x = 1.15;
      body.add(orbitRing);
      spinners.push({ obj: orbitRing, axis: 'z', speed: 1.0 });
      break;
    }

    case 'mpc-hsm': {
      // ⑪ MPC·HSM 커스터디: FIPS 140-3 물리 격리 금고 + 회전 금고 다이얼 + 5개 멀티시그 샤드 LED
      const vaultBody = new THREE.Mesh(
        new THREE.BoxGeometry(1.66, 1.48, 1.42),
        shared.titaniumBrushed,
      );
      vaultBody.position.y = 0.74;
      vaultBody.castShadow = true;
      body.add(vaultBody);

      const innerDoor = new THREE.Mesh(
        new THREE.BoxGeometry(1.36, 1.18, 0.12),
        shared.darkChassis,
      );
      innerDoor.position.set(0, 0.74, 0.7);
      body.add(innerDoor);

      // 회전 금고 핸들 휠 (골드 스포크)
      const wheelGroup = new THREE.Group();
      wheelGroup.position.set(0, 0.74, 0.8);
      const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.045, 12, 28), shared.goldTrim);
      wheelGroup.add(wheelRim);
      for (let i = 0; i < 3; i++) {
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.05, 0.04), shared.goldTrim);
        spoke.rotation.z = (i * Math.PI) / 3;
        wheelGroup.add(spoke);
      }
      body.add(wheelGroup);
      spinners.push({ obj: wheelGroup, axis: 'z', speed: 0.45 });

      // 상단 3-of-5 키 샤드 상태 5구 LED
      for (let i = 0; i < 5; i++) {
        const shardLed = new THREE.Mesh(
          new THREE.CylinderGeometry(0.075, 0.075, 0.12, 12),
          i < 3 ? accentLightMat : shared.matteSlate,
        );
        shardLed.position.set(-0.56 + i * 0.28, 1.54, 0);
        body.add(shardLed);
      }
      break;
    }

    case 'l2-rpc': {
      // ⑫ L2 RPC·스마트 컨트랙트: 4단 블록체인 크리스탈 큐브 스택 + MEV 보호 오빗 가디언 링
      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 1.65, 12),
        accentLightMat,
      );
      pillar.position.y = 0.85;
      body.add(pillar);

      for (let i = 0; i < 4; i++) {
        const cube = new THREE.Mesh(
          new THREE.BoxGeometry(0.84, 0.28, 0.84),
          i % 2 === 0 ? shared.darkChassis : shared.titaniumBrushed,
        );
        cube.position.y = 0.26 + i * 0.4;
        cube.rotation.y = (i * Math.PI) / 8;
        cube.castShadow = true;
        body.add(cube);
        spinners.push({ obj: cube, axis: 'y', speed: (i % 2 === 0 ? 1 : -1) * 0.55 });
      }

      const mevRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.96, 0.036, 12, 36),
        shared.goldTrim,
      );
      mevRing.position.y = 1.02;
      mevRing.rotation.x = Math.PI / 2;
      body.add(mevRing);
      floaters.push({ obj: mevRing, baseY: 1.02, amp: 0.12, freq: 1.9, phase: 0.4 });
      break;
    }
  }

  // 3) 레이캐스트 전용 투명 히트 프록시 박스 (복잡한 다중 파츠 대신 단일 박스로 초고속 호버/클릭 인식)
  const hitProxy = new THREE.Mesh(
    new THREE.BoxGeometry(2.9, 2.35, 2.9),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitProxy.position.y = 1.15;
  hitProxy.userData.nodeId = id;
  root.add(hitProxy);

  root.position.set(...meta.position);

  return {
    id,
    root,
    hitProxy,
    statusRingMat,
    accentLightMat,
    spinners,
    floaters,
    autoscalePods,
    shieldBarrier,
  };
}
