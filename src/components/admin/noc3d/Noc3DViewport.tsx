/**
 * ============================================================================
 * Global Solartique — Three.js 기반 4-Zone 12-Node 3D 관제 뷰포트 (Digital Twin)
 * ============================================================================
 * [핵심 구현 아키텍처]
 * - WebGLRenderer + RoomEnvironment(PMREM) + 3점 스튜디오 조명 + FogExp2로
 *   하이엔드 데이터센터 관제실의 물리 기반(PBR) 금속·유리 질감을 구현합니다.
 * - 소프트웨어 WebGL(SwiftShader 등) 감지 가드를 통해 GPU/CPU 환경 모두에서
 *   동일한 3D 콘텐츠를 안정적으로 렌더링(afterDraw fenceSync 페이싱)합니다.
 * - 14개 데이터 경로를 3D 베지어/스플라인 광케이블 튜브(TubeGeometry)로 시각화하고,
 *   시나리오별(정상 / Visa 7단계 / DDoS 차단 / 오토스케일 ×2.4 / 오라클·분할·MEV 방어)
 *   3D 발광 패킷, 꼬리 궤적(Comet Tail), 차단 충격파 링(Shockwave)을 실시간 구동합니다.
 * - 카메라 프리셋(전체 조감 / 아이소메트릭 / 탑뷰 / 선택 포커스)과 계층 분리(Exploded View)를
 *   MathUtils.damp로 부드럽게 보간하며, 하단 접이식 컨트롤 독(H 단축키)으로 중앙 3D 시야를 100% 확보합니다.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  Activity,
  Camera,
  ChevronDown,
  ChevronUp,
  Layers,
  Lock,
  Pause,
  Play,
  RotateCw,
  ShieldAlert,
  TrendingUp,
  Zap,
} from 'lucide-react';
import {
  NOC_EDGES,
  NOC_NODES,
  NOC_ZONES,
  VISA_TRACE_STEPS,
  type NocEdgeSpec,
  type NocNodeId,
  type NocScenario,
} from '../../../data/nocTopology';
import {
  buildDeviceModel,
  createSharedMaterials,
  DEVICE_3D_META,
  type BuiltDeviceHandle,
} from './deviceBuilders';

export type CameraPreset = 'overview' | 'iso' | 'top' | 'focus';

interface Noc3DViewportProps {
  scenario: NocScenario;
  onScenarioChange: (scenario: NocScenario) => void;
  isPlaying: boolean;
  onTogglePlaying: () => void;
  selectedNodeId: NocNodeId;
  onSelectNode: (id: NocNodeId) => void;
  traceTriggerKey: number;
  activeTraceStep: number;
  onTraceStepChange: (stepIdx: number) => void;
  onDdosBlockedIncrement: (count: number) => void;
}

interface FlowConduit {
  edge: NocEdgeSpec;
  curve: THREE.CatmullRomCurve3;
  tubeMesh: THREE.Mesh;
  tubeMat: THREE.MeshStandardMaterial;
}

interface Packet3D {
  edgeIdx: number;
  t: number;
  speed: number;
  color: number;
  isAttack: boolean;
  blockedTarget?: NocNodeId;
  burstColor: number;
  orbMesh: THREE.Mesh;
  tailMesh: THREE.Mesh;
}

interface Shockwave3D {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  age: number;
}

// 프레임 루프 내 GC 방지를 위한 모듈 스코프 재사용 수학 객체
const _p0 = new THREE.Vector3();
const _p1 = new THREE.Vector3();
const _mid = new THREE.Vector3();
const _pt = new THREE.Vector3();
const _tailPt = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _quat = new THREE.Quaternion();
const _camGoalPos = new THREE.Vector3();
const _camGoalTarget = new THREE.Vector3();

const KIND_HEX: Record<NocEdgeSpec['kind'], number> = {
  payment: 0x6366f1,
  ledger: 0x10b981,
  settlement: 0xf59e0b,
  attack: 0xe11d48,
};

/** GPU 렌더러 문자열로 소프트웨어 WebGL(SwiftShader/llvmpipe 등) 여부 감지 */
function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

/** Zone 1~4 데크 전면 바닥 타이틀 텍스처 생성 (SRGB + maxAnisotropy) */
function createZoneLabelTexture(
  title: string,
  subtitle: string,
  accentHex: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 768, 96);
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 26, 8, 44);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 32px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 24, 48);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText(subtitle, 756, 48);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/** 두 디바이스 간 3D 아치형 광케이블 스플라인 곡선 생성 */
function buildConduitCurve(
  fromId: NocNodeId,
  toId: NocNodeId,
  zoneElevationOffset: (zone: 1 | 2 | 3 | 4) => number,
): THREE.CatmullRomCurve3 {
  const fMeta = DEVICE_3D_META[fromId];
  const tMeta = DEVICE_3D_META[toId];
  const fy = zoneElevationOffset(fMeta.zone) + 0.68;
  const ty = zoneElevationOffset(tMeta.zone) + 0.68;

  _p0.set(fMeta.position[0], fy, fMeta.position[2]);
  _p1.set(tMeta.position[0], ty, tMeta.position[2]);

  const sameZone = fMeta.zone === tMeta.zone;
  const archHeight = sameZone ? 0.68 : 1.05;

  const pStart = _p0.clone();
  const pEnd = _p1.clone();
  const pMid1 = pStart
    .clone()
    .lerp(pEnd, 0.33)
    .add(new THREE.Vector3(0, archHeight, 0));
  const pMid2 = pStart
    .clone()
    .lerp(pEnd, 0.67)
    .add(new THREE.Vector3(0, archHeight, 0));

  return new THREE.CatmullRomCurve3([pStart, pMid1, pMid2, pEnd]);
}

export function Noc3DViewport({
  scenario,
  onScenarioChange,
  isPlaying,
  onTogglePlaying,
  selectedNodeId,
  onSelectNode,
  traceTriggerKey,
  activeTraceStep,
  onTraceStepChange,
  onDdosBlockedIncrement,
}: Noc3DViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('overview');
  const [explodedView, setExplodedView] = useState<boolean>(false);
  const [autoOrbit, setAutoOrbit] = useState<boolean>(false);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [hoveredNodeName, setHoveredNodeName] = useState<string | null>(null);
  const [contextLost, setContextLost] = useState<boolean>(false);

  // React 상태 변경 시 WebGL 캔버스를 재생성하지 않고 즉시 반영하기 위한 Mutable Ref 브릿지
  const stateRef = useRef({
    scenario,
    isPlaying,
    selectedNodeId,
    explodedView,
    autoOrbit,
    cameraPreset,
    cameraTransitionActive: false,
    traceTriggerKey,
    onSelectNode,
    onTraceStepChange,
    onDdosBlockedIncrement,
  });

  stateRef.current.scenario = scenario;
  stateRef.current.isPlaying = isPlaying;
  stateRef.current.selectedNodeId = selectedNodeId;
  stateRef.current.explodedView = explodedView;
  stateRef.current.autoOrbit = autoOrbit;
  stateRef.current.onSelectNode = onSelectNode;
  stateRef.current.onTraceStepChange = onTraceStepChange;
  stateRef.current.onDdosBlockedIncrement = onDdosBlockedIncrement;

  const triggerCameraPreset = useCallback((preset: CameraPreset) => {
    setCameraPreset(preset);
    stateRef.current.cameraPreset = preset;
    stateRef.current.cameraTransitionActive = true;
  }, []);

  // 선택 노드 변경 시 'focus' 프리셋 상태라면 카메라 목표 자동 갱신
  useEffect(() => {
    if (stateRef.current.cameraPreset === 'focus') {
      stateRef.current.cameraTransitionActive = true;
    }
  }, [selectedNodeId]);

  // 'H' 키보드 단축키로 하단 컨트롤 독 접기/펼치기 (Cinema/Zen 모드)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey
      ) {
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // ============================================================================
  // Three.js WebGL 씬 마운트 (단 1회 초기화 · 언마운트 시 전체 자원 Dispose)
  // ============================================================================
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = container.clientWidth || 960;
    const height = container.clientHeight || 620;

    // 1. Scene + Horizon Fog
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1120);
    scene.fog = new THREE.FogExp2(0x0b1120, 0.015);

    // 2. Camera + Renderer
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.2, 160);
    camera.position.set(16.5, 14.5, 19.5);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

    // 3. Mandatory Procedural Studio Environment (RoomEnvironment)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    // 4. 3-Point Warm/Cool Studio Lighting Rig (최대 1개 그림자 캐스터로 성능 최적화)
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.9);
    keyLight.position.set(14, 24, 14);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(2048, 2048);
      keyLight.shadow.camera.left = -16;
      keyLight.shadow.camera.right = 16;
      keyLight.shadow.camera.top = 16;
      keyLight.shadow.camera.bottom = -16;
      keyLight.shadow.camera.near = 4;
      keyLight.shadow.camera.far = 52;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x818cf8, 0.85);
    rimLight.position.set(-16, 12, -16);
    scene.add(rimLight);

    // 5. OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.8, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 7;
    controls.maxDistance = 42;
    controls.maxPolarAngle = Math.PI / 2 - 0.06;
    controls.autoRotateSpeed = 0.7;

    // 사용자가 직접 카메라를 조작하면 자동 프리셋 보간 즉시 중단
    const onControlStart = () => {
      stateRef.current.cameraTransitionActive = false;
    };
    controls.addEventListener('start', onControlStart);

    // 6. 데이터센터 바닥 그리드 + 4개 Zone 건축 데크
    const floorGeo = new THREE.PlaneGeometry(110, 110);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x0b1120,
      roughness: 0.85,
      metalness: 0.25,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.34;
    floor.receiveShadow = true;
    scene.add(floor);

    const gridHelper = new THREE.GridHelper(64, 48, 0x334155, 0x1e293b);
    gridHelper.position.y = -0.32;
    (gridHelper.material as THREE.Material).transparent = true;
    (gridHelper.material as THREE.Material).opacity = 0.45;
    scene.add(gridHelper);

    const zoneDecks: Record<1 | 2 | 3 | 4, THREE.Group> = {
      1: new THREE.Group(),
      2: new THREE.Group(),
      3: new THREE.Group(),
      4: new THREE.Group(),
    };
    const zoneTrimMats: Record<1 | 2 | 3 | 4, THREE.MeshBasicMaterial> = {} as Record<
      1 | 2 | 3 | 4,
      THREE.MeshBasicMaterial
    >;

    const zoneZPositions: Record<1 | 2 | 3 | 4, number> = {
      1: -6.9,
      2: -2.3,
      3: 2.3,
      4: 6.9,
    };

    for (const zSpec of NOC_ZONES) {
      const zGroup = zoneDecks[zSpec.id];
      const zPos = zoneZPositions[zSpec.id];
      const zColor = new THREE.Color(zSpec.accentHex);

      // 슬레이트 유리 데크 슬래브
      const deckSlab = new THREE.Mesh(
        new THREE.BoxGeometry(18.6, 0.22, 3.85),
        new THREE.MeshStandardMaterial({
          color: 0x111a2e,
          roughness: 0.48,
          metalness: 0.55,
        }),
      );
      deckSlab.position.set(0, -0.11, zPos);
      deckSlab.receiveShadow = true;
      zGroup.add(deckSlab);

      // 좌·우·전면 발광 Zone 경계 스트립
      const trimMat = new THREE.MeshBasicMaterial({
        color: zColor,
        transparent: true,
        opacity: 0.72,
      });
      zoneTrimMats[zSpec.id] = trimMat;

      const frontTrim = new THREE.Mesh(new THREE.BoxGeometry(18.64, 0.05, 0.07), trimMat);
      frontTrim.position.set(0, 0.01, zPos + 1.92);
      zGroup.add(frontTrim);

      const backTrim = new THREE.Mesh(new THREE.BoxGeometry(18.64, 0.05, 0.07), trimMat);
      backTrim.position.set(0, 0.01, zPos - 1.92);
      zGroup.add(backTrim);

      // 좌측 데크 상단 Zone 타이틀 명판
      const zTex = createZoneLabelTexture(
        zSpec.title,
        zSpec.subtitle,
        zSpec.accentHex,
        maxAnisotropy,
      );
      const zLabel = new THREE.Mesh(
        new THREE.PlaneGeometry(6.8, 0.85),
        new THREE.MeshBasicMaterial({ map: zTex, transparent: true }),
      );
      zLabel.rotation.x = -Math.PI / 2;
      zLabel.position.set(-5.7, 0.02, zPos - 1.48);
      zGroup.add(zLabel);

      scene.add(zGroup);
    }

    // 7. 12개 HW/SW 복합 3D 디바이스 모델 생성 및 각 Zone 데크에 부착
    const sharedMats = createSharedMaterials(isSoftwareGl);
    const deviceHandles = new Map<NocNodeId, BuiltDeviceHandle>();
    const raycastTargets: THREE.Object3D[] = [];

    for (const spec of NOC_NODES) {
      const handle = buildDeviceModel(
        spec.id,
        spec.indexLabel,
        spec.name,
        sharedMats,
        maxAnisotropy,
      );
      deviceHandles.set(spec.id, handle);
      raycastTargets.push(handle.hitProxy);
      zoneDecks[spec.zone].add(handle.root);
    }

    // 8. 14개 3D 광흐름 튜브(Conduit) 생성
    let explodedCurrent = 0;
    const getZoneOffset = (zone: 1 | 2 | 3 | 4) => (4 - zone) * explodedCurrent * 1.15;

    const conduits: FlowConduit[] = NOC_EDGES.map((edge) => {
      const curve = buildConduitCurve(edge.from, edge.to, getZoneOffset);
      const geo = new THREE.TubeGeometry(curve, 28, 0.048, 8, false);
      const mat = new THREE.MeshStandardMaterial({
        color: KIND_HEX[edge.kind],
        emissive: new THREE.Color(KIND_HEX[edge.kind]),
        emissiveIntensity: 0.45,
        roughness: 0.25,
        metalness: 0.4,
        transparent: true,
        opacity: 0.52,
      });
      const mesh = new THREE.Mesh(geo, mat);
      scene.add(mesh);
      return { edge, curve, tubeMesh: mesh, tubeMat: mat };
    });

    // Visa 1초 결제 7단계 전용 스플라인 곡선 캐시
    const buildTraceCurves = () =>
      VISA_TRACE_STEPS.map((st) => buildConduitCurve(st.from, st.to, getZoneOffset));
    let traceCurves = buildTraceCurves();

    const rebuildAllConduits = () => {
      for (const c of conduits) {
        const nextCurve = buildConduitCurve(c.edge.from, c.edge.to, getZoneOffset);
        c.curve = nextCurve;
        const nextGeo = new THREE.TubeGeometry(nextCurve, 28, 0.048, 8, false);
        c.tubeMesh.geometry.dispose();
        c.tubeMesh.geometry = nextGeo;
      }
      traceCurves = buildTraceCurves();
    };

    // 9. 3D 실시간 데이터 패킷 풀 & Visa 골드 추적 오브 & 차단 충격파 풀
    const packetGroup = new THREE.Group();
    scene.add(packetGroup);

    const orbGeo = new THREE.SphereGeometry(0.145, 14, 14);
    const attackGeo = new THREE.OctahedronGeometry(0.18, 0);
    const tailGeo = new THREE.CylinderGeometry(0.02, 0.09, 0.55, 8);
    let packets: Packet3D[] = [];

    // Visa 1초 결제 전용 히어로 골드 추적 오브
    const traceOrbGroup = new THREE.Group();
    const traceCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 18, 18),
      new THREE.MeshBasicMaterial({ color: 0xfef3c7 }),
    );
    const traceGlow = new THREE.Mesh(
      new THREE.SphereGeometry(0.38, 18, 18),
      new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: 0.48,
      }),
    );
    const traceRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.52, 0.035, 10, 28),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24 }),
    );
    traceOrbGroup.add(traceCore, traceGlow, traceRing);
    traceOrbGroup.visible = false;
    scene.add(traceOrbGroup);

    // 차단·리버트 3D 충격파 링 풀
    const shockwaveGeo = new THREE.RingGeometry(0.25, 0.42, 28);
    const shockwaves: Shockwave3D[] = [];

    const spawnShockwave = (targetId: NocNodeId, colorHex: number) => {
      const meta = DEVICE_3D_META[targetId];
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(shockwaveGeo, mat);
      mesh.position.set(meta.position[0], getZoneOffset(meta.zone) + 1.05, meta.position[2]);
      mesh.rotation.x = -Math.PI / 2;
      scene.add(mesh);
      shockwaves.push({ mesh, mat, age: 0 });
    };

    const clearPackets = () => {
      for (const p of packets) {
        packetGroup.remove(p.orbMesh, p.tailMesh);
        (p.orbMesh.material as THREE.Material).dispose();
        (p.tailMesh.material as THREE.Material).dispose();
      }
      packets = [];
    };

    const seedScenarioPackets = (sc: NocScenario) => {
      clearPackets();
      if (sc === 'visa_trace') return;

      const speedMul = sc === 'autoscale_surge' ? 1.85 : 1.0;
      const copies = sc === 'autoscale_surge' ? 3 : 2;

      conduits.forEach((conduit, edgeIdx) => {
        const eid = conduit.edge.id;

        if (sc === 'ddos_defense' && (eid === 'e-pos-waf' || eid === 'e-waf-kcat')) {
          const atkCount = eid === 'e-pos-waf' ? 4 : 3;
          for (let i = 0; i < atkCount; i++) {
            const orbMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
            const tailMat = new THREE.MeshBasicMaterial({
              color: 0xe11d48,
              transparent: true,
              opacity: 0.55,
            });
            const orbMesh = new THREE.Mesh(attackGeo, orbMat);
            const tailMesh = new THREE.Mesh(tailGeo, tailMat);
            packetGroup.add(orbMesh, tailMesh);
            packets.push({
              edgeIdx,
              t: i / atkCount,
              speed: 0.95 + (i % 2) * 0.25,
              color: 0xe11d48,
              isAttack: true,
              blockedTarget: conduit.edge.to,
              burstColor: 0xe11d48,
              orbMesh,
              tailMesh,
            });
          }
          return;
        }

        if (
          sc === 'oracle_mev_defense' &&
          (eid === 'e-apigw-engine' || eid === 'e-engine-redis' || eid === 'e-mpc-l2')
        ) {
          for (let i = 0; i < 2; i++) {
            const orbMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
            const tailMat = new THREE.MeshBasicMaterial({
              color: 0x8b5cf6,
              transparent: true,
              opacity: 0.6,
            });
            const orbMesh = new THREE.Mesh(attackGeo, orbMat);
            const tailMesh = new THREE.Mesh(tailGeo, tailMat);
            packetGroup.add(orbMesh, tailMesh);
            packets.push({
              edgeIdx,
              t: i * 0.5,
              speed: 0.82 + i * 0.14,
              color: 0xe11d48,
              isAttack: true,
              blockedTarget: conduit.edge.to,
              burstColor: 0x8b5cf6,
              orbMesh,
              tailMesh,
            });
          }
        }

        const cHex = KIND_HEX[conduit.edge.kind];
        for (let c = 0; c < copies; c++) {
          const orbMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
          const tailMat = new THREE.MeshBasicMaterial({
            color: cHex,
            transparent: true,
            opacity: 0.65,
          });
          const orbMesh = new THREE.Mesh(orbGeo, orbMat);
          const tailMesh = new THREE.Mesh(tailGeo, tailMat);
          packetGroup.add(orbMesh, tailMesh);
          packets.push({
            edgeIdx,
            t: (c / copies + (edgeIdx * 0.19) % 1) % 1,
            speed: (0.4 + (conduit.edge.kind === 'payment' ? 0.12 : 0.04)) * speedMul,
            color: cHex,
            isAttack: false,
            burstColor: cHex,
            orbMesh,
            tailMesh,
          });
        }
      });
    };

    let activeScenarioLocal = stateRef.current.scenario;
    let activeTraceKeyLocal = stateRef.current.traceTriggerKey;
    const traceClock = { stepIdx: 0, t: 0 };
    let reportedTraceStep = -1;
    let blockedAcc = 0;

    seedScenarioPackets(activeScenarioLocal);

    // 10. Raycasting (Hover & Click 디바이스 선택)
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let lastHoverTs = 0;
    let pointerDownPos = { x: 0, y: 0 };

    const updatePointer = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 6) return; // 드래그 회전 시 클릭 선택 무시
      updatePointer(e);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(raycastTargets, false);
      if (hits.length > 0) {
        const hitId = hits[0].object.userData.nodeId as NocNodeId | undefined;
        if (hitId) {
          stateRef.current.onSelectNode(hitId);
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverTs < 48) return; // 20fps 스로틀
      lastHoverTs = now;
      updatePointer(e);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(raycastTargets, false);
      if (hits.length > 0) {
        const hitId = hits[0].object.userData.nodeId as NocNodeId | undefined;
        renderer.domElement.style.cursor = 'pointer';
        if (hitId) {
          const spec = NOC_NODES.find((n) => n.id === hitId);
          setHoveredNodeName(spec ? `${spec.indexLabel} ${spec.name} (${DEVICE_3D_META[hitId].kindLabel})` : null);
        }
      } else {
        renderer.domElement.style.cursor = 'grab';
        setHoveredNodeName(null);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointermove', onPointerMove);

    // WebGL Context Lost / Restored 안전 가드
    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    // ResizeObserver로 사이드바/창 리사이즈 즉시 대응
    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(320, Math.floor(entry.contentRect.width));
      const h = Math.max(360, Math.floor(entry.contentRect.height));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    // GPU 환경에서는 초기 셰이더 컴파일 선행 예열
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // 11. 메인 애니메이션 루프 (소프트웨어 WebGL 시 fenceSync afterDraw 페이싱 준수)
    let disposed = false;
    let frameId = 0;
    let lastTime = performance.now();
    let elapsedTotal = 0;

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.06, (now - lastTime) / 1000);
      lastTime = now;

      const st = stateRef.current;

      // 시나리오 / 추적 트리거 변경 감지
      if (st.scenario !== activeScenarioLocal || st.traceTriggerKey !== activeTraceKeyLocal) {
        activeScenarioLocal = st.scenario;
        activeTraceKeyLocal = st.traceTriggerKey;
        traceClock.stepIdx = 0;
        traceClock.t = 0;
        reportedTraceStep = -1;
        seedScenarioPackets(activeScenarioLocal);
      }

      // 1) Exploded 계층 분리 보간 (Zone 1 → Zone 4 캐스케이드 계단 효과)
      const explodedTarget = st.explodedView ? 1 : 0;
      if (Math.abs(explodedCurrent - explodedTarget) > 0.002) {
        explodedCurrent = THREE.MathUtils.damp(explodedCurrent, explodedTarget, 5.5, dt);
        for (const zId of [1, 2, 3, 4] as const) {
          zoneDecks[zId].position.y = getZoneOffset(zId);
        }
        rebuildAllConduits();
      }

      // 2) 카메라 프리셋 부드러운 보간 (damp)
      if (st.cameraTransitionActive) {
        const selMeta = DEVICE_3D_META[st.selectedNodeId];
        const selY = getZoneOffset(selMeta.zone) + 1.0;

        if (st.cameraPreset === 'overview') {
          _camGoalPos.set(16.5, 14.5, 19.5);
          _camGoalTarget.set(0, 0.8 + explodedCurrent * 1.3, 0);
        } else if (st.cameraPreset === 'iso') {
          _camGoalPos.set(-19.5, 15.5, 17.5);
          _camGoalTarget.set(0, 0.8 + explodedCurrent * 1.3, 0);
        } else if (st.cameraPreset === 'top') {
          _camGoalPos.set(0.01, 27.5, 3.8);
          _camGoalTarget.set(0, 0, 0);
        } else {
          // focus 선택 노드 클로즈업
          _camGoalPos.set(selMeta.position[0] + 4.4, selY + 4.2, selMeta.position[2] + 6.4);
          _camGoalTarget.set(selMeta.position[0], selY, selMeta.position[2]);
        }

        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoalPos.x, 5.5, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoalPos.y, 5.5, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoalPos.z, 5.5, dt);

        controls.target.x = THREE.MathUtils.damp(controls.target.x, _camGoalTarget.x, 5.5, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _camGoalTarget.y, 5.5, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _camGoalTarget.z, 5.5, dt);

        if (
          camera.position.distanceTo(_camGoalPos) < 0.08 &&
          controls.target.distanceTo(_camGoalTarget) < 0.08
        ) {
          st.cameraTransitionActive = false;
        }
      }

      controls.autoRotate = st.autoOrbit && !isSoftwareGl && !st.cameraTransitionActive;
      controls.update();

      // 3) 디바이스 내부 기계/광학 파츠 애니메이션 및 상태 색상 업데이트
      if (st.isPlaying) {
        elapsedTotal += dt;
      }

      const activeTraceSpec =
        st.scenario === 'visa_trace' ? VISA_TRACE_STEPS[traceClock.stepIdx] : null;

      // Zone 1 DDoS 경보 시 데크 테두리 붉은 경보 반영
      zoneTrimMats[1].color.setHex(st.scenario === 'ddos_defense' ? 0xe11d48 : 0x6366f1);

      deviceHandles.forEach((handle, id) => {
        const meta = DEVICE_3D_META[id];
        const isSelected = st.selectedNodeId === id;
        const isUnderAttack =
          st.scenario === 'ddos_defense' && (id === 'waf-ddos' || id === 'kcat-gw');
        const isDeepDefense =
          st.scenario === 'oracle_mev_defense' &&
          (id === 'visa-engine' || id === 'redis' || id === 'l2-rpc');
        const isTraceActive =
          activeTraceSpec !== null &&
          (activeTraceSpec.from === id ||
            activeTraceSpec.to === id ||
            activeTraceSpec.secondaryNode === id);

        let ringColor = meta.accentHex;
        if (isUnderAttack) ringColor = 0xe11d48;
        else if (isDeepDefense) ringColor = 0x8b5cf6;
        else if (isTraceActive) ringColor = 0xf59e0b;
        else if (isSelected) ringColor = 0x38bdf8;

        handle.statusRingMat.color.setHex(ringColor);
        handle.statusRingMat.opacity = isSelected || isUnderAttack || isTraceActive ? 1.0 : 0.58;
        handle.accentLightMat.emissive.setHex(ringColor);
        handle.accentLightMat.emissiveIntensity =
          isUnderAttack || isTraceActive || isDeepDefense ? 2.1 : isSelected ? 1.85 : 1.15;

        if (handle.shieldBarrier) {
          const sMat = handle.shieldBarrier.material as THREE.MeshPhysicalMaterial;
          sMat.emissive.setHex(isUnderAttack ? 0xe11d48 : 0x4f46e5);
          sMat.emissiveIntensity = isUnderAttack ? 1.8 : 0.55;
        }

        // 회전/부유 파츠 구동
        if (st.isPlaying) {
          for (const sp of handle.spinners) {
            sp.obj.rotation[sp.axis] += sp.speed * dt;
          }
          for (const fl of handle.floaters) {
            fl.obj.position.y = fl.baseY + Math.sin(elapsedTotal * fl.freq + fl.phase) * fl.amp;
          }
        }

        // K8s 오토스케일 파드 동적 확장 (autoscale_surge 시 상단 파드 2기 부드럽게 부상)
        if (handle.autoscalePods) {
          const expandGoal = st.scenario === 'autoscale_surge' ? 1 : 0.01;
          handle.autoscalePods.forEach((pod, idx) => {
            const nextScale = THREE.MathUtils.damp(pod.scale.x, expandGoal, 4.5, dt);
            pod.scale.setScalar(nextScale);
            const targetY = st.scenario === 'autoscale_surge' ? 1.56 + idx * 0.34 : 1.18;
            pod.position.y = THREE.MathUtils.damp(pod.position.y, targetY, 4.5, dt);
          });
        }
      });

      // 4) 광케이블 튜브 강조 상태 업데이트
      conduits.forEach((c) => {
        const isDdosEdge =
          st.scenario === 'ddos_defense' &&
          (c.edge.id === 'e-pos-waf' || c.edge.id === 'e-waf-kcat');
        const isTraceEdge =
          activeTraceSpec !== null &&
          activeTraceSpec.from === c.edge.from &&
          activeTraceSpec.to === c.edge.to;

        if (isTraceEdge) {
          c.tubeMat.color.setHex(0xf59e0b);
          c.tubeMat.emissive.setHex(0xf59e0b);
          c.tubeMat.emissiveIntensity = 1.65;
          c.tubeMat.opacity = 0.95;
        } else if (isDdosEdge) {
          c.tubeMat.color.setHex(0xe11d48);
          c.tubeMat.emissive.setHex(0xe11d48);
          c.tubeMat.emissiveIntensity = 1.3;
          c.tubeMat.opacity = 0.85;
        } else {
          const baseHex = KIND_HEX[c.edge.kind];
          c.tubeMat.color.setHex(baseHex);
          c.tubeMat.emissive.setHex(baseHex);
          c.tubeMat.emissiveIntensity = st.scenario === 'visa_trace' ? 0.15 : 0.48;
          c.tubeMat.opacity = st.scenario === 'visa_trace' ? 0.2 : 0.54;
        }
      });

      // 5) 패킷 이동 & 충격파 업데이트
      if (st.scenario === 'visa_trace') {
        traceOrbGroup.visible = true;
        if (st.isPlaying) {
          traceClock.t += dt * 0.88;
          if (traceClock.t >= 1) {
            traceClock.t = 0;
            traceClock.stepIdx = (traceClock.stepIdx + 1) % VISA_TRACE_STEPS.length;
          }
          if (reportedTraceStep !== traceClock.stepIdx) {
            reportedTraceStep = traceClock.stepIdx;
            st.onTraceStepChange(traceClock.stepIdx);
          }
        }
        const curve = traceCurves[traceClock.stepIdx];
        if (curve) {
          curve.getPointAt(Math.min(1, traceClock.t), _pt);
          traceOrbGroup.position.copy(_pt);
          traceRing.rotation.x += dt * 2.4;
          traceRing.rotation.y += dt * 1.8;
        }
      } else {
        traceOrbGroup.visible = false;
        let newBlocks = 0;

        for (const p of packets) {
          if (st.isPlaying) {
            p.t += dt * p.speed;
            if (p.t >= 1) {
              p.t = p.t % 1;
              if (p.isAttack && p.blockedTarget) {
                spawnShockwave(p.blockedTarget, p.burstColor);
                newBlocks += Math.floor(18 + Math.random() * 24);
              }
            }
          }
          const curve = conduits[p.edgeIdx].curve;
          curve.getPointAt(Math.min(0.999, p.t), _pt);
          curve.getPointAt(Math.max(0, p.t - 0.065), _tailPt);

          p.orbMesh.position.copy(_pt);
          if (p.isAttack) {
            p.orbMesh.rotation.y += dt * 5;
          }

          // 꼬리 실린더를 진행 방향 벡터에 정렬
          _mid.copy(_pt).lerp(_tailPt, 0.5);
          _dir.copy(_pt).sub(_tailPt);
          const segLen = Math.max(0.08, _dir.length());
          _dir.normalize();
          _quat.setFromUnitVectors(_up, _dir);
          p.tailMesh.position.copy(_mid);
          p.tailMesh.quaternion.copy(_quat);
          p.tailMesh.scale.set(1, segLen / 0.55, 1);
        }

        if (newBlocks > 0) {
          blockedAcc += newBlocks;
          if (blockedAcc >= 30) {
            st.onDdosBlockedIncrement(blockedAcc);
            blockedAcc = 0;
          }
        }
      }

      // 3D 차단 충격파 링 확산 및 소멸
      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        sw.age += dt * 1.9;
        if (sw.age >= 1) {
          scene.remove(sw.mesh);
          sw.mat.dispose();
          shockwaves.splice(i, 1);
        } else {
          const s = 1 + sw.age * 4.5;
          sw.mesh.scale.set(s, s, 1);
          sw.mat.opacity = 1 - sw.age;
        }
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    tick();

    // Clean unmount disposal
    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      clearPackets();
      for (const sw of shockwaves) {
        scene.remove(sw.mesh);
        sw.mat.dispose();
      }
      orbGeo.dispose();
      attackGeo.dispose();
      tailGeo.dispose();
      shockwaveGeo.dispose();
      sharedMats.dispose();
      envTarget.dispose();

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else if (obj.material) {
            const mat = obj.material as THREE.MeshBasicMaterial;
            mat.map?.dispose();
            mat.dispose();
          }
        }
      });

      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const currentTraceSpec = VISA_TRACE_STEPS[activeTraceStep] ?? VISA_TRACE_STEPS[0];

  return (
    <div className="relative w-full h-[580px] sm:h-[640px] xl:h-[680px] rounded-[24px] overflow-hidden bg-[#0B1120] select-none">
      {/* 전용 WebGL 캔버스 마운트 컨테이너 (형제 HUD와 완전 분리) */}
      <div ref={mountRef} className="w-full h-full" />

      {/* WebGL 컨텍스트 유실 시 안전 폴백 안내 */}
      {contextLost && (
        <div className="absolute inset-0 z-30 bg-[#0B1120] flex flex-col items-center justify-center gap-2 text-center p-6">
          <p className="text-[15px] font-bold text-white">3D 그래픽 컨텍스트가 일시 중단되었습니다</p>
          <p className="text-[12.5px] text-slate-400">
            잠시 후 자동으로 복구되며, 2D 관제(NOC) 탭에서도 동일한 실시간 토폴로지를 확인할 수 있습니다.
          </p>
        </div>
      )}

      {/* 상단 좌측: 미니멀 타이틀 + 광흐름 범례 (backdrop-filter 미사용 · 시야 비차단) */}
      <div className="absolute top-4 left-4 z-10 pointer-events-none max-w-[min(460px,88%)]">
        <div className="rounded-2xl bg-[#0F172A]/90 border border-slate-700/80 px-4 py-2.5 text-white space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-indigo-300">
            <span className="font-bold">3D DIGITAL TWIN NOC</span>
            <span aria-hidden="true" className="text-slate-500">·</span>
            <span className="text-slate-300">드래그 회전 / 휠 줌 / 디바이스 클릭</span>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-sm bg-[#6366F1]" />
              결제
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-sm bg-[#10B981]" />
              원장·DB
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-sm bg-[#F59E0B]" />
              정산·추적
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-sm bg-[#E11D48]" />
              침입 차단
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-sm bg-[#8B5CF6]" />
              심층 방어
            </span>
          </div>
          {hoveredNodeName && (
            <p className="text-[11.5px] font-semibold text-sky-300 pt-0.5">
              포커스 대상: {hoveredNodeName} (클릭하여 상세 인스펙터 열기)
            </p>
          )}
          {scenario === 'visa_trace' && (
            <p className="text-[11.5px] font-mono text-amber-300 pt-0.5 tabular-nums">
              STEP {currentTraceSpec.step}/7 · {currentTraceSpec.shortLabel} (누적{' '}
              {currentTraceSpec.cumulativeSec.toFixed(2)}s / 0.78s)
            </p>
          )}
        </div>
      </div>

      {/* 하단 중앙: 접이식 통합 컨트롤 독 (Zero Viewport Occlusion) */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 w-[min(920px,95%)] flex flex-col items-center pointer-events-none">
        <button
          type="button"
          onClick={() => setDockCollapsed((prev) => !prev)}
          className="pointer-events-auto mb-1.5 px-3 py-1 rounded-t-xl rounded-b-md bg-[#0F172A]/95 border border-slate-700/90 text-[11px] font-semibold text-slate-200 hover:text-white inline-flex items-center gap-1 cursor-pointer transition-colors"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" />
              <span>3D 컨트롤 열기 (H)</span>
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" />
              <span>컨트롤 숨기기 (H)</span>
            </>
          )}
        </button>

        {!dockCollapsed && (
          <div className="pointer-events-auto w-full rounded-2xl bg-[#0F172A]/95 border border-slate-700/80 px-3.5 py-2.5 shadow-2xl flex flex-wrap items-center justify-between gap-2.5 text-[11.5px]">
            {/* 5대 시나리오 전환 */}
            <div className="flex flex-wrap items-center gap-1">
              {(
                [
                  { id: 'normal', label: '정상', icon: Activity, active: 'bg-indigo-600 text-white' },
                  { id: 'visa_trace', label: 'Visa 추적', icon: Zap, active: 'bg-amber-500 text-white' },
                  { id: 'ddos_defense', label: 'DDoS 방어', icon: ShieldAlert, active: 'bg-rose-600 text-white' },
                  { id: 'autoscale_surge', label: '오토스케일', icon: TrendingUp, active: 'bg-violet-600 text-white' },
                  { id: 'oracle_mev_defense', label: '오라클·MEV', icon: Lock, active: 'bg-emerald-600 text-white' },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const active = scenario === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onScenarioChange(item.id)}
                    className={`px-2.5 py-1.5 rounded-xl font-semibold inline-flex items-center gap-1 whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? item.active
                        : 'bg-slate-800/90 text-slate-300 hover:bg-slate-700 hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            {/* 카메라 프리셋 & 계층 분리 & 재생 제어 */}
            <div className="flex flex-wrap items-center gap-1.5">
              <div className="flex items-center gap-1 bg-slate-800/90 p-0.5 rounded-xl">
                {(
                  [
                    { id: 'overview', label: '전체' },
                    { id: 'iso', label: '아이소' },
                    { id: 'top', label: '탑뷰' },
                    { id: 'focus', label: '포커스' },
                  ] as const
                ).map((cam) => (
                  <button
                    key={cam.id}
                    type="button"
                    onClick={() => triggerCameraPreset(cam.id)}
                    className={`px-2 py-1 rounded-lg font-semibold inline-flex items-center gap-1 whitespace-nowrap transition-colors cursor-pointer ${
                      cameraPreset === cam.id
                        ? 'bg-white text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {cam.id === 'overview' && <Camera className="w-3 h-3 shrink-0" />}
                    <span>{cam.label}</span>
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setExplodedView((prev) => !prev)}
                className={`px-2.5 py-1.5 rounded-xl font-semibold inline-flex items-center gap-1 whitespace-nowrap transition-colors cursor-pointer ${
                  explodedView
                    ? 'bg-indigo-500 text-white'
                    : 'bg-slate-800/90 text-slate-300 hover:bg-slate-700 hover:text-white'
                }`}
              >
                <Layers className="w-3.5 h-3.5 shrink-0" />
                <span>{explodedView ? '계층 분리 중' : '계층 분리'}</span>
              </button>

              <button
                type="button"
                onClick={() => setAutoOrbit((prev) => !prev)}
                className={`px-2.5 py-1.5 rounded-xl font-semibold inline-flex items-center gap-1 whitespace-nowrap transition-colors cursor-pointer ${
                  autoOrbit
                    ? 'bg-sky-500 text-white'
                    : 'bg-slate-800/90 text-slate-300 hover:bg-slate-700 hover:text-white'
                }`}
              >
                <RotateCw className="w-3.5 h-3.5 shrink-0" />
                <span>회전</span>
              </button>

              <button
                type="button"
                onClick={onTogglePlaying}
                className="px-2.5 py-1.5 rounded-xl bg-white text-slate-950 hover:bg-slate-100 font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{isPlaying ? '정지' : '재생'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
