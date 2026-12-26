import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ActivePanelState,
  BiomeId,
  BodyPartId,
  BuildingKind,
  CharacterAppearance,
  FishingMinigameState,
  FloatingIslandPlacement,
  GameSettings,
  HudSnapshot,
  InventorySlot,
  PlacedBuilding,
  SavedVehicle,
  SeasonId,
  StructurePlacement,
  WorldSaveData,
} from './types';
import {
  BIOMES,
  CHUNK_SIZE,
  getBlendedTerrainColor,
  getFloatingIslandsNear,
  getRiverFactor,
  getStructureForCell,
  getTerrainHeight,
  getTerrainSlope,
  hash2D,
  isNearWater,
  sampleBiome,
  STRUCTURE_CELL_SIZE,
  WATER_LEVEL,
} from './noise';
import {
  addShadowDisc,
  BUILD_GRID,
  buildBoatModel,
  buildBuildingMesh,
  buildCloudClusters,
  buildCreatureModel,
  buildFloatingIslandModel,
  buildFlyingBoatModel,
  buildResourceNodeModel,
  buildSkyDome,
  buildStarfield,
  buildStructureModel,
  buildToolModel,
  buildTreeModel,
  createFernGeometry,
  createFlowerClumpGeometry,
  createGrassClumpGeometry,
  createPebbleGeometry,
  createProceduralTextures,
  createSoftGlowTexture,
  ProceduralTextureSet,
  ResourceNodeKind,
} from './models';
import {
  addItemToSlots,
  applyPlayerDamage,
  canCraftRecipe,
  computeAmbientTemperature,
  computeBodyPartModifiers,
  computeTotalArmorWarmth,
  createFullBodyParts,
  DIFFICULTIES,
  healBodyParts,
  pickRandomBodyPart,
  removeItemFromSlots,
  SEASON_ORDER,
} from './rules';
import { CHEST_SIZE, getItemDef, ITEMS, RECIPES } from './items';
import { audio } from './audio';
import { saveWorld } from './storage';

const CHUNK_SEGMENTS = 32;

interface ResourceNodeRuntime {
  id: string;
  chunkKey: string;
  kind: 'tree' | 'cactus' | ResourceNodeKind;
  x: number;
  y: number;
  z: number;
  radius: number;
  hp: number;
  maxHp: number;
  mesh: THREE.Group;
  hitTimer: number;
  canopy?: THREE.Object3D;
}

interface ChunkRuntime {
  key: string;
  cx: number;
  cz: number;
  group: THREE.Group;
  nodes: ResourceNodeRuntime[];
}

interface MobRuntime {
  id: string;
  type: 'deer' | 'boar' | 'duck' | 'ram' | 'rabbit' | 'spider' | 'wolf' | 'stalker' | 'brute' | 'crawler' | 'marauder' | 'warden';
  name: string;
  aiPolicy: 'passive' | 'chaser' | 'flanker' | 'charger' | 'boss';
  hostile: boolean;
  aquatic?: boolean;
  hp: number;
  maxHp: number;
  damage: number;
  speed: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  homeX: number;
  homeZ: number;
  stateTimer: number;
  wanderAngle: number;
  attackCooldown: number;
  windupTimer: number;
  hitFlash: number;
  koTimer: number;
  flankDir: number;
  mesh: THREE.Group;
  radius: number;
  stridePhase: number;
}

interface VehicleRuntime {
  data: SavedVehicle;
  mesh: THREE.Group;
}

interface ParticleSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  color: THREE.Color;
  size: number;
}

const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _colorTmp = new THREE.Color();
const _skyTmp = new THREE.Color();
const _fogTmp = new THREE.Color();
const _raycaster = new THREE.Raycaster();
const _ndcCenter = new THREE.Vector2(0, 0);

function detectSoftwareGl(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class StrongholdEngine {
  private mount: HTMLElement;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private onDeath: (snapshot: HudSnapshot) => void;
  private onPauseToggle: () => void;
  private onPanelKey: (key: 'inventory' | 'crafting' | 'build') => void;

  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: ProceduralTextureSet;

  // Shared clutter geometries
  private grassGeo: THREE.BufferGeometry;
  private fernGeo: THREE.BufferGeometry;
  private flowerGeo: THREE.BufferGeometry;
  private pebbleGeo: THREE.BufferGeometry;

  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private fireLights: THREE.PointLight[] = [];
  private fog: THREE.FogExp2;

  private skyDome: ReturnType<typeof buildSkyDome>;
  private starfield: THREE.Points;
  private waterMesh: THREE.Mesh;
  private sunDisc: THREE.Mesh;
  private moonDisc: THREE.Mesh;
  private cloudGroup: THREE.Group;
  private heldGroup: THREE.Group;
  private heldItemId: string | null = null;
  private heldBaseRotX = 0.18;
  private heldBaseRotY = -0.25;
  private heldBaseRotZ = 0.08;
  private swingTimer = 0;

  // Fishing line & bobber 3D visuals
  private bobberMesh: THREE.Mesh;
  private fishingLine: THREE.Line;
  private fishingState: FishingMinigameState | null = null;
  private fishingBiteTimer = 0;
  private fishingFishTarget = 0.5;
  private fishingFishTimer = 0;
  private fishingFishVel = 0;
  private fishingBarVel = 0;
  private fishingBobberPos = new THREE.Vector3();
  private fishingCatchItemId = 'raw_trout';

  // World containers
  private chunks = new Map<string, ChunkRuntime>();
  private structures = new Map<string, { data: StructurePlacement; mesh: THREE.Group; chestMesh?: THREE.Object3D }>();
  private skyIslands = new Map<string, { data: FloatingIslandPlacement; mesh: THREE.Group; chestMesh?: THREE.Object3D }>();
  private buildings = new Map<string, { data: PlacedBuilding; mesh: THREE.Group }>();
  private vehicles = new Map<string, VehicleRuntime>();
  private pilotingVehicleId: string | null = null;
  private mobs: MobRuntime[] = [];
  private buildGhost: THREE.Group | null = null;
  private buildGhostKind: BuildingKind | null = null;
  private buildGhostValid = false;
  private buildGhostPos = { x: 0, y: 0, z: 0 };
  private buildRotation = 0;

  // Particle ring buffer
  private particleCount = 200;
  private particles: ParticleSlot[] = [];
  private particleMesh: THREE.InstancedMesh;
  private particleCursor = 0;

  // Weather points + sunlit floating motes + storm lightning
  private weatherPoints: THREE.Points;
  private weatherPositions: Float32Array;
  private motePoints: THREE.Points;
  private motePositions: Float32Array;
  private lightningFlash = 0;
  private lightningTimer = 9;

  // Runtime state
  private settings: GameSettings;
  private world: WorldSaveData | null = null;
  private mode: 'menu' | 'playing' | 'paused' | 'gameover' = 'menu';
  private activeSeason: SeasonId = 'SPRING';
  private panels: ActivePanelState = {
    inventory: false,
    crafting: false,
    buildMode: false,
    activeStation: 'none',
    activeChestId: null,
  };

  private menuSeed = 20261224;
  private menuConfig = { roughness: 'standard' as const, biomeScale: 'standard' as const, structureDensity: 'normal' as const };
  private menuAngle = 0.42;

  // Player kinematics
  private velY = 0;
  private grounded = true;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private stepAccum = 0;
  private bobPhase = 0;
  private trauma = 0;
  private hitstopTimer = 0;
  private damageFlash = 0;
  private lastDamagedPart: BodyPartId | null = null;
  private attackCooldown = 0;
  private interactPrompt: string | null = null;
  private harvestProgress = 0;
  private targetName: string | null = null;
  private targetHp = 0;
  private targetMaxHp = 0;
  private pointerLocked = false;
  private draggingLook = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private mouseDownLeft = false;

  private keys = new Set<string>();
  private frameId = 0;
  private lastTime = 0;
  private elapsedTotal = 0;
  private hudEmitAccum = 0;
  private autosaveAccum = 0;
  private weatherTimer = 45;
  private mobSpawnAccum = 0;
  private destroyedSet = new Set<string>();
  private toast: HudSnapshot['toast'] = null;
  private toastTimer = 0;
  private toastSeq = 1;
  private deathCause: string | null = null;
  private disposed = false;

  constructor(opts: {
    mount: HTMLElement;
    settings: GameSettings;
    onHudUpdate: (s: HudSnapshot) => void;
    onDeath: (s: HudSnapshot) => void;
    onPauseToggle: () => void;
    onPanelKey: (key: 'inventory' | 'crafting' | 'build') => void;
  }) {
    this.mount = opts.mount;
    this.settings = { ...opts.settings };
    this.onHudUpdate = opts.onHudUpdate;
    this.onDeath = opts.onDeath;
    this.onPauseToggle = opts.onPauseToggle;
    this.onPanelKey = opts.onPanelKey;

    this.isSoftwareGl = detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(this.mount.clientWidth || window.innerWidth, this.mount.clientHeight || window.innerHeight);

    this.mount.innerHTML = '';
    this.mount.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#6ba6d6');
    this.fog = new THREE.FogExp2('#bed4e2', 0.0094);
    this.scene.fog = this.fog;

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const w = this.mount.clientWidth || window.innerWidth;
    const h = this.mount.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(this.settings.fov, w / h, 0.12, 290);
    this.scene.add(this.camera);

    this.textures = createProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());
    this.grassGeo = createGrassClumpGeometry();
    this.fernGeo = createFernGeometry();
    this.flowerGeo = createFlowerClumpGeometry();
    this.pebbleGeo = createPebbleGeometry();

    // Rich Sky Dome + Stars
    this.skyDome = buildSkyDome();
    this.scene.add(this.skyDome.mesh);
    this.starfield = buildStarfield();
    this.scene.add(this.starfield);

    // Warm/cool directional lighting rig
    this.hemiLight = new THREE.HemisphereLight('#d6ecff', '#4b5936', 0.78);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#fff2d6', 1.65);
    this.sunLight.position.set(42, 62, 28);
    if (!this.isSoftwareGl) {
      this.sunLight.castShadow = true;
      this.sunLight.shadow.mapSize.set(1024, 1024);
      const d = 42;
      this.sunLight.shadow.camera.left = -d;
      this.sunLight.shadow.camera.right = d;
      this.sunLight.shadow.camera.top = d;
      this.sunLight.shadow.camera.bottom = -d;
      this.sunLight.shadow.camera.near = 5;
      this.sunLight.shadow.camera.far = 160;
      this.sunLight.shadow.bias = -0.0005;
      this.sunLight.shadow.normalBias = 0.025;
    }
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.rimLight = new THREE.DirectionalLight('#9bc4eb', 0.44);
    this.rimLight.position.set(-34, 24, -42);
    this.scene.add(this.rimLight);

    // Pooled warm campfire point lights (max 4 active unshadowed)
    for (let i = 0; i < 4; i++) {
      const fl = new THREE.PointLight('#ff9a38', 0, 14, 1.6);
      fl.visible = false;
      this.scene.add(fl);
      this.fireLights.push(fl);
    }

    // Rippling sparkling teal-cerulean rivers & lakes water plane at WATER_LEVEL = 0.0
    this.waterMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(520, 520),
      new THREE.MeshStandardMaterial({
        color: '#1f9bc2',
        emissive: '#0c435c',
        emissiveIntensity: 0.2,
        map: this.textures.waterAlbedo,
        bumpMap: this.textures.waterBump,
        bumpScale: 0.22,
        roughness: 0.16,
        metalness: 0.24,
        transparent: true,
        opacity: 0.87,
      })
    );
    this.waterMesh.rotation.x = -Math.PI / 2;
    this.waterMesh.position.y = WATER_LEVEL;
    this.scene.add(this.waterMesh);

    // Celestial discs
    this.sunDisc = new THREE.Mesh(
      new THREE.SphereGeometry(5.5, 14, 14),
      new THREE.MeshBasicMaterial({ color: '#fff3cf', fog: false })
    );
    this.moonDisc = new THREE.Mesh(
      new THREE.SphereGeometry(3.8, 12, 12),
      new THREE.MeshBasicMaterial({ color: '#dce6f2', fog: false })
    );
    this.scene.add(this.sunDisc, this.moonDisc);

    // Puffy volumetric clouds
    this.cloudGroup = buildCloudClusters();
    this.scene.add(this.cloudGroup);

    // First-person held item group
    this.heldGroup = new THREE.Group();
    this.heldGroup.position.set(0.46, -0.34, -0.68);
    this.heldGroup.scale.setScalar(0.62);
    this.camera.add(this.heldGroup);

    // 3D Fishing Bobber & Line
    this.bobberMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 10, 10),
      new THREE.MeshStandardMaterial({ color: '#e63946', emissive: '#6e111a', emissiveIntensity: 0.35, roughness: 0.25 })
    );
    this.bobberMesh.visible = false;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), new THREE.MeshStandardMaterial({ color: '#f8fafc' }));
    cap.position.y = 0.09;
    this.bobberMesh.add(cap);
    this.scene.add(this.bobberMesh);

    const lineGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
    this.fishingLine = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: '#f2eadc', transparent: true, opacity: 0.85 }));
    this.fishingLine.visible = false;
    this.fishingLine.frustumCulled = false;
    this.scene.add(this.fishingLine);

    // Pooled instanced particle system
    const pGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
    const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.particleMesh = new THREE.InstancedMesh(pGeo, pMat, this.particleCount);
    this.particleMesh.frustumCulled = false;
    this.particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < this.particleCount; i++) {
      this.particles.push({ active: false, x: 0, y: -999, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1, color: new THREE.Color(1, 1, 1), size: 1 });
      _mat4.makeTranslation(0, -999, 0);
      this.particleMesh.setMatrixAt(i, _mat4);
      this.particleMesh.setColorAt(i, _colorTmp.set(1, 1, 1));
    }
    this.scene.add(this.particleMesh);

    // Weather particles (rain / storm / snow)
    const wCount = 580;
    this.weatherPositions = new Float32Array(wCount * 3);
    for (let i = 0; i < wCount; i++) {
      this.weatherPositions[i * 3] = (Math.random() - 0.5) * 48;
      this.weatherPositions[i * 3 + 1] = Math.random() * 24;
      this.weatherPositions[i * 3 + 2] = (Math.random() - 0.5) * 48;
    }
    const softGlowTex = createSoftGlowTexture();
    const wGeo = new THREE.BufferGeometry();
    wGeo.setAttribute('position', new THREE.BufferAttribute(this.weatherPositions, 3));
    const wMat = new THREE.PointsMaterial({
      color: '#dceaf5',
      map: softGlowTex,
      size: 0.34,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    this.weatherPoints = new THREE.Points(wGeo, wMat);
    this.weatherPoints.visible = false;
    this.scene.add(this.weatherPoints);

    // Delicate soft-glow sunlit drifting pollen motes around player & menu camera
    const mCount = 58;
    this.motePositions = new Float32Array(mCount * 3);
    for (let i = 0; i < mCount; i++) {
      this.motePositions[i * 3] = (Math.random() - 0.5) * 38;
      this.motePositions[i * 3 + 1] = 1.2 + Math.random() * 14;
      this.motePositions[i * 3 + 2] = (Math.random() - 0.5) * 38;
    }
    const mGeo = new THREE.BufferGeometry();
    mGeo.setAttribute('position', new THREE.BufferAttribute(this.motePositions, 3));
    const mMat = new THREE.PointsMaterial({
      color: '#ffe9a6',
      map: softGlowTex,
      size: 0.28,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    this.motePoints = new THREE.Points(mGeo, mMat);
    this.scene.add(this.motePoints);

    // Pre-build scenic live 3D menu backdrop immediately
    this.loadMenuWorld();

    this.bindEvents();
    this.lastTime = performance.now();
    this.tick();
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleWindowBlur);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);
    document.addEventListener('mousemove', this.handleMouseMove);

    const canvas = this.renderer.domElement;
    canvas.addEventListener('mousedown', this.handleMouseDown);
    window.addEventListener('mouseup', this.handleMouseUp);
    canvas.addEventListener('contextmenu', this.handleContextMenu);
    canvas.addEventListener('wheel', this.handleWheel, { passive: true });
    canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
  }

  private handleResize = (): void => {
    if (this.disposed) return;
    const w = this.mount.clientWidth || window.innerWidth;
    const h = this.mount.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private handleWindowBlur = (): void => {
    this.keys.clear();
    this.mouseDownLeft = false;
    this.draggingLook = false;
    if (this.fishingState) this.fishingState.holding = false;
  };

  private handleVisibilityChange = (): void => {
    if (document.hidden) {
      this.keys.clear();
      this.mouseDownLeft = false;
      this.draggingLook = false;
      if (this.fishingState) this.fishingState.holding = false;
    }
  };

  private handlePointerLockChange = (): void => {
    this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
    this.emitHud();
  };

  private handleContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private handleWheel = (e: WheelEvent): void => {
    if (this.mode !== 'playing' || !this.world || this.hasBlockingPanel() || this.fishingState) return;
    const dir = e.deltaY > 0 ? 1 : -1;
    this.world.player.selectedHotbar = (this.world.player.selectedHotbar + dir + 9) % 9;
    this.syncHeldItemModel();
    this.emitHud();
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) {
      return;
    }
    const code = e.code;

    if (this.mode === 'playing') {
      if (this.fishingState) {
        if (code === 'Space') {
          e.preventDefault();
          this.fishingState.holding = true;
          return;
        }
        if (code === 'Escape' || code === 'KeyE') {
          this.cancelFishing();
          return;
        }
      }

      if (code === 'Escape') {
        if (this.panels.inventory || this.panels.crafting || this.panels.activeChestId) {
          this.closePanels();
          return;
        }
        if (this.panels.buildMode) {
          this.panels.buildMode = false;
          this.hideBuildGhost();
          this.emitHud();
          return;
        }
        this.onPauseToggle();
        return;
      }

      if (code === 'KeyI' || code === 'Tab') {
        e.preventDefault();
        this.onPanelKey('inventory');
        return;
      }
      if (code === 'KeyC') {
        this.onPanelKey('crafting');
        return;
      }
      if (code === 'KeyB') {
        this.onPanelKey('build');
        return;
      }
      if (code === 'KeyR' && this.panels.buildMode) {
        this.buildRotation = (this.buildRotation + 1) % 4;
        this.emitHud();
        return;
      }
      if (code === 'KeyX' && this.panels.buildMode) {
        this.tryRemoveBuilding();
        return;
      }
      // E key: Interact with chest/door/station/vehicle OR toggle Inventory when nothing interactive is nearby!
      if (code === 'KeyE') {
        if (this.pilotingVehicleId) {
          this.disembarkVehicle();
          return;
        }
        const interacted = this.tryInteract();
        if (!interacted) {
          this.onPanelKey('inventory');
        }
        return;
      }
      if (code === 'Space') {
        this.jumpBufferTimer = 0.14;
      }
      if (code.startsWith('Digit') && this.world) {
        const num = parseInt(code.replace('Digit', ''), 10);
        if (num >= 1 && num <= 9) {
          this.world.player.selectedHotbar = num - 1;
          this.syncHeldItemModel();
          this.emitHud();
        }
      }
      this.keys.add(code);
    } else if (this.mode === 'paused') {
      if (code === 'Escape') {
        this.onPauseToggle();
      }
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
    if (e.code === 'Space') {
      if (this.fishingState) {
        this.fishingState.holding = false;
      } else if (this.velY > 2.2) {
        this.velY *= 0.5;
      }
    }
  };

  private handleMouseMove = (e: MouseEvent): void => {
    if (this.mode !== 'playing' || !this.world || this.hasBlockingPanel()) return;
    const sens = 0.0024;
    if (this.pointerLocked) {
      this.world.player.yaw -= e.movementX * sens;
      this.world.player.pitch = THREE.MathUtils.clamp(this.world.player.pitch - e.movementY * sens, -1.35, 1.35);
    } else if (this.draggingLook) {
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.world.player.yaw -= dx * sens * 1.4;
      this.world.player.pitch = THREE.MathUtils.clamp(this.world.player.pitch - dy * sens * 1.4, -1.35, 1.35);
    }
  };

  private handleMouseDown = (e: MouseEvent): void => {
    audio.unlock();
    if (this.mode !== 'playing' || !this.world || this.hasBlockingPanel()) return;

    if (this.fishingState && e.button === 0) {
      this.fishingState.holding = true;
      return;
    }

    if (e.button === 2) {
      if (this.panels.buildMode) {
        this.tryRemoveBuilding();
      } else {
        this.tryUseHeldConsumable();
      }
      return;
    }

    if (e.button === 0) {
      this.mouseDownLeft = true;
      if (!this.pointerLocked && !this.isSoftwareGl) {
        try {
          this.renderer.domElement.requestPointerLock?.();
        } catch {
          // ignore
        }
      }
      this.draggingLook = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;

      if (this.panels.buildMode) {
        this.tryPlaceBuilding();
      } else {
        this.performPrimaryAction();
      }
    }
  };

  private handleMouseUp = (): void => {
    this.mouseDownLeft = false;
    this.draggingLook = false;
    if (this.fishingState) this.fishingState.holding = false;
  };

  public setFishingHold(holding: boolean): void {
    if (this.fishingState) {
      this.fishingState.holding = holding;
    }
  }

  public cancelFishing(): void {
    this.fishingState = null;
    this.bobberMesh.visible = false;
    this.fishingLine.visible = false;
    this.emitHud();
  }

  private hasBlockingPanel(): boolean {
    return this.panels.inventory || this.panels.crafting || Boolean(this.panels.activeChestId);
  }

  public setPanels(next: ActivePanelState): void {
    this.panels = { ...next };
    if (this.hasBlockingPanel()) {
      this.keys.clear();
      this.mouseDownLeft = false;
      this.draggingLook = false;
      document.exitPointerLock?.();
    }
    if (!this.panels.buildMode) {
      this.hideBuildGhost();
    }
    this.emitHud();
  }

  public closePanels(): void {
    this.panels = {
      inventory: false,
      crafting: false,
      buildMode: false,
      activeStation: 'none',
      activeChestId: null,
    };
    this.hideBuildGhost();
    this.emitHud();
  }

  public updateSettings(settings: GameSettings): void {
    this.settings = { ...settings };
    this.camera.fov = this.settings.fov;
    this.camera.updateProjectionMatrix();
    audio.updateSettings(this.settings);
    if (this.world) {
      this.updateChunksAround(this.world.player.x, this.world.player.z);
    }
  }

  public showToast(message: string, kind: 'info' | 'success' | 'warn' | 'error' = 'info'): void {
    this.toast = { message, kind, id: this.toastSeq++ };
    this.toastTimer = 2.8;
    this.emitHud();
  }

  private clearWorldMeshes(): void {
    for (const ch of this.chunks.values()) {
      this.scene.remove(ch.group);
      this.disposeObject(ch.group);
    }
    this.chunks.clear();

    for (const st of this.structures.values()) {
      this.scene.remove(st.mesh);
      this.disposeObject(st.mesh);
    }
    this.structures.clear();

    for (const isl of this.skyIslands.values()) {
      this.scene.remove(isl.mesh);
      this.disposeObject(isl.mesh);
    }
    this.skyIslands.clear();

    for (const b of this.buildings.values()) {
      this.scene.remove(b.mesh);
      this.disposeObject(b.mesh);
    }
    this.buildings.clear();

    for (const v of this.vehicles.values()) {
      this.scene.remove(v.mesh);
      this.disposeObject(v.mesh);
    }
    this.vehicles.clear();

    for (const m of this.mobs) {
      this.scene.remove(m.mesh);
      this.disposeObject(m.mesh);
    }
    this.mobs = [];
    this.pilotingVehicleId = null;
    this.cancelFishing();
    this.hideBuildGhost();
  }

  private disposeObject(root: THREE.Object3D): void {
    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh) {
        if (
          mesh.geometry !== this.grassGeo &&
          mesh.geometry !== this.fernGeo &&
          mesh.geometry !== this.flowerGeo &&
          mesh.geometry !== this.pebbleGeo
        ) {
          mesh.geometry?.dispose();
        }
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material?.dispose();
        }
      }
    });
  }

  public loadMenuWorld(): void {
    this.mode = 'menu';
    this.world = null;
    this.activeSeason = 'SPRING';
    this.clearWorldMeshes();
    this.destroyedSet.clear();
    this.heldGroup.visible = false;
    this.weatherPoints.visible = false;
    document.exitPointerLock?.();

    const radius = this.isSoftwareGl ? 2 : 3;
    for (let cx = -radius; cx <= radius; cx++) {
      for (let cz = -radius; cz <= radius; cz++) {
        this.buildChunk(cx, cz, this.menuSeed, this.menuConfig, 'SPRING');
      }
    }
    const tower = getStructureForCell(0, 0, this.menuSeed, this.menuConfig);
    if (tower) {
      const mesh = buildStructureModel(tower, this.textures, false);
      mesh.position.set(tower.x, tower.y, tower.z);
      this.scene.add(mesh);
      this.structures.set(tower.id, { data: tower, mesh });
    }
    const islands = getFloatingIslandsNear(0, -16, this.menuSeed);
    for (const isl of islands) {
      const mesh = buildFloatingIslandModel(isl, this.textures, false);
      mesh.position.set(isl.x, isl.y, isl.z);
      this.scene.add(mesh);
      this.skyIslands.set(isl.id, { data: isl, mesh });
    }
    // Scenic showcase campfire near the watchtower + parked boat on the river!
    const campY = getTerrainHeight(4.5, -20, this.menuSeed, this.menuConfig);
    const camp = buildBuildingMesh('campfire', this.textures);
    camp.position.set(4.5, campY, -20);
    this.scene.add(camp);
    this.buildings.set('menu_fire', {
      data: { id: 'menu_fire', kind: 'campfire', x: 4.5, y: campY, z: -20, rotation: 0 },
      mesh: camp,
    });
    const showcaseBoat = buildBoatModel(this.textures);
    showcaseBoat.position.set(-15.5, WATER_LEVEL - 0.12, -10.5);
    showcaseBoat.rotation.y = 0.72;
    this.scene.add(showcaseBoat);
    this.vehicles.set('menu_boat', {
      data: { id: 'menu_boat', kind: 'boat', x: -15.5, y: WATER_LEVEL - 0.12, z: -10.5, yaw: 0.72 },
      mesh: showcaseBoat,
    });
    const showcaseAirship = buildFlyingBoatModel(this.textures);
    showcaseAirship.position.set(-22.5, 22.8, -31.5);
    showcaseAirship.rotation.y = 0.85;
    this.scene.add(showcaseAirship);
    this.vehicles.set('menu_airship', {
      data: { id: 'menu_airship', kind: 'flying_boat', x: -22.5, y: 22.8, z: -31.5, yaw: 0.85 },
      mesh: showcaseAirship,
    });
    // Curated hero framing trees flanking the valley vista on the Main Menu
    const menuHeroSpecs: Array<{ biome: BiomeId; x: number; z: number; scale: number; variant: number; rotY: number }> = [
      { biome: 'PLAINS', x: -13.8, z: 4.8, scale: 1.24, variant: 0.37, rotY: 0.55 },
      { biome: 'TAIGA', x: 17.0, z: -14.8, scale: 1.22, variant: 0.72, rotY: -0.9 },
    ];
    const menuTreeGroup = new THREE.Group();
    for (const spec of menuHeroSpecs) {
      const hy = getTerrainHeight(spec.x, spec.z, this.menuSeed, this.menuConfig);
      if (hy > WATER_LEVEL + 0.25) {
        const heroTree = buildTreeModel(spec.biome, spec.scale, spec.variant, 'SPRING', this.textures);
        heroTree.position.set(spec.x, hy - 0.16, spec.z);
        heroTree.rotation.y = spec.rotY;
        addShadowDisc(heroTree, 2.9 * spec.scale, this.textures.contactShadow, 0.45);
        heroTree.traverse((o) => {
          if ((o as THREE.Mesh).isMesh) {
            o.castShadow = !this.isSoftwareGl;
            o.receiveShadow = !this.isSoftwareGl;
          }
        });
        menuTreeGroup.add(heroTree);
      }
    }
    this.scene.add(menuTreeGroup);
    this.chunks.set('menu_hero_trees', { key: 'menu_hero_trees', cx: 99, cz: 99, group: menuTreeGroup, nodes: [] });
    this.updateLightingForTime(0.38, 'PLAINS');
  }

  public startWorld(world: WorldSaveData): void {
    this.clearWorldMeshes();
    this.world = JSON.parse(JSON.stringify(world)) as WorldSaveData;
    if (!this.world.season) this.world.season = 'SPRING';
    if (!this.world.vehicles) this.world.vehicles = [];
    this.activeSeason = this.world.season;
    this.destroyedSet = new Set(this.world.destroyedNodes);
    this.mode = 'playing';
    this.deathCause = null;
    this.damageFlash = 0;
    this.lastDamagedPart = null;
    this.velY = 0;
    this.grounded = true;
    this.pilotingVehicleId = null;
    this.keys.clear();
    this.mouseDownLeft = false;
    this.heldGroup.visible = true;
    this.closePanels();

    const groundY = getTerrainHeight(this.world.player.x, this.world.player.z, this.world.seed, this.world.genConfig);
    if (this.world.player.y < groundY + 1.5) {
      this.world.player.y = groundY + 1.8;
    }

    for (const b of this.world.placedBuildings) {
      this.spawnBuildingMesh(b);
    }
    for (const v of this.world.vehicles) {
      this.spawnVehicleMesh(v);
    }

    this.updateChunksAround(this.world.player.x, this.world.player.z);
    this.spawnInitialMobs();
    this.syncHeldItemModel();
    this.emitHud();
  }

  public setPaused(paused: boolean): void {
    if (paused && this.mode === 'playing') {
      this.mode = 'paused';
      this.keys.clear();
      this.mouseDownLeft = false;
      this.draggingLook = false;
      document.exitPointerLock?.();
    } else if (!paused && this.mode === 'paused') {
      this.mode = 'playing';
      this.lastTime = performance.now();
    }
  }

  public saveAndReturnToMenu(): void {
    if (this.world) {
      this.persistWorldNow();
    }
    this.loadMenuWorld();
  }

  public respawnPlayer(): void {
    if (!this.world) return;
    const spawnY = getTerrainHeight(0, 8, this.world.seed, this.world.genConfig);
    this.world.player.x = 0;
    this.world.player.y = spawnY + 1.8;
    this.world.player.z = 8;
    this.world.player.yaw = 0;
    this.world.player.pitch = -0.02;
    this.world.player.hp = this.world.player.maxHp;
    this.world.player.hunger = 100;
    this.world.player.stamina = 100;
    this.world.player.temperature = 37.0;
    this.world.player.bodyParts = createFullBodyParts();
    this.pilotingVehicleId = null;
    this.deathCause = null;
    this.mode = 'playing';
    this.velY = 0;
    this.damageFlash = 0;
    this.lastDamagedPart = null;
    this.keys.clear();
    this.updateChunksAround(0, 8);
    this.persistWorldNow();
    this.emitHud();
  }

  public persistWorldNow(): void {
    if (!this.world) return;
    this.world.destroyedNodes = Array.from(this.destroyedSet);
    saveWorld(this.world);
  }

  private getActiveSeedAndCfg() {
    if (this.world) return { seed: this.world.seed, cfg: this.world.genConfig };
    return { seed: this.menuSeed, cfg: this.menuConfig };
  }

  private rebuildChunksForSeason(): void {
    const { seed, cfg } = this.getActiveSeedAndCfg();
    const keys = Array.from(this.chunks.values()).map((c) => ({ cx: c.cx, cz: c.cz }));
    for (const ch of this.chunks.values()) {
      this.scene.remove(ch.group);
      this.disposeObject(ch.group);
    }
    this.chunks.clear();
    for (const { cx, cz } of keys) {
      this.buildChunk(cx, cz, seed, cfg, this.activeSeason);
    }
  }

  private updateChunksAround(px: number, pz: number): void {
    const { seed, cfg } = this.getActiveSeedAndCfg();
    const curCx = Math.floor(px / CHUNK_SIZE);
    const curCz = Math.floor(pz / CHUNK_SIZE);
    const radius = Math.min(this.settings.renderDistance, this.isSoftwareGl ? 2 : this.settings.renderDistance);
    const needed = new Set<string>();

    for (let cx = curCx - radius; cx <= curCx + radius; cx++) {
      for (let cz = curCz - radius; cz <= curCz + radius; cz++) {
        const key = `${cx}_${cz}`;
        needed.add(key);
        if (!this.chunks.has(key)) {
          this.buildChunk(cx, cz, seed, cfg, this.activeSeason);
        }
      }
    }

    for (const [key, ch] of this.chunks.entries()) {
      if (!needed.has(key)) {
        this.scene.remove(ch.group);
        this.disposeObject(ch.group);
        this.chunks.delete(key);
      }
    }

    // Load/unload ground structures
    const cellX = Math.floor(px / STRUCTURE_CELL_SIZE);
    const cellZ = Math.floor(pz / STRUCTURE_CELL_SIZE);
    const structRange = Math.max(1, Math.ceil((radius * CHUNK_SIZE) / STRUCTURE_CELL_SIZE));
    const neededStructs = new Set<string>();

    for (let sx = cellX - structRange; sx <= cellX + structRange; sx++) {
      for (let sz = cellZ - structRange; sz <= cellZ + structRange; sz++) {
        const st = getStructureForCell(sx, sz, seed, cfg);
        if (!st) continue;
        neededStructs.add(st.id);
        if (!this.structures.has(st.id)) {
          const opened = this.world?.openedChests.includes(st.id) ?? false;
          const mesh = buildStructureModel(st, this.textures, opened);
          mesh.position.set(st.x, st.y, st.z);
          this.scene.add(mesh);
          let chestMesh: THREE.Object3D | undefined;
          mesh.traverse((o) => {
            if (o.userData.isStructureChest) chestMesh = o;
          });
          this.structures.set(st.id, { data: st, mesh, chestMesh });

          if (this.world && DIFFICULTIES[this.world.difficulty].hostilesEnabled && st.id !== 'struct_0_0') {
            if (st.hasMiniboss) {
              this.spawnMob('warden', st.x + 2, st.z + 5.5);
            } else if (st.kind === 'enemy_camp' || st.kind === 'ancient_ruin') {
              this.spawnMob(st.biome === 'DESERT' ? 'marauder' : 'brute', st.x - 2, st.z + 4.5);
            }
          }
        }
      }
    }

    for (const [id, st] of this.structures.entries()) {
      if (!neededStructs.has(id)) {
        this.scene.remove(st.mesh);
        this.disposeObject(st.mesh);
        this.structures.delete(id);
      }
    }

    // Load/unload Floating Sky Islands!
    const nearIslands = getFloatingIslandsNear(px, pz, seed);
    const neededIslands = new Set<string>();
    for (const isl of nearIslands) {
      neededIslands.add(isl.id);
      if (!this.skyIslands.has(isl.id)) {
        const opened = this.world?.openedChests.includes(isl.id) ?? false;
        const mesh = buildFloatingIslandModel(isl, this.textures, opened);
        mesh.position.set(isl.x, isl.y, isl.z);
        this.scene.add(mesh);
        let chestMesh: THREE.Object3D | undefined;
        mesh.traverse((o) => {
          if (o.userData.isSkyChest) chestMesh = o;
        });
        this.skyIslands.set(isl.id, { data: isl, mesh, chestMesh });
      }
    }
    for (const [id, isl] of this.skyIslands.entries()) {
      if (!neededIslands.has(id)) {
        this.scene.remove(isl.mesh);
        this.disposeObject(isl.mesh);
        this.skyIslands.delete(id);
      }
    }
  }

  private buildChunk(
    cx: number,
    cz: number,
    seed: number,
    cfg: WorldSaveData['genConfig'],
    season: SeasonId
  ): void {
    const key = `${cx}_${cz}`;
    const group = new THREE.Group();
    const ox = cx * CHUNK_SIZE;
    const oz = cz * CHUNK_SIZE;

    const geo = new THREE.PlaneGeometry(CHUNK_SIZE, CHUNK_SIZE, CHUNK_SEGMENTS, CHUNK_SEGMENTS);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);

    for (let i = 0; i < pos.count; i++) {
      const wx = ox + pos.getX(i) + CHUNK_SIZE / 2;
      const wz = oz + pos.getZ(i) + CHUNK_SIZE / 2;
      const wy = getTerrainHeight(wx, wz, seed, cfg);
      pos.setY(i, wy);
      const [r, g, b] = getBlendedTerrainColor(wx, wz, seed, cfg, season);
      _colorTmp.setRGB(r, g, b, THREE.SRGBColorSpace);
      colors[i * 3] = _colorTmp.r;
      colors[i * 3 + 1] = _colorTmp.g;
      colors[i * 3 + 2] = _colorTmp.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const terrainMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: this.textures.terrainAlbedo,
      roughness: 0.92,
      metalness: 0.0,
      envMapIntensity: 0.18,
      bumpMap: this.textures.terrainBump,
      bumpScale: 0.62,
    });
    const terrainMesh = new THREE.Mesh(geo, terrainMat);
    terrainMesh.position.set(ox + CHUNK_SIZE / 2, 0, oz + CHUNK_SIZE / 2);
    terrainMesh.receiveShadow = !this.isSoftwareGl;
    group.add(terrainMesh);

    // Exact bilinear height sampler matching rendered chunk triangles so zero objects ever float!
    const step = CHUNK_SIZE / CHUNK_SEGMENTS;
    const sampleGridY = (wx: number, wz: number): number => {
      const lx = THREE.MathUtils.clamp((wx - ox) / step, 0, CHUNK_SEGMENTS - 0.0001);
      const lz = THREE.MathUtils.clamp((wz - oz) / step, 0, CHUNK_SEGMENTS - 0.0001);
      const ix = Math.floor(lx);
      const iz = Math.floor(lz);
      const fx = lx - ix;
      const fz = lz - iz;
      const stride = CHUNK_SEGMENTS + 1;
      const y00 = pos.getY(iz * stride + ix);
      const y10 = pos.getY(iz * stride + ix + 1);
      const y01 = pos.getY((iz + 1) * stride + ix);
      const y11 = pos.getY((iz + 1) * stride + ix + 1);
      return (y00 * (1 - fx) + y10 * fx) * (1 - fz) + (y01 * (1 - fx) + y11 * fx) * fz;
    };

    const nodes: ResourceNodeRuntime[] = [];
    const centerSample = sampleBiome(ox + CHUNK_SIZE / 2, oz + CHUNK_SIZE / 2, seed, cfg);
    const bDef = BIOMES[centerSample.biome];

    // Dense instanced ground clutter: lush 5-blade grass tufts, woodland ferns, wildflowers, river pebbles!
    const grassMatrices: THREE.Matrix4[] = [];
    const grassColors: THREE.Color[] = [];
    const fernMatrices: THREE.Matrix4[] = [];
    const fernColors: THREE.Color[] = [];
    const flowerMatrices: THREE.Matrix4[] = [];
    const flowerColors: THREE.Color[] = [];
    const pebbleMatrices: THREE.Matrix4[] = [];
    const flowerPalette = ['#f7d969', '#f08ea0', '#7ebcf2', '#d2a8ed', '#fcfaf2'];

    const clutterAttempts = 440;
    for (let i = 0; i < clutterAttempts; i++) {
      const gx = ox + hash2D(cx * 53 + i, cz * 7, seed + 801) * CHUNK_SIZE;
      const gz = oz + hash2D(cx * 11, cz * 47 + i, seed + 809) * CHUNK_SIZE;
      const gy = sampleGridY(gx, gz);
      if (gy < WATER_LEVEL + 0.16) continue;
      const slope = getTerrainSlope(gx, gz, seed, cfg);
      if (slope > 0.44 || gy > 8.6) continue; // Keep high snow caps & cliff rock faces clean!

      const gb = sampleBiome(gx, gz, seed, cfg).biome;
      const roll = hash2D(i * 3, cx * 17 + cz, seed + 821);
      const nearShore = gy < WATER_LEVEL + 0.65;

      if (nearShore && roll < 0.45) {
        const sc = 0.65 + hash2D(i, cz * 3, seed + 827) * 0.85;
        _euler.set(0, hash2D(cx, i, seed + 829) * Math.PI * 2, 0);
        _quat.setFromEuler(_euler);
        _mat4.compose(_vec3A.set(gx, gy - 0.02, gz), _quat, _vec3B.set(sc, sc * 0.72, sc));
        pebbleMatrices.push(_mat4.clone());
      } else if (roll < 0.045) {
        const sc = 0.6 + hash2D(i, cz * 3, seed + 827) * 0.65;
        _euler.set(0, hash2D(cx, i, seed + 829) * Math.PI * 2, 0);
        _quat.setFromEuler(_euler);
        _mat4.compose(_vec3A.set(gx, gy - 0.01, gz), _quat, _vec3B.set(sc, sc * 0.7, sc));
        pebbleMatrices.push(_mat4.clone());
      } else if (gb !== 'DESERT' && gb !== 'SNOWY_MOUNTAINS' && season !== 'WINTER') {
        const sc = 0.78 + hash2D(i, cx + cz, seed + 839) * 0.82;
        _euler.set(0, hash2D(cx + i, cz, seed + 853) * Math.PI * 2, 0);
        _quat.setFromEuler(_euler);

        if (roll > 0.90 && (gb === 'PLAINS' || gb === 'FOREST' || gb === 'HIGHLAND_PEAKS' || gb === 'JUNGLE')) {
          _mat4.compose(_vec3A.set(gx, gy - 0.02, gz), _quat, _vec3B.set(sc * 0.95, sc * 0.9, sc * 0.95));
          fernMatrices.push(_mat4.clone());
          fernColors.push(new THREE.Color(season === 'AUTUMN' ? '#8c6d2c' : roll > 0.95 ? '#356b26' : '#4a8532'));
        } else {
          _mat4.compose(_vec3A.set(gx, gy - 0.04, gz), _quat, _vec3B.set(sc, sc * (0.85 + roll * 0.55), sc));
          grassMatrices.push(_mat4.clone());

          const gHex =
            season === 'AUTUMN'
              ? roll > 0.55 ? '#9c7834' : '#736e2c'
              : season === 'SUMMER'
                ? roll > 0.5 ? '#5c8a36' : '#6e943d'
                : gb === 'SAVANNA'
                  ? '#9c9240'
                  : gb === 'DARK_FOREST'
                    ? '#233b22'
                    : roll > 0.62 ? '#4d8a30' : roll > 0.3 ? '#3b7325' : '#639e38';
          grassColors.push(new THREE.Color(gHex));

          if (roll > 0.76 && (gb === 'PLAINS' || gb === 'FOREST' || gb === 'HIGHLAND_PEAKS')) {
            _mat4.compose(_vec3A.set(gx + 0.08, gy + 0.32 * sc, gz - 0.04), _quat, _vec3B.set(0.95, 0.72, 0.95));
            flowerMatrices.push(_mat4.clone());
            flowerColors.push(new THREE.Color(flowerPalette[Math.floor(hash2D(i * 11, cx, seed + 863) * flowerPalette.length)]));
          }
        }
      }
    }

    if (grassMatrices.length > 0) {
      const grassMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        vertexColors: true,
        roughness: 0.92,
        side: THREE.DoubleSide,
        envMapIntensity: 0.14,
      });
      const gm = new THREE.InstancedMesh(this.grassGeo, grassMat, grassMatrices.length);
      for (let i = 0; i < grassMatrices.length; i++) {
        gm.setMatrixAt(i, grassMatrices[i]);
        gm.setColorAt(i, grassColors[i]);
      }
      gm.instanceMatrix.needsUpdate = true;
      if (gm.instanceColor) gm.instanceColor.needsUpdate = true;
      group.add(gm);
    }

    if (fernMatrices.length > 0) {
      const fernMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.9,
        side: THREE.DoubleSide,
        envMapIntensity: 0.14,
      });
      const fm = new THREE.InstancedMesh(this.fernGeo, fernMat, fernMatrices.length);
      for (let i = 0; i < fernMatrices.length; i++) {
        fm.setMatrixAt(i, fernMatrices[i]);
        fm.setColorAt(i, fernColors[i]);
      }
      fm.instanceMatrix.needsUpdate = true;
      if (fm.instanceColor) fm.instanceColor.needsUpdate = true;
      group.add(fm);
    }

    if (flowerMatrices.length > 0) {
      const fm = new THREE.InstancedMesh(
        this.flowerGeo,
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65 }),
        flowerMatrices.length
      );
      for (let i = 0; i < flowerMatrices.length; i++) {
        fm.setMatrixAt(i, flowerMatrices[i]);
        fm.setColorAt(i, flowerColors[i]);
      }
      fm.instanceMatrix.needsUpdate = true;
      if (fm.instanceColor) fm.instanceColor.needsUpdate = true;
      group.add(fm);
    }

    if (pebbleMatrices.length > 0) {
      const pm = new THREE.InstancedMesh(
        this.pebbleGeo,
        new THREE.MeshStandardMaterial({ color: '#6e7378', roughness: 0.92 }),
        pebbleMatrices.length
      );
      for (let i = 0; i < pebbleMatrices.length; i++) {
        pm.setMatrixAt(i, pebbleMatrices[i]);
      }
      pm.instanceMatrix.needsUpdate = true;
      group.add(pm);
    }

    // Tree placement (keeping spawn clearing & watchtower river sightline open!)
    const maxTrees = Math.round(5 + bDef.treeDensity * 9);
    for (let i = 0; i < maxTrees; i++) {
      const rx = ox + 2 + hash2D(cx * 31 + i, cz * 17, seed + 201) * (CHUNK_SIZE - 4);
      const rz = oz + 2 + hash2D(cx * 19, cz * 29 + i, seed + 211) * (CHUNK_SIZE - 4);
      if (Math.hypot(rx, rz - 8) < 12.2) continue;
      if (Math.abs(rx) < 8.5 && rz < 14 && rz > -34) continue;
      if (getRiverFactor(rx, rz, seed) > 0.14) continue;
      if (getTerrainSlope(rx, rz, seed, cfg) > 0.36) continue;
      const nodeId = `${key}_t_${i}`;
      if (this.destroyedSet.has(nodeId)) continue;

      const b = sampleBiome(rx, rz, seed, cfg).biome;
      const wy = sampleGridY(rx, rz);
      if (wy < WATER_LEVEL + 0.35 || wy > 14.5) continue;

      const scale = 0.88 + hash2D(i, cx + cz, seed + 233) * 0.44;
      const mesh = buildTreeModel(b, scale, hash2D(cx + i, cz, seed + 251), season, this.textures);
      mesh.position.set(rx, wy - 0.14, rz);
      mesh.rotation.y = hash2D(i, cz, seed + 271) * Math.PI * 2;
      addShadowDisc(mesh, 2.6 * scale, this.textures.contactShadow, 0.42);
      mesh.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) {
          o.castShadow = !this.isSoftwareGl;
          o.receiveShadow = !this.isSoftwareGl;
        }
      });
      group.add(mesh);

      let canopy: THREE.Object3D | undefined;
      mesh.traverse((o) => {
        if (o.userData.isCanopy) canopy = o;
      });
      nodes.push({
        id: nodeId,
        chunkKey: key,
        kind: b === 'DESERT' ? 'cactus' : 'tree',
        x: rx,
        y: wy,
        z: rz,
        radius: 0.65 * scale,
        hp: b === 'DESERT' ? 40 : 58,
        maxHp: b === 'DESERT' ? 40 : 58,
        mesh,
        hitTimer: 0,
        canopy,
      });
    }

    // Resource nodes: stone, coal, iron, berries, fiber, flax (string!), reeds (string!), twigs (wood/stick!)
    const maxRes = Math.round(5 + bDef.rockDensity * 7);
    for (let i = 0; i < maxRes; i++) {
      const rx = ox + 2 + hash2D(cx * 13 + i, cz * 41, seed + 401) * (CHUNK_SIZE - 4);
      const rz = oz + 2 + hash2D(cx * 23, cz * 11 + i, seed + 419) * (CHUNK_SIZE - 4);
      if (Math.hypot(rx, rz - 8) < 4.5) continue;
      if (getTerrainSlope(rx, rz, seed, cfg) > 0.34) continue;
      const nodeId = `${key}_r_${i}`;
      if (this.destroyedSet.has(nodeId)) continue;

      const wy = sampleGridY(rx, rz);
      if (wy < WATER_LEVEL - 0.15) continue;
      const nearShore = wy >= WATER_LEVEL - 0.1 && wy <= WATER_LEVEL + 0.85;

      const b = sampleBiome(rx, rz, seed, cfg).biome;
      const kindRoll = hash2D(cx + i * 3, cz * 7, seed + 439);
      let kind: ResourceNodeRuntime['kind'] = 'stone';
      if (nearShore && kindRoll < 0.72) kind = 'reeds';
      else if (b === 'SNOWY_MOUNTAINS' && kindRoll < 0.22) kind = 'frost_shard';
      else if (b === 'SWAMP' && kindRoll < 0.25) kind = 'bog_resin';
      else if (kindRoll < 0.18) kind = 'twigs';
      else if (kindRoll < 0.34) kind = 'flax';
      else if (kindRoll < 0.48) kind = 'berries';
      else if (kindRoll < 0.58) kind = 'fiber';
      else if (kindRoll < 0.58 + bDef.coalChance * 0.22) kind = 'coal';
      else if (kindRoll < 0.74 + bDef.ironChance * 0.26) kind = 'iron_ore';

      const scale = 0.82 + hash2D(cx, i + cz, seed + 457) * 0.42;
      const mesh = buildResourceNodeModel(kind, scale, this.textures);
      const isBoulder = kind === 'stone' || kind === 'coal' || kind === 'iron_ore' || kind === 'bog_resin';
      mesh.position.set(rx, wy - (kind === 'twigs' ? 0.015 : isBoulder ? 0.18 : 0.06), rz);
      mesh.rotation.y = hash2D(i * 5, cx, seed + 467) * Math.PI * 2;
      addShadowDisc(mesh, (kind === 'twigs' || kind === 'flax' ? 0.65 : 1.05) * scale, this.textures.contactShadow, 0.52);
      group.add(mesh);

      const maxHp =
        kind === 'twigs' || kind === 'flax' || kind === 'reeds' || kind === 'berries' || kind === 'fiber'
          ? 14
          : kind === 'iron_ore' ? 78 : kind === 'coal' ? 58 : 48;
      nodes.push({
        id: nodeId,
        chunkKey: key,
        kind,
        x: rx,
        y: wy,
        z: rz,
        radius: kind === 'twigs' || kind === 'flax' || kind === 'reeds' || kind === 'berries' || kind === 'fiber' ? 0.5 : 0.9 * scale,
        hp: maxHp,
        maxHp,
        mesh,
        hitTimer: 0,
      });
    }

    // Guarantee starter twigs, flax, and berries right in the spawn chunk (0,0) strictly flush on terrain!
    if (cx === 0 && cz === 0) {
      const guaranteed: Array<{ id: string; kind: ResourceNodeKind; x: number; z: number }> = [
        { id: 'spawn_twigs_1', kind: 'twigs', x: -3.2, z: 3.8 },
        { id: 'spawn_twigs_2', kind: 'twigs', x: 3.8, z: 2.6 },
        { id: 'spawn_flax_1', kind: 'flax', x: -5.6, z: 1.5 },
        { id: 'spawn_flax_2', kind: 'flax', x: 5.8, z: 4.5 },
        { id: 'spawn_berries_1', kind: 'berries', x: 7.0, z: 0.4 },
      ];
      for (const item of guaranteed) {
        if (this.destroyedSet.has(item.id)) continue;
        const wy = sampleGridY(item.x, item.z);
        const mesh = buildResourceNodeModel(item.kind, 1.0, this.textures);
        mesh.position.set(item.x, wy - (item.kind === 'twigs' ? 0.015 : 0.05), item.z);
        addShadowDisc(mesh, item.kind === 'berries' ? 0.95 : 0.68, this.textures.contactShadow, 0.55);
        group.add(mesh);
        nodes.push({
          id: item.id,
          chunkKey: key,
          kind: item.kind,
          x: item.x,
          y: wy,
          z: item.z,
          radius: 0.5,
          hp: 12,
          maxHp: 12,
          mesh,
          hitTimer: 0,
        });
      }
    }

    this.scene.add(group);
    this.chunks.set(key, { key, cx, cz, group, nodes });
  }

  private spawnBuildingMesh(b: PlacedBuilding): void {
    const mesh = buildBuildingMesh(b.kind, this.textures, Boolean(b.isOpen));
    mesh.position.set(b.x, b.y, b.z);
    mesh.rotation.y = b.rotation * (Math.PI / 2);
    mesh.userData.buildingId = b.id;
    mesh.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.castShadow = !this.isSoftwareGl;
        o.receiveShadow = !this.isSoftwareGl;
      }
    });
    this.scene.add(mesh);
    this.buildings.set(b.id, { data: b, mesh });
  }

  private spawnVehicleMesh(v: SavedVehicle): void {
    const mesh = v.kind === 'flying_boat' ? buildFlyingBoatModel(this.textures) : buildBoatModel(this.textures);
    mesh.position.set(v.x, v.y, v.z);
    mesh.rotation.y = v.yaw;
    this.scene.add(mesh);
    this.vehicles.set(v.id, { data: v, mesh });
  }

  private spawnInitialMobs(): void {
    if (!this.world) return;
    // Diverse lively wildlife placed on dry sunny meadows, river, and highland slopes!
    this.spawnMob('deer', 13.5, -6.5);
    this.spawnMob('rabbit', 4.6, 3.2);
    this.spawnMob('boar', 18, -14);
    this.spawnMob('duck', -12, -12.5); // Swimming on the spawn river!
    this.spawnMob('duck', -25, -7); // Swimming on the scenic lake!
    this.spawnMob('ram', 16, -42); // Highland slopes!

    const cfg = DIFFICULTIES[this.world.difficulty];
    if (cfg.hostilesEnabled) {
      this.spawnMob('spider', -20, 4); // Drops silk string!
      this.spawnMob('wolf', 28, -24);
      this.spawnMob('stalker', -40, -34); // Lurks deeper beyond the river ridge
    }
  }

  private spawnMob(type: MobRuntime['type'], x: number, z: number): void {
    if (!this.world || this.mobs.length >= 26) return;
    const isDuck = type === 'duck';
    let sx = x;
    let sz = z;
    let rawY = getTerrainHeight(sx, sz, this.world.seed, this.world.genConfig);
    if (!isDuck && rawY < WATER_LEVEL + 0.35) {
      // Spiral search for nearby dry meadow bank so land wildlife never spawns underwater!
      let found = false;
      for (let r = 2; r <= 24 && !found; r += 2) {
        for (let a = 0; a < 12; a++) {
          const ang = (a / 12) * Math.PI * 2;
          const tx = x + Math.cos(ang) * r;
          const tz = z + Math.sin(ang) * r;
          const ty = getTerrainHeight(tx, tz, this.world.seed, this.world.genConfig);
          if (ty >= WATER_LEVEL + 0.42 && getTerrainSlope(tx, tz, this.world.seed, this.world.genConfig) < 0.48) {
            sx = tx;
            sz = tz;
            rawY = ty;
            found = true;
            break;
          }
        }
      }
      if (!found) return;
    }
    const y = isDuck ? Math.max(WATER_LEVEL - 0.1, rawY) : rawY;
    const mesh = buildCreatureModel(type, this.textures);
    mesh.position.set(sx, y, sz);
    this.scene.add(mesh);

    const stats: Record<
      MobRuntime['type'],
      { name: string; hp: number; dmg: number; spd: number; ai: MobRuntime['aiPolicy']; hostile: boolean; r: number; aquatic?: boolean }
    > = {
      deer: { name: 'Forest Stag', hp: 40, dmg: 0, spd: 5.2, ai: 'passive', hostile: false, r: 0.7 },
      boar: { name: 'Wild Boar', hp: 52, dmg: 0, spd: 4.4, ai: 'passive', hostile: false, r: 0.72 },
      duck: { name: 'River Duck', hp: 18, dmg: 0, spd: 2.8, ai: 'passive', hostile: false, r: 0.45, aquatic: true },
      ram: { name: 'Highland Ram', hp: 58, dmg: 0, spd: 4.2, ai: 'passive', hostile: false, r: 0.7 },
      rabbit: { name: 'Woodland Hare', hp: 16, dmg: 0, spd: 6.2, ai: 'passive', hostile: false, r: 0.35 },
      spider: { name: 'Forest Spider', hp: 44, dmg: 10, spd: 4.8, ai: 'flanker', hostile: true, r: 0.65 },
      wolf: { name: 'Timber Wolf', hp: 62, dmg: 12, spd: 5.5, ai: 'chaser', hostile: true, r: 0.68 },
      stalker: { name: 'Night Stalker', hp: 78, dmg: 15, spd: 4.8, ai: 'flanker', hostile: true, r: 0.65 },
      brute: { name: 'Stone Brute', hp: 110, dmg: 22, spd: 4.2, ai: 'charger', hostile: true, r: 0.85 },
      crawler: { name: 'Bog Crawler', hp: 65, dmg: 14, spd: 4.5, ai: 'flanker', hostile: true, r: 0.75 },
      marauder: { name: 'Dune Marauder', hp: 85, dmg: 16, spd: 4.7, ai: 'charger', hostile: true, r: 0.68 },
      warden: { name: 'Iron Warden', hp: 240, dmg: 30, spd: 4.1, ai: 'boss', hostile: true, r: 1.05 },
    };
    const st = stats[type];

    this.mobs.push({
      id: `mob_${Date.now()}_${Math.floor(Math.random() * 99999)}`,
      type,
      name: st.name,
      aiPolicy: st.ai,
      hostile: st.hostile,
      aquatic: st.aquatic,
      hp: st.hp,
      maxHp: st.hp,
      damage: st.dmg,
      speed: st.spd,
      x: sx,
      y,
      z: sz,
      yaw: Math.random() * Math.PI * 2,
      homeX: sx,
      homeZ: sz,
      stateTimer: 1 + Math.random() * 2,
      wanderAngle: Math.random() * Math.PI * 2,
      attackCooldown: 0.8,
      windupTimer: 0,
      hitFlash: 0,
      koTimer: 0,
      flankDir: Math.random() > 0.5 ? 1 : -1,
      mesh,
      radius: st.r,
      stridePhase: Math.random() * 6,
    });
  }

  private syncHeldItemModel(): void {
    if (!this.world) return;
    const slot = this.world.player.hotbar[this.world.player.selectedHotbar];
    const nextId = slot?.itemId || null;
    if (nextId === this.heldItemId) return;
    this.heldItemId = nextId;

    while (this.heldGroup.children.length > 0) {
      const c = this.heldGroup.children[0];
      this.heldGroup.remove(c);
      this.disposeObject(c);
    }

    if (!nextId) return;
    const def = getItemDef(nextId);
    const { group, rotation } = buildToolModel(def, this.textures);
    this.heldGroup.add(group);
    this.heldBaseRotX = rotation[0];
    this.heldBaseRotY = rotation[1];
    this.heldBaseRotZ = rotation[2];
    this.heldGroup.rotation.set(rotation[0], rotation[1], rotation[2]);
  }

  private emitParticles(x: number, y: number, z: number, colorHex: string, count: number, speed = 3.6): void {
    _colorTmp.set(colorHex);
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % this.particleCount;
      p.active = true;
      p.x = x;
      p.y = y;
      p.z = z;
      p.vx = (Math.random() - 0.5) * speed * 2;
      p.vy = Math.random() * speed * 1.4 + 1.2;
      p.vz = (Math.random() - 0.5) * speed * 2;
      p.life = 0;
      p.maxLife = 0.38 + Math.random() * 0.35;
      p.color.copy(_colorTmp);
      p.size = 0.65 + Math.random() * 0.8;
    }
  }

  private tryPlaceVehicle(kind: 'boat' | 'flying_boat'): void {
    if (!this.world) return;
    this.camera.getWorldDirection(_dir);
    const px = this.world.player.x + _dir.x * 4.5;
    const pz = this.world.player.z + _dir.z * 4.5;
    const terrainY = getTerrainHeight(px, pz, this.world.seed, this.world.genConfig);

    if (kind === 'boat' && terrainY > WATER_LEVEL + 0.85 && getRiverFactor(px, pz, this.world.seed) < 0.14) {
      this.showToast('Place the Timber Boat closer to a river or lake!', 'warn');
      return;
    }
    const y = kind === 'boat' ? WATER_LEVEL - 0.12 : Math.max(terrainY + 0.6, WATER_LEVEL + 1.0);
    const vData: SavedVehicle = {
      id: `veh_${Date.now()}_${Math.floor(Math.random() * 9999)}`,
      kind,
      x: px,
      y,
      z: pz,
      yaw: this.world.player.yaw,
    };
    this.world.vehicles.push(vData);
    this.spawnVehicleMesh(vData);

    const idx = this.world.player.selectedHotbar;
    const slot = this.world.player.hotbar[idx];
    if (slot) {
      slot.quantity -= 1;
      if (slot.quantity <= 0) this.world.player.hotbar[idx] = null;
    }
    audio.playBuildPlace();
    this.showToast(
      kind === 'flying_boat'
        ? 'Skyship Airboat launched! Press E to board & SPACE to fly!'
        : 'Timber Boat launched! Press E to board and sail!',
      'success'
    );
    this.syncHeldItemModel();
    this.emitHud();
  }

  private castFishingRod(): void {
    if (!this.world) return;
    this.camera.getWorldDirection(_dir);
    const castDist = 7.5;
    const bx = this.world.player.x + _dir.x * castDist;
    const bz = this.world.player.z + _dir.z * castDist;
    const canFish = isNearWater(bx, bz, this.world.seed, this.world.genConfig) || isNearWater(this.world.player.x, this.world.player.z, this.world.seed, this.world.genConfig);
    if (!canFish) {
      this.showToast('Cast your Fishing Rod toward a river or lake!', 'warn');
      return;
    }
    this.fishingBobberPos.set(bx, WATER_LEVEL + 0.04, bz);
    this.bobberMesh.position.copy(this.fishingBobberPos);
    this.bobberMesh.visible = true;
    this.fishingLine.visible = true;
    audio.playSplash();
    this.emitParticles(bx, WATER_LEVEL + 0.1, bz, '#d9f2ff', 10, 2.8);

    const roll = Math.random();
    const fishDef =
      roll < 0.16
        ? { id: 'golden_carp', name: 'Golden Carp', rarity: 'rare' as const, w: 0.2 }
        : roll < 0.52
          ? { id: 'raw_salmon', name: 'Silver Salmon', rarity: 'uncommon' as const, w: 0.25 }
          : { id: 'raw_trout', name: 'River Trout', rarity: 'common' as const, w: 0.3 };

    this.fishingCatchItemId = fishDef.id;
    this.fishingBiteTimer = 1.6 + Math.random() * 1.8;
    this.fishingFishTarget = 0.5;
    this.fishingFishTimer = 0.8;
    this.fishingFishVel = 0;
    this.fishingBarVel = 0;
    this.fishingState = {
      active: true,
      phase: 'waiting',
      fishName: fishDef.name,
      fishRarity: fishDef.rarity,
      fishPos: 0.5,
      barPos: 0.45,
      barWidth: fishDef.w,
      progress: 26,
      holding: false,
    };
    this.emitHud();
  }

  private stepFishingMinigame(dt: number): void {
    if (!this.fishingState || !this.world) return;
    const f = this.fishingState;

    // Update 3D bobber & fishing line
    const bobOffset = f.phase === 'reeling' ? Math.sin(this.elapsedTotal * 18) * 0.16 : Math.sin(this.elapsedTotal * 3.5) * 0.05;
    this.bobberMesh.position.set(this.fishingBobberPos.x, WATER_LEVEL + bobOffset, this.fishingBobberPos.z);

    this.camera.getWorldDirection(_dir);
    const tipX = this.camera.position.x + _dir.x * 1.2 + Math.cos(this.world.player.yaw) * 0.35;
    const tipY = this.camera.position.y - 0.1;
    const tipZ = this.camera.position.z + _dir.z * 1.2 - Math.sin(this.world.player.yaw) * 0.35;
    const posAttr = this.fishingLine.geometry.attributes.position as THREE.BufferAttribute;
    posAttr.setXYZ(0, tipX, tipY, tipZ);
    posAttr.setXYZ(1, this.bobberMesh.position.x, this.bobberMesh.position.y, this.bobberMesh.position.z);
    posAttr.needsUpdate = true;

    if (f.phase === 'waiting') {
      this.fishingBiteTimer -= dt;
      if (this.fishingBiteTimer <= 0) {
        f.phase = 'reeling';
        audio.playSplash();
        this.emitParticles(this.bobberMesh.position.x, WATER_LEVEL + 0.12, this.bobberMesh.position.z, '#e8f7ff', 14, 3.8);
        this.showToast('Bite! Hold SPACE or Click to reel it in!', 'info');
      }
      return;
    }

    // Interactive reeling bar physics
    this.fishingFishTimer -= dt;
    if (this.fishingFishTimer <= 0) {
      this.fishingFishTimer = 0.65 + Math.random() * 1.1;
      this.fishingFishTarget = 0.12 + Math.random() * 0.76;
    }
    const dartSpeed = f.fishRarity === 'rare' ? 3.2 : f.fishRarity === 'uncommon' ? 2.4 : 1.9;
    this.fishingFishVel += (this.fishingFishTarget - f.fishPos) * dartSpeed * 3.5 * dt;
    this.fishingFishVel *= Math.pow(0.18, dt);
    f.fishPos = THREE.MathUtils.clamp(f.fishPos + this.fishingFishVel * dt, 0.05, 0.95);

    const accel = f.holding ? 2.15 : -1.85;
    this.fishingBarVel += accel * dt;
    this.fishingBarVel *= Math.pow(0.15, dt);
    f.barPos = THREE.MathUtils.clamp(f.barPos + this.fishingBarVel * dt, f.barWidth / 2, 1 - f.barWidth / 2);

    const inside = Math.abs(f.fishPos - f.barPos) <= f.barWidth / 2 + 0.02;
    if (inside) {
      f.progress = Math.min(100, f.progress + dt * 34);
    } else {
      f.progress = Math.max(0, f.progress - dt * 16);
    }

    if (f.progress >= 100) {
      const added = addItemToSlots(this.world.player.hotbar, this.world.player.inventory, this.fishingCatchItemId, 1);
      this.world.player.hotbar = added.hotbar;
      this.world.player.inventory = added.inventory;
      let extraMsg = '';
      if (Math.random() < 0.35) {
        const sRes = addItemToSlots(this.world.player.hotbar, this.world.player.inventory, 'string', 1);
        this.world.player.hotbar = sRes.hotbar;
        this.world.player.inventory = sRes.inventory;
        extraMsg = ' + 1 String!';
      }
      audio.playCatchSuccess();
      this.damageHeldDurability(1);
      this.showToast(`Caught ${f.fishName}!${extraMsg}`, 'success');
      this.cancelFishing();
    } else if (f.progress <= 0) {
      this.showToast('The fish got away!', 'warn');
      this.cancelFishing();
    }
  }

  private performPrimaryAction(): void {
    if (!this.world || this.attackCooldown > 0) return;
    const heldSlot = this.world.player.hotbar[this.world.player.selectedHotbar];
    const heldDef = heldSlot ? getItemDef(heldSlot.itemId) : null;

    if (heldDef?.vehicleKind) {
      this.tryPlaceVehicle(heldDef.vehicleKind);
      return;
    }

    if (heldDef?.toolType === 'rod') {
      this.castFishingRod();
      return;
    }

    if (heldDef?.buildingKind) {
      this.panels.buildMode = true;
      this.tryPlaceBuilding();
      return;
    }

    if (heldDef && (heldDef.category === 'food' || heldDef.category === 'medical')) {
      this.tryUseHeldConsumable();
      return;
    }

    const atkSpeed = heldDef?.attackSpeed || 1.7;
    this.attackCooldown = 1 / atkSpeed;
    this.swingTimer = 0.24;
    audio.playSwing();

    // 1. Check mob hit in front of camera
    const camPos = this.camera.position;
    this.camera.getWorldDirection(_dir);
    let bestMob: MobRuntime | null = null;
    let bestMobDist = 4.4;

    for (const m of this.mobs) {
      if (m.koTimer > 0) continue;
      _vec3A.set(m.x - camPos.x, m.y + 0.85 - camPos.y, m.z - camPos.z);
      const dist = _vec3A.length();
      if (dist > bestMobDist) continue;
      _vec3A.normalize();
      if (_vec3A.dot(_dir) > 0.72) {
        bestMobDist = dist;
        bestMob = m;
      }
    }

    if (bestMob) {
      const baseDmg = heldDef?.attackDamage || 7;
      const bodyMods = computeBodyPartModifiers(this.world.player.bodyParts, this.world.difficulty);
      const dmg = Math.max(2, Math.round(baseDmg * bodyMods.attackDamageMult));
      bestMob.hp -= dmg;
      bestMob.hitFlash = 0.14;
      bestMob.x += _dir.x * 0.65;
      bestMob.z += _dir.z * 0.65;
      this.hitstopTimer = 0.045;
      this.trauma = Math.min(1, this.trauma + 0.22);
      audio.playHitEnemy();
      this.emitParticles(bestMob.x, bestMob.y + 0.9, bestMob.z, '#d9483b', 10, 4.2);
      this.damageHeldDurability(1);

      if (bestMob.hp <= 0) {
        bestMob.hp = 0;
        bestMob.koTimer = 0.42;
        this.world.mobsDefeated++;
        this.grantMobLoot(bestMob);
        this.showToast(`Defeated ${bestMob.name}`, 'success');
      } else if (!bestMob.hostile) {
        bestMob.wanderAngle = Math.atan2(_dir.x, _dir.z);
      }
      this.emitHud();
      return;
    }

    // 2. Check resource node gather
    let bestNode: ResourceNodeRuntime | null = null;
    let bestNodeDist = 4.8;
    for (const ch of this.chunks.values()) {
      for (const n of ch.nodes) {
        _vec3A.set(n.x - camPos.x, n.y + 0.65 - camPos.y, n.z - camPos.z);
        const dist = _vec3A.length();
        if (dist > bestNodeDist) continue;
        _vec3A.normalize();
        if (_vec3A.dot(_dir) > 0.68) {
          bestNodeDist = dist;
          bestNode = n;
        }
      }
    }

    if (bestNode) {
      let power = 11;
      if (heldDef?.gatherPower) {
        const isWood = bestNode.kind === 'tree' || bestNode.kind === 'cactus' || bestNode.kind === 'twigs';
        const isRock =
          bestNode.kind === 'stone' || bestNode.kind === 'coal' || bestNode.kind === 'iron_ore' || bestNode.kind === 'frost_shard' || bestNode.kind === 'sky_crystal' || bestNode.kind === 'bog_resin';
        if (isWood && heldDef.toolType === 'axe') power = 15 * heldDef.gatherPower;
        else if (isRock && heldDef.toolType === 'pickaxe') power = 15 * heldDef.gatherPower;
        else power = 11 * Math.max(1, heldDef.gatherPower * 0.5);
      }

      bestNode.hp -= power;
      bestNode.hitTimer = 0.14;
      this.trauma = Math.min(1, this.trauma + 0.1);
      if (bestNode.kind === 'tree' || bestNode.kind === 'cactus' || bestNode.kind === 'twigs') {
        audio.playChopWood();
        this.emitParticles(bestNode.x, bestNode.y + 0.9, bestNode.z, '#9e6b3f', 7, 3.2);
      } else if (bestNode.kind === 'berries' || bestNode.kind === 'fiber' || bestNode.kind === 'flax' || bestNode.kind === 'reeds' || bestNode.kind === 'vine') {
        audio.playChopWood();
        this.emitParticles(bestNode.x, bestNode.y + 0.5, bestNode.z, '#7ea8e8', 6, 2.8);
      } else {
        audio.playMineStone();
        this.emitParticles(bestNode.x, bestNode.y + 0.7, bestNode.z, bestNode.kind === 'sky_crystal' ? '#6cf5ea' : bestNode.kind === 'coal' ? '#2c3036' : '#969ba0', 8, 3.6);
      }
      this.damageHeldDurability(1);

      if (bestNode.hp <= 0) {
        this.harvestNodeComplete(bestNode);
      }
      this.emitHud();
    }
  }

  private harvestNodeComplete(node: ResourceNodeRuntime): void {
    if (!this.world) return;
    const yieldMult = DIFFICULTIES[this.world.difficulty].resourceYieldMult;
    const qty = (base: number) => Math.max(1, Math.round(base * yieldMult));

    const grants: Array<[string, number]> = [];
    if (node.kind === 'tree') grants.push(['wood', qty(4)], ['fiber', qty(1)]);
    else if (node.kind === 'twigs') grants.push(['wood', qty(2)], ['stick', qty(3)]);
    else if (node.kind === 'flax') grants.push(['string', qty(2)], ['fiber', qty(2)]);
    else if (node.kind === 'reeds') grants.push(['string', qty(2)], ['fiber', qty(2)]);
    else if (node.kind === 'vine') grants.push(['string', qty(3)]);
    else if (node.kind === 'cactus') grants.push(['cactus_fruit', qty(2)], ['fiber', qty(2)]);
    else if (node.kind === 'stone') grants.push(['stone', qty(4)]);
    else if (node.kind === 'coal') grants.push(['coal', qty(3)], ['stone', qty(2)]);
    else if (node.kind === 'iron_ore') grants.push(['iron_ore', qty(3)], ['stone', qty(1)]);
    else if (node.kind === 'berries') grants.push(['berries', qty(3)]);
    else if (node.kind === 'fiber') grants.push(['fiber', qty(3)]);
    else if (node.kind === 'frost_shard') grants.push(['snow_crystal', qty(2)], ['stone', qty(1)]);
    else if (node.kind === 'sky_crystal') grants.push(['sky_crystal', qty(2)], ['string', qty(1)]);
    else if (node.kind === 'bog_resin') grants.push(['swamp_resin', qty(2)], ['coal', qty(1)]);

    const labels: string[] = [];
    for (const [id, amount] of grants) {
      const res = addItemToSlots(this.world.player.hotbar, this.world.player.inventory, id, amount);
      this.world.player.hotbar = res.hotbar;
      this.world.player.inventory = res.inventory;
      labels.push(`+${amount} ${getItemDef(id).name}`);
    }

    this.emitParticles(node.x, node.y + 0.9, node.z, '#e0c078', 14, 4.6);
    this.destroyedSet.add(node.id);
    const ch = this.chunks.get(node.chunkKey);
    if (ch) {
      ch.group.remove(node.mesh);
      this.disposeObject(node.mesh);
      ch.nodes = ch.nodes.filter((n) => n.id !== node.id);
    }
    this.showToast(labels.join(' · '), 'success');
  }

  private grantMobLoot(mob: MobRuntime): void {
    if (!this.world) return;
    const loot: Array<[string, number]> = [];
    if (mob.type === 'duck') loot.push(['feather', 3], ['raw_meat', 1]);
    else if (mob.type === 'ram') loot.push(['wool', 3], ['raw_meat', 2], ['string', 1]);
    else if (mob.type === 'rabbit') loot.push(['hide', 1], ['raw_meat', 1], ['string', 1]);
    else if (mob.type === 'spider') loot.push(['string', 4], ['hide', 1]);
    else if (mob.type === 'deer' || mob.type === 'boar') loot.push(['raw_meat', 2], ['hide', 2], ['bone', 1], ['string', 1]);
    else if (mob.type === 'warden') {
      loot.push(['ancient_sigil', 2], ['warden_blade', 1], ['iron_ingot', 5], ['salve', 2]);
      audio.playDiscovery();
    } else if (mob.type === 'brute') loot.push(['iron_ore', 3], ['bone', 2], ['stone', 3]);
    else {
      loot.push(['hide', 1], ['bone', 2], ['raw_meat', 1], ['string', 1]);
      if (Math.random() < 0.35) loot.push(['bandage', 1]);
    }

    for (const [id, qty] of loot) {
      const res = addItemToSlots(this.world.player.hotbar, this.world.player.inventory, id, qty);
      this.world.player.hotbar = res.hotbar;
      this.world.player.inventory = res.inventory;
    }
  }

  private damageHeldDurability(amount: number): void {
    if (!this.world) return;
    const idx = this.world.player.selectedHotbar;
    const slot = this.world.player.hotbar[idx];
    if (!slot || slot.durability === undefined) return;
    slot.durability = Math.max(0, slot.durability - amount);
    if (slot.durability <= 0) {
      const name = getItemDef(slot.itemId).name;
      this.world.player.hotbar[idx] = null;
      this.syncHeldItemModel();
      this.showToast(`${name} broke!`, 'warn');
    }
  }

  public tryUseHeldConsumable(): void {
    if (!this.world) return;
    const idx = this.world.player.selectedHotbar;
    const slot = this.world.player.hotbar[idx];
    if (!slot) return;
    this.consumeItemAt('hotbar', idx);
  }

  public consumeItemAt(container: 'hotbar' | 'inventory', idx: number): void {
    if (!this.world) return;
    const arr = container === 'hotbar' ? this.world.player.hotbar : this.world.player.inventory;
    const slot = arr[idx];
    if (!slot) return;
    const def = getItemDef(slot.itemId);
    if (def.category !== 'food' && def.category !== 'medical') return;

    if (def.hungerRestore) this.world.player.hunger = Math.min(100, this.world.player.hunger + def.hungerRestore);
    if (def.healthRestore) this.world.player.hp = Math.min(this.world.player.maxHp, this.world.player.hp + def.healthRestore);
    if (def.injuryHeal) this.world.player.bodyParts = healBodyParts(this.world.player.bodyParts, def.injuryHeal);

    slot.quantity -= 1;
    if (slot.quantity <= 0) arr[idx] = null;
    audio.playHeal();
    this.syncHeldItemModel();
    this.showToast(`Used ${def.name}`, 'success');
    this.emitHud();
  }

  private disembarkVehicle(): void {
    if (!this.pilotingVehicleId || !this.world) return;
    const v = this.vehicles.get(this.pilotingVehicleId);
    this.pilotingVehicleId = null;
    if (v) {
      this.world.player.x = v.data.x + Math.cos(v.data.yaw) * 1.6;
      this.world.player.z = v.data.z - Math.sin(v.data.yaw) * 1.6;
      this.world.player.y = Math.max(v.data.y + 1.8, this.getSurfaceHeightAt(this.world.player.x, this.world.player.z, this.world.player.y) + 1.72);
    }
    this.velY = 0;
    this.showToast('Disembarked vessel', 'info');
    this.emitHud();
  }

  public tryInteract(): boolean {
    if (!this.world) return false;
    const px = this.world.player.x;
    const py = this.world.player.y;
    const pz = this.world.player.z;

    // 1. Vehicles (board Boat or Flying Boat!)
    for (const v of this.vehicles.values()) {
      if (Math.hypot(px - v.data.x, pz - v.data.z) < 4.2 && Math.abs(py - v.data.y) < 4.2) {
        this.pilotingVehicleId = v.data.id;
        this.showToast(
          v.data.kind === 'flying_boat'
            ? 'Piloting Skyship! WASD Fly · SPACE Up · SHIFT Down · E Exit'
            : 'Sailing Boat! WASD Steer · E Exit',
          'info'
        );
        this.emitHud();
        return true;
      }
    }

    // 2. Floating Sky Island chests
    for (const isl of this.skyIslands.values()) {
      if (!isl.data.hasShrine) continue;
      if (Math.hypot(px - isl.data.chestPos.x, pz - isl.data.chestPos.z) < 3.6 && Math.abs(py - isl.data.y) < 4.0 && !this.world.openedChests.includes(isl.data.id)) {
        this.world.openedChests.push(isl.data.id);
        const grants: Array<[string, number]> = [['sky_crystal', 4], ['ancient_sigil', 1], ['string', 6], ['golden_carp', 1]];
        for (const [id, q] of grants) {
          const r = addItemToSlots(this.world.player.hotbar, this.world.player.inventory, id, q);
          this.world.player.hotbar = r.hotbar;
          this.world.player.inventory = r.inventory;
        }
        audio.playDiscovery();
        this.showToast(`Looted ${isl.data.name} Shrine!`, 'success');
        this.emitHud();
        return true;
      }
    }

    // 3. Structure treasure chests
    for (const st of this.structures.values()) {
      if (Math.hypot(px - st.data.chestWorldPos.x, pz - st.data.chestWorldPos.z) < 3.6 && !this.world.openedChests.includes(st.data.id)) {
        this.openStructureChest(st.data);
        return true;
      }
    }

    // 4. Player-placed buildings
    let nearest: PlacedBuilding | null = null;
    let bestDist = 3.8;
    for (const b of this.buildings.values()) {
      if (
        b.data.kind === 'wood_floor' || b.data.kind === 'stone_floor' || b.data.kind === 'wood_wall' ||
        b.data.kind === 'stone_wall' || b.data.kind === 'iron_wall' || b.data.kind === 'wood_roof' ||
        b.data.kind === 'stone_roof' || b.data.kind === 'wood_window' || b.data.kind === 'campfire'
      ) continue;
      const d = Math.hypot(px - b.data.x, pz - b.data.z);
      if (d < bestDist) {
        bestDist = d;
        nearest = b.data;
      }
    }

    if (!nearest) return false;
    if (nearest.kind === 'wood_door' || nearest.kind === 'stone_door' || nearest.kind === 'iron_door') {
      nearest.isOpen = !nearest.isOpen;
      audio.playDoor();
      const entry = this.buildings.get(nearest.id);
      if (entry) {
        entry.mesh.traverse((o) => {
          if (o.userData.isDoorPivot) o.rotation.y = nearest!.isOpen ? Math.PI * 0.52 : 0;
        });
      }
      this.showToast(nearest.isOpen ? 'Door opened' : 'Door closed', 'info');
      return true;
    } else if (nearest.kind === 'crafting_table') {
      this.setPanels({ ...this.panels, crafting: true, inventory: false, activeStation: 'crafting_table' });
      return true;
    } else if (nearest.kind === 'furnace') {
      this.setPanels({ ...this.panels, crafting: true, inventory: false, activeStation: 'furnace' });
      return true;
    } else if (nearest.kind === 'storage_chest') {
      if (!nearest.storage) nearest.storage = new Array(CHEST_SIZE).fill(null);
      this.setPanels({ ...this.panels, inventory: true, crafting: false, activeChestId: nearest.id });
      return true;
    }
    return false;
  }

  private openStructureChest(st: StructurePlacement): void {
    if (!this.world) return;
    this.world.openedChests.push(st.id);
    const grants: Array<[string, number]> = [];
    if (st.rarity === 'epic') {
      grants.push(['warden_cuirass', 1], ['iron_ingot', 6], ['ancient_sigil', 1], ['string', 6], ['salve', 2]);
    } else if (st.rarity === 'rare') {
      grants.push(['frost_cleaver', 1], ['iron_ingot', 4], ['string', 5], ['cooked_meat', 3], ['splint', 2]);
    } else if (st.rarity === 'uncommon') {
      grants.push(['stone_sword', 1], ['iron_ore', 4], ['string', 4], ['coal', 4], ['bandage', 3]);
    } else {
      grants.push(['wood', 8], ['stone', 6], ['string', 4], ['berries', 5], ['bandage', 2]);
    }

    for (const [id, qty] of grants) {
      const res = addItemToSlots(this.world.player.hotbar, this.world.player.inventory, id, qty);
      this.world.player.hotbar = res.hotbar;
      this.world.player.inventory = res.inventory;
    }

    const runtime = this.structures.get(st.id);
    if (runtime?.chestMesh) {
      runtime.chestMesh.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh && m.material instanceof THREE.MeshStandardMaterial) {
          m.material.emissiveIntensity = 0;
          m.material.color.set('#4a423a');
        }
      });
    }

    audio.playDiscovery();
    this.showToast(`Looted ${st.name}! (${grants.map(([id, q]) => `${q}x ${getItemDef(id).name}`).join(', ')})`, 'success');
    this.emitHud();
  }

  public craftRecipe(recipeId: string): { ok: boolean; message: string } {
    if (!this.world) return { ok: false, message: 'No active world' };
    const recipe = RECIPES.find((r) => r.id === recipeId);
    if (!recipe) return { ok: false, message: 'Recipe not found' };

    const nearby = this.getNearbyStations();
    const check = canCraftRecipe(recipe, this.world.player.hotbar, this.world.player.inventory, nearby);
    if (!check.ok) {
      this.showToast(check.reason || 'Cannot craft item', 'warn');
      return { ok: false, message: check.reason || 'Missing materials' };
    }

    let hb = this.world.player.hotbar;
    let inv = this.world.player.inventory;
    for (const ing of recipe.ingredients) {
      const rem = removeItemFromSlots(hb, inv, ing.itemId, ing.quantity);
      if (!rem.success) return { ok: false, message: `Missing ${getItemDef(ing.itemId).name}` };
      hb = rem.hotbar;
      inv = rem.inventory;
    }
    const added = addItemToSlots(hb, inv, recipe.outputId, recipe.outputQty);
    this.world.player.hotbar = added.hotbar;
    this.world.player.inventory = added.inventory;

    audio.playCraft();
    const outName = getItemDef(recipe.outputId).name;
    this.showToast(`Crafted ${recipe.outputQty}× ${outName}`, 'success');
    this.syncHeldItemModel();
    this.emitHud();
    return { ok: true, message: `Crafted ${outName}` };
  }

  public getNearbyStations(): { crafting_table: boolean; furnace: boolean; campfire: boolean } {
    const out = { crafting_table: false, furnace: false, campfire: false };
    if (!this.world) return out;
    const px = this.world.player.x;
    const pz = this.world.player.z;
    for (const b of this.buildings.values()) {
      const d = Math.hypot(px - b.data.x, pz - b.data.z);
      if (d < 6.5) {
        if (b.data.kind === 'crafting_table') out.crafting_table = true;
        if (b.data.kind === 'furnace') out.furnace = true;
        if (b.data.kind === 'campfire') out.campfire = true;
      }
    }
    return out;
  }

  public setSelectedHotbar(idx: number): void {
    if (!this.world) return;
    this.world.player.selectedHotbar = THREE.MathUtils.clamp(idx, 0, 8);
    this.syncHeldItemModel();
    this.emitHud();
  }

  public moveSlot(
    fromType: 'hotbar' | 'inventory' | 'equip' | 'chest',
    fromKey: number | 'head' | 'chest' | 'arms' | 'legs',
    toType: 'hotbar' | 'inventory' | 'equip' | 'chest',
    toKey: number | 'head' | 'chest' | 'arms' | 'legs'
  ): void {
    if (!this.world) return;
    const getSlot = (t: string, k: number | string): InventorySlot | null => {
      if (t === 'hotbar') return this.world!.player.hotbar[k as number] || null;
      if (t === 'inventory') return this.world!.player.inventory[k as number] || null;
      if (t === 'equip') return this.world!.player.equipment[k as 'head' | 'chest' | 'arms' | 'legs'] || null;
      if (t === 'chest' && this.panels.activeChestId) {
        const b = this.buildings.get(this.panels.activeChestId)?.data;
        if (b && b.storage) return b.storage[k as number] || null;
      }
      return null;
    };
    const setSlot = (t: string, k: number | string, val: InventorySlot | null) => {
      if (t === 'hotbar') this.world!.player.hotbar[k as number] = val;
      else if (t === 'inventory') this.world!.player.inventory[k as number] = val;
      else if (t === 'equip') this.world!.player.equipment[k as 'head' | 'chest' | 'arms' | 'legs'] = val;
      else if (t === 'chest' && this.panels.activeChestId) {
        const b = this.buildings.get(this.panels.activeChestId)?.data;
        if (b) {
          if (!b.storage) b.storage = new Array(CHEST_SIZE).fill(null);
          b.storage[k as number] = val;
        }
      }
    };

    const a = getSlot(fromType, fromKey);
    const b = getSlot(toType, toKey);
    if (!a) return;

    if (toType === 'equip') {
      const def = getItemDef(a.itemId);
      if (def.armorSlot !== toKey) {
        this.showToast(`Only ${toKey} armor fits there`, 'warn');
        return;
      }
    }

    if (b && a.itemId === b.itemId && fromType !== 'equip' && toType !== 'equip') {
      const maxStack = getItemDef(a.itemId).maxStack;
      if (maxStack > 1 && b.quantity < maxStack) {
        const move = Math.min(a.quantity, maxStack - b.quantity);
        b.quantity += move;
        a.quantity -= move;
        setSlot(fromType, fromKey, a.quantity > 0 ? a : null);
        setSlot(toType, toKey, b);
        this.emitHud();
        return;
      }
    }

    setSlot(toType, toKey, a);
    setSlot(fromType, fromKey, b);
    this.syncHeldItemModel();
    this.emitHud();
  }

  public discardSlot(container: 'hotbar' | 'inventory', idx: number): void {
    if (!this.world) return;
    if (container === 'hotbar') this.world.player.hotbar[idx] = null;
    else this.world.player.inventory[idx] = null;
    this.syncHeldItemModel();
    this.emitHud();
  }

  public getCurrentBuildKind(): BuildingKind | null {
    if (!this.world) return null;
    const slot = this.world.player.hotbar[this.world.player.selectedHotbar];
    return slot ? getItemDef(slot.itemId).buildingKind || null : null;
  }

  private hideBuildGhost(): void {
    if (this.buildGhost) {
      this.scene.remove(this.buildGhost);
      this.disposeObject(this.buildGhost);
      this.buildGhost = null;
      this.buildGhostKind = null;
    }
  }

  private updateBuildGhost(): void {
    if (!this.world || !this.panels.buildMode) {
      this.hideBuildGhost();
      return;
    }
    const kind = this.getCurrentBuildKind();
    if (!kind) {
      this.hideBuildGhost();
      return;
    }
    if (!this.buildGhost || this.buildGhostKind !== kind) {
      this.hideBuildGhost();
      this.buildGhost = buildBuildingMesh(kind, this.textures);
      this.buildGhostKind = kind;
      this.buildGhost.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh) {
          m.material = new THREE.MeshBasicMaterial({ color: '#4ade80', transparent: true, opacity: 0.48 });
          m.castShadow = false;
          m.receiveShadow = false;
        }
      });
      this.scene.add(this.buildGhost);
    }

    this.camera.getWorldDirection(_dir);
    const rawX = this.world.player.x + _dir.x * 5.2;
    const rawZ = this.world.player.z + _dir.z * 5.2;
    const snappedX = Math.round(rawX / BUILD_GRID) * BUILD_GRID;
    const snappedZ = Math.round(rawZ / BUILD_GRID) * BUILD_GRID;
    const snappedY = getTerrainHeight(snappedX, snappedZ, this.world.seed, this.world.genConfig);

    this.buildGhostPos = { x: snappedX, y: snappedY, z: snappedZ };
    this.buildGhost.position.set(snappedX, snappedY, snappedZ);
    this.buildGhost.rotation.y = this.buildRotation * (Math.PI / 2);

    let valid = true;
    for (const b of this.buildings.values()) {
      const dist = Math.hypot(b.data.x - snappedX, b.data.z - snappedZ);
      const sameCategory =
        (kind.includes('floor') && b.data.kind.includes('floor')) ||
        (kind.includes('roof') && b.data.kind.includes('roof')) ||
        (!kind.includes('floor') && !kind.includes('roof') && dist < 1.2);
      if (dist < 1.2 && sameCategory) {
        valid = false;
        break;
      }
    }
    this.buildGhostValid = valid;
    this.buildGhost.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh && m.material instanceof THREE.MeshBasicMaterial) {
        m.material.color.set(valid ? '#4ade80' : '#ef4444');
      }
    });
  }

  private tryPlaceBuilding(): void {
    if (!this.world) return;
    const kind = this.getCurrentBuildKind();
    if (!kind) {
      this.showToast('Select a building piece on your hotbar', 'warn');
      return;
    }
    this.updateBuildGhost();
    if (!this.buildGhostValid) {
      this.showToast('Cannot place here (overlapping object)', 'warn');
      return;
    }

    const idx = this.world.player.selectedHotbar;
    const slot = this.world.player.hotbar[idx];
    if (!slot) return;

    const newBuilding: PlacedBuilding = {
      id: `bld_${Date.now()}_${Math.floor(Math.random() * 9999)}`,
      kind,
      x: this.buildGhostPos.x,
      y: this.buildGhostPos.y,
      z: this.buildGhostPos.z,
      rotation: this.buildRotation,
      isOpen: false,
      storage: kind === 'storage_chest' ? new Array(CHEST_SIZE).fill(null) : undefined,
    };
    this.world.placedBuildings.push(newBuilding);
    this.spawnBuildingMesh(newBuilding);

    slot.quantity -= 1;
    if (slot.quantity <= 0) this.world.player.hotbar[idx] = null;
    audio.playBuildPlace();
    this.emitParticles(newBuilding.x, newBuilding.y + 0.6, newBuilding.z, '#d4b483', 9, 3.0);
    this.syncHeldItemModel();
    this.emitHud();
  }

  private tryRemoveBuilding(): void {
    if (!this.world) return;
    this.camera.getWorldDirection(_dir);
    const tx = this.world.player.x + _dir.x * 4.5;
    const tz = this.world.player.z + _dir.z * 4.5;
    let best: PlacedBuilding | null = null;
    let bestD = 3.2;
    for (const b of this.buildings.values()) {
      const d = Math.hypot(b.data.x - tx, b.data.z - tz);
      if (d < bestD) {
        bestD = d;
        best = b.data;
      }
    }
    if (!best) return;

    const entry = this.buildings.get(best.id);
    if (entry) {
      this.scene.remove(entry.mesh);
      this.disposeObject(entry.mesh);
      this.buildings.delete(best.id);
    }
    this.world.placedBuildings = this.world.placedBuildings.filter((b) => b.id !== best!.id);
    const matchingItem = Object.values(ITEMS).find((it) => it.buildingKind === best!.kind);
    if (matchingItem) {
      const res = addItemToSlots(this.world.player.hotbar, this.world.player.inventory, matchingItem.id, 1);
      this.world.player.hotbar = res.hotbar;
      this.world.player.inventory = res.inventory;
      this.showToast(`Removed ${matchingItem.name}`, 'info');
    }
    audio.playBuildPlace();
    this.emitHud();
  }

  /** Returns terrain height OR floating island top deck height when directly above a sky island! */
  private getSurfaceHeightAt(x: number, z: number, currentY: number): number {
    const { seed, cfg } = this.getActiveSeedAndCfg();
    let best = getTerrainHeight(x, z, seed, cfg);
    for (const isl of this.skyIslands.values()) {
      if (Math.hypot(x - isl.data.x, z - isl.data.z) <= isl.data.radius * 0.96) {
        if (currentY >= isl.data.y - 0.8 && isl.data.y > best) {
          best = isl.data.y;
        }
      }
    }
    return best;
  }

  private updateLightingForTime(dayTime: number, biome: BiomeId): void {
    const bDef = BIOMES[biome];
    const angle = (dayTime - 0.25) * Math.PI * 2;
    const sunElev = Math.sin(angle);
    const daylight = THREE.MathUtils.clamp((sunElev + 0.18) / 0.72, 0.08, 1);

    const anchorX = this.world ? this.world.player.x : 0;
    const anchorZ = this.world ? this.world.player.z : -12;

    const sunPosX = Math.cos(angle) * 65;
    const sunPosY = Math.max(8, sunElev * 75 + 14);
    const sunPosZ = 32;
    this.sunLight.position.set(anchorX + sunPosX, sunPosY, anchorZ + sunPosZ);
    this.sunLight.target.position.set(anchorX, 0, anchorZ);

    this.sunDisc.position.set(anchorX + Math.cos(angle) * 145, sunElev * 120 + 6, anchorZ - 55);
    this.moonDisc.position.set(anchorX - Math.cos(angle) * 140, -sunElev * 115 + 6, anchorZ + 55);

    const stormDim = this.world?.weather === 'storm' ? 0.58 : this.world?.weather === 'rain' ? 0.78 : 1.0;
    const duskFactor = Math.max(0, 1 - Math.abs(sunElev - 0.08) * 5.2);
    this.sunLight.color.set('#fff1d4').lerp(_colorTmp.set('#ff924f'), duskFactor * 0.78);
    this.sunLight.intensity = (0.2 + daylight * 1.42) * stormDim;
    this.hemiLight.intensity = (0.2 + daylight * 0.48) * (stormDim * 0.8 + 0.2);
    this.rimLight.intensity = 0.16 + daylight * 0.26;

    // Update sky dome shader uniforms
    this.skyDome.mesh.position.set(anchorX, 0, anchorZ);
    this.starfield.position.set(anchorX, 0, anchorZ);
    (this.starfield.material as THREE.PointsMaterial).opacity = THREE.MathUtils.clamp((0.36 - daylight) * 2.2, 0, 0.92);

    const nightTop = new THREE.Color('#0a1220');
    const nightHor = new THREE.Color('#142030');
    // Radiant azure daylight sky zenith -> luminous sky blue mid -> crisp sunlit horizon haze
    const dayTop = new THREE.Color(bDef.skyColor).lerp(new THREE.Color('#2d7cd4'), 0.45);
    const dayMid = new THREE.Color(bDef.skyColor).lerp(new THREE.Color('#8ac9f5'), 0.58);
    const dayHor = new THREE.Color(bDef.fogColor).lerp(new THREE.Color('#e8f1f5'), 0.45);
    if (duskFactor > 0.05) {
      dayHor.lerp(new THREE.Color('#f0a26a'), duskFactor * 0.62);
      dayMid.lerp(new THREE.Color('#d68b67'), duskFactor * 0.36);
    }
    if (this.world?.weather === 'storm') {
      dayTop.lerp(new THREE.Color('#28323e'), 0.72);
      dayMid.lerp(new THREE.Color('#3b4654'), 0.7);
      dayHor.lerp(new THREE.Color('#4a5562'), 0.65);
    }

    this.skyDome.uniforms.uTopColor.value.copy(dayTop).lerp(nightTop, 1 - daylight);
    this.skyDome.uniforms.uMidColor.value.copy(dayMid).lerp(nightTop, 1 - daylight);
    this.skyDome.uniforms.uHorizonColor.value.copy(dayHor).lerp(nightHor, 1 - daylight);
    this.skyDome.uniforms.uSunDir.value.set(sunPosX, sunPosY, -55).normalize();
    this.skyDome.uniforms.uSunColor.value.set('#fff0c4').lerp(new THREE.Color('#ff8e42'), duskFactor * 0.7);
    this.skyDome.uniforms.uFlash.value = this.lightningFlash;

    _skyTmp.copy(this.skyDome.uniforms.uMidColor.value);
    this.scene.background = _skyTmp;

    _fogTmp.copy(this.skyDome.uniforms.uHorizonColor.value);
    this.fog.color.copy(_fogTmp);
    const baseFog = biome === 'DARK_FOREST' ? 0.019 : biome === 'SWAMP' ? 0.016 : 0.0096;
    this.fog.density =
      this.world?.weather === 'fog' ? baseFog + 0.013
        : this.world?.weather === 'storm' ? baseFog + 0.008
          : baseFog;
  }

  private stepGameplay(dt: number): void {
    if (!this.world) return;
    const p = this.world.player;
    const dCfg = DIFFICULTIES[this.world.difficulty];
    const bodyMods = computeBodyPartModifiers(p.bodyParts, this.world.difficulty);

    this.world.playtimeSeconds += dt;
    this.world.dayTime += dt / 360;
    if (this.world.dayTime >= 1) {
      this.world.dayTime -= 1;
      this.world.dayCount++;
      // Advance season every 2 in-game days!
      const nextSeason = SEASON_ORDER[Math.floor((this.world.dayCount - 1) / 2) % SEASON_ORDER.length];
      if (nextSeason !== this.world.season) {
        this.world.season = nextSeason;
        this.activeSeason = nextSeason;
        this.rebuildChunksForSeason();
        this.showToast(`Season shifted to ${nextSeason.charAt(0) + nextSeason.slice(1).toLowerCase()}!`, 'info');
      }
    }

    // Weather shifting with storms & seasonal snowfall
    this.weatherTimer -= dt;
    const biomeSample = sampleBiome(p.x, p.z, this.world.seed, this.world.genConfig);
    audio.setBiome(biomeSample.biome);
    if (this.weatherTimer <= 0) {
      this.weatherTimer = 42 + Math.random() * 48;
      const r = Math.random();
      if (r < 0.48) this.world.weather = 'clear';
      else if (r < 0.68) {
        this.world.weather =
          this.world.season === 'WINTER' || biomeSample.biome === 'SNOWY_MOUNTAINS' || biomeSample.biome === 'TAIGA'
            ? 'snow'
            : 'rain';
      } else if (r < 0.84) {
        this.world.weather = 'storm';
      } else {
        this.world.weather = 'fog';
      }
    }

    if (this.world.weather === 'storm') {
      this.lightningTimer -= dt;
      if (this.lightningTimer <= 0) {
        this.lightningTimer = 7 + Math.random() * 9;
        this.lightningFlash = 0.85;
        audio.playThunder();
      }
    }
    this.lightningFlash = Math.max(0, this.lightningFlash - dt * 2.8);

    // Fishing minigame update
    if (this.fishingState) {
      this.stepFishingMinigame(dt);
    }

    // Survival systems
    const nearbyStations = this.getNearbyStations();
    const armorWarmth = computeTotalArmorWarmth(p.equipment);
    const ambientTemp = computeAmbientTemperature(
      biomeSample.biome,
      this.world.dayTime,
      this.world.weather,
      nearbyStations.campfire,
      nearbyStations.furnace,
      armorWarmth,
      this.world.season
    );

    if (dCfg.hungerEnabled) {
      p.hunger = Math.max(0, p.hunger - dt * 0.24);
      if (p.hunger <= 0) {
        p.hp = Math.max(0, p.hp - dt * 2.2);
        if (p.hp <= 0) this.triggerDeath('Starvation');
      }
    }

    if (dCfg.temperatureEnabled) {
      const targetBody = ambientTemp < 4 ? 32 : ambientTemp > 38 ? 40.5 : 37.0;
      p.temperature = THREE.MathUtils.lerp(p.temperature, targetBody, dt * 0.045 * dCfg.tempSeverityMult);
      if (p.temperature < 34.2) {
        p.hp = Math.max(0, p.hp - dt * 2.0 * dCfg.tempSeverityMult);
        if (p.hp <= 0) this.triggerDeath('Hypothermia (Freezing)');
      } else if (p.temperature > 39.2) {
        p.hp = Math.max(0, p.hp - dt * 1.8 * dCfg.tempSeverityMult);
        if (p.hp <= 0) this.triggerDeath('Heatstroke');
      }
    } else {
      p.temperature = 37.0;
    }

    // Piloting Boat or Flying Boat!
    let moving = false;
    if (this.pilotingVehicleId) {
      const veh = this.vehicles.get(this.pilotingVehicleId);
      if (veh) {
        let fwd = 0;
        let turn = 0;
        if (!this.hasBlockingPanel()) {
          if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) fwd += 1;
          if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) fwd -= 1;
          if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) turn += 1;
          if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) turn -= 1;
        }
        p.yaw += turn * dt * 1.65;
        veh.data.yaw = p.yaw;
        const speed = veh.data.kind === 'flying_boat' ? 16.5 : 11.2;
        if (fwd !== 0) {
          moving = true;
          const nx = veh.data.x - Math.sin(veh.data.yaw) * fwd * speed * dt;
          const nz = veh.data.z - Math.cos(veh.data.yaw) * fwd * speed * dt;
          if (veh.data.kind === 'boat') {
            const nextH = getTerrainHeight(nx, nz, this.world.seed, this.world.genConfig);
            if (nextH < WATER_LEVEL + 0.35 || getRiverFactor(nx, nz, this.world.seed) > 0.14) {
              veh.data.x = nx;
              veh.data.z = nz;
              if (Math.random() < 0.35) this.emitParticles(nx, WATER_LEVEL + 0.08, nz, '#dff5ff', 1, 1.5);
            }
          } else {
            veh.data.x = nx;
            veh.data.z = nz;
          }
        }
        if (veh.data.kind === 'flying_boat') {
          let vert = 0;
          if (this.keys.has('Space')) vert += 1;
          if (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.keys.has('ControlLeft')) vert -= 1;
          const floorY = this.getSurfaceHeightAt(veh.data.x, veh.data.z, veh.data.y);
          veh.data.y = THREE.MathUtils.clamp(veh.data.y + vert * 10.5 * dt, Math.max(WATER_LEVEL + 0.8, floorY + 0.55), 68);
        } else {
          veh.data.y = WATER_LEVEL - 0.12 + Math.sin(this.elapsedTotal * 3.0) * 0.07;
        }
        veh.mesh.position.set(veh.data.x, veh.data.y, veh.data.z);
        veh.mesh.rotation.y = veh.data.yaw;
        p.x = veh.data.x;
        p.y = veh.data.y + 1.85;
        p.z = veh.data.z;
      } else {
        this.pilotingVehicleId = null;
      }
    } else {
      // On-foot player movement
      let moveFwd = 0;
      let moveStrafe = 0;
      if (!this.hasBlockingPanel() && !this.fishingState) {
        if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveFwd += 1;
        if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveFwd -= 1;
        if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveStrafe -= 1;
        if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveStrafe += 1;
      }
      moving = moveFwd !== 0 || moveStrafe !== 0;

      let wantsSprint = (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')) && moving && bodyMods.canSprint;
      if (dCfg.staminaEnabled) {
        if (wantsSprint && p.stamina > 2) {
          p.stamina = Math.max(0, p.stamina - dt * 22);
        } else {
          wantsSprint = false;
          p.stamina = Math.min(100, p.stamina + dt * (moving ? 9 : 16));
        }
      }

      const groundY = this.getSurfaceHeightAt(p.x, p.z, p.y);
      const wading = groundY < WATER_LEVEL - 0.25 && p.y < WATER_LEVEL + 1.4;
      const baseSpeed = (wantsSprint ? 9.6 : 5.8) * (wading ? 0.65 : 1.0);
      const speed = baseSpeed * bodyMods.moveSpeedMult;

      if (moving) {
        const len = Math.hypot(moveFwd, moveStrafe);
        moveFwd /= len;
        moveStrafe /= len;
        const sin = Math.sin(p.yaw);
        const cos = Math.cos(p.yaw);
        const dx = (-sin * moveFwd + cos * moveStrafe) * speed * dt;
        const dz = (-cos * moveFwd - sin * moveStrafe) * speed * dt;
        const nextX = p.x + dx;
        const nextZ = p.z + dz;
        if (!this.isBlockedAt(nextX, p.z, 0.45)) p.x = nextX;
        if (!this.isBlockedAt(p.x, nextZ, 0.45)) p.z = nextZ;

        this.stepAccum += speed * dt;
        this.bobPhase += speed * dt * 1.1;
        if (this.stepAccum > 2.35 && this.grounded) {
          this.stepAccum = 0;
          audio.playFootstep(biomeSample.biome === 'DESERT' || biomeSample.biome === 'SNOWY_MOUNTAINS' || this.world.season === 'WINTER');
        }
      }

      // Jump + swimming buoyancy + floating island collision
      const newGroundY = this.getSurfaceHeightAt(p.x, p.z, p.y);
      const eyeHeight = bodyMods.crippledLegs ? 1.2 : 1.72;
      if (this.grounded) this.coyoteTimer = 0.1;
      else this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);

      if (this.jumpBufferTimer > 0 && (this.coyoteTimer > 0 || wading) && !bodyMods.crippledLegs) {
        this.velY = wading ? 5.8 : 7.4;
        this.grounded = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
      }

      this.velY -= (wading ? 9.5 : 19.5) * dt;
      p.y += this.velY * dt;
      const floorLimit = wading ? Math.max(newGroundY + eyeHeight, WATER_LEVEL + 0.65) : newGroundY + eyeHeight;
      if (p.y <= floorLimit) {
        p.y = floorLimit;
        this.velY = 0;
        this.grounded = true;
      }
    }

    // Apply camera orientation + decaying shake
    this.trauma = Math.max(0, this.trauma - dt * 2.1);
    const shake = this.trauma * this.trauma * 0.045;
    this.camera.position.set(p.x, p.y + (moving && this.grounded && !this.pilotingVehicleId ? Math.sin(this.bobPhase) * 0.055 : 0), p.z);
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = p.yaw + (Math.random() - 0.5) * shake;
    this.camera.rotation.x = p.pitch + (Math.random() - 0.5) * shake;
    this.camera.rotation.z = 0;

    // Held tool swing animation & gentle breathing sway
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    if (this.swingTimer > 0) {
      this.swingTimer = Math.max(0, this.swingTimer - dt);
      const t = 1 - this.swingTimer / 0.24;
      const swing = Math.sin(t * Math.PI);
      const follow = Math.sin(Math.min(1, t * 1.15) * Math.PI);
      this.heldGroup.position.set(0.46 - swing * 0.14, -0.34 + swing * 0.08, -0.66 - swing * 0.18);
      this.heldGroup.rotation.x = this.heldBaseRotX - swing * 0.92;
      this.heldGroup.rotation.y = this.heldBaseRotY + follow * 0.22;
      this.heldGroup.rotation.z = this.heldBaseRotZ + swing * 0.16;
    } else {
      const bobY = moving && this.grounded ? Math.cos(this.bobPhase * 0.5) * 0.022 : Math.sin(this.elapsedTotal * 1.8) * 0.008;
      const swayX = moving && this.grounded ? Math.sin(this.bobPhase * 0.25) * 0.015 : Math.sin(this.elapsedTotal * 0.95) * 0.005;
      this.heldGroup.position.set(0.46 + swayX, -0.34 + bobY, -0.66);
      this.heldGroup.rotation.x = THREE.MathUtils.lerp(this.heldGroup.rotation.x, this.heldBaseRotX + Math.sin(this.elapsedTotal * 1.2) * 0.014, dt * 10);
      this.heldGroup.rotation.y = THREE.MathUtils.lerp(this.heldGroup.rotation.y, this.heldBaseRotY + Math.cos(this.elapsedTotal * 0.85) * 0.012, dt * 10);
      this.heldGroup.rotation.z = THREE.MathUtils.lerp(this.heldGroup.rotation.z, this.heldBaseRotZ, dt * 10);
    }

    if (this.mouseDownLeft && !this.hasBlockingPanel() && !this.panels.buildMode && !this.fishingState && !this.pilotingVehicleId && this.attackCooldown <= 0) {
      this.performPrimaryAction();
    }

    this.updateChunksAround(p.x, p.z);
    for (const st of this.structures.values()) {
      if (Math.hypot(p.x - st.data.x, p.z - st.data.z) < 16 && !this.world.discoveredStructures.includes(st.data.id)) {
        this.world.discoveredStructures.push(st.data.id);
        audio.playDiscovery();
        this.showToast(`Discovered ${st.data.name}`, 'info');
      }
    }

    if (this.panels.buildMode) this.updateBuildGhost();
    this.updateInteractionPrompt();
    this.updateMobs(dt, biomeSample.biome);
    this.updateLightingForTime(this.world.dayTime, biomeSample.biome);

    this.autosaveAccum += dt;
    if (this.autosaveAccum > 25) {
      this.autosaveAccum = 0;
      this.persistWorldNow();
    }
  }

  private isBlockedAt(x: number, z: number, radius: number): boolean {
    for (const ch of this.chunks.values()) {
      for (const n of ch.nodes) {
        if (Math.hypot(x - n.x, z - n.z) < n.radius + radius) return true;
      }
    }
    for (const b of this.buildings.values()) {
      if (b.data.kind === 'wood_floor' || b.data.kind === 'stone_floor' || b.data.kind === 'wood_roof' || b.data.kind === 'stone_roof') continue;
      if ((b.data.kind === 'wood_door' || b.data.kind === 'stone_door' || b.data.kind === 'iron_door') && b.data.isOpen) continue;
      if (Math.hypot(x - b.data.x, z - b.data.z) < (b.data.kind.includes('wall') ? 1.15 : 0.85) + radius) {
        return true;
      }
    }
    return false;
  }

  private updateInteractionPrompt(): void {
    if (!this.world) return;
    const px = this.world.player.x;
    const py = this.world.player.y;
    const pz = this.world.player.z;
    let prompt: string | null = null;
    let tName: string | null = null;
    let tHp = 0;
    let tMax = 0;

    if (this.pilotingVehicleId) {
      const v = this.vehicles.get(this.pilotingVehicleId);
      prompt = v?.data.kind === 'flying_boat' ? '[E] Disembark Skyship' : '[E] Disembark Boat';
    } else {
      for (const v of this.vehicles.values()) {
        if (Math.hypot(px - v.data.x, pz - v.data.z) < 4.2 && Math.abs(py - v.data.y) < 4.2) {
          prompt = v.data.kind === 'flying_boat' ? '[E] Pilot Skyship Airboat' : '[E] Board Timber Boat';
          break;
        }
      }
    }
    if (!prompt) {
      for (const isl of this.skyIslands.values()) {
        if (isl.data.hasShrine && Math.hypot(px - isl.data.chestPos.x, pz - isl.data.chestPos.z) < 3.6 && Math.abs(py - isl.data.y) < 4.0 && !this.world.openedChests.includes(isl.data.id)) {
          prompt = `[E] Loot ${isl.data.name} Shrine`;
          break;
        }
      }
    }
    if (!prompt) {
      for (const st of this.structures.values()) {
        if (Math.hypot(px - st.data.chestWorldPos.x, pz - st.data.chestWorldPos.z) < 3.6 && !this.world.openedChests.includes(st.data.id)) {
          prompt = `[E] Loot ${st.data.name} Chest`;
          break;
        }
      }
    }
    if (!prompt) {
      for (const b of this.buildings.values()) {
        if (Math.hypot(px - b.data.x, pz - b.data.z) > 3.6) continue;
        if (b.data.kind === 'wood_door' || b.data.kind === 'stone_door' || b.data.kind === 'iron_door') {
          prompt = b.data.isOpen ? '[E] Close Door' : '[E] Open Door';
          break;
        }
        if (b.data.kind === 'crafting_table') { prompt = '[E] Open Crafting Table'; break; }
        if (b.data.kind === 'furnace') { prompt = '[E] Open Stone Furnace'; break; }
        if (b.data.kind === 'storage_chest') { prompt = '[E] Open Storage Chest'; break; }
      }
    }

    _raycaster.setFromCamera(_ndcCenter, this.camera);
    this.camera.getWorldDirection(_dir);
    let bestD = 5.0;
    for (const m of this.mobs) {
      if (m.koTimer > 0) continue;
      _vec3A.set(m.x - this.camera.position.x, m.y + 0.85 - this.camera.position.y, m.z - this.camera.position.z);
      const d = _vec3A.length();
      if (d < bestD && _vec3A.normalize().dot(_dir) > 0.78) {
        bestD = d;
        tName = m.name;
        tHp = m.hp;
        tMax = m.maxHp;
      }
    }
    if (!tName) {
      for (const ch of this.chunks.values()) {
        for (const n of ch.nodes) {
          _vec3A.set(n.x - this.camera.position.x, n.y + 0.7 - this.camera.position.y, n.z - this.camera.position.z);
          const d = _vec3A.length();
          if (d < bestD && _vec3A.normalize().dot(_dir) > 0.74) {
            bestD = d;
            tName =
              n.kind === 'tree' ? 'Timber Tree'
                : n.kind === 'twigs' ? 'Fallen Branches (Wood & Sticks)'
                  : n.kind === 'flax' ? 'Wild Flax (String)'
                    : n.kind === 'reeds' ? 'River Reeds (String)'
                      : n.kind === 'vine' ? 'Sky Vine (String)'
                        : n.kind === 'sky_crystal' ? 'Aether Crystal'
                          : n.kind === 'cactus' ? 'Desert Cactus'
                            : n.kind === 'coal' ? 'Coal Deposit'
                              : n.kind === 'iron_ore' ? 'Iron Ore Vein'
                                : n.kind === 'stone' ? 'Stone Deposit'
                                  : n.kind === 'berries' ? 'Berry Bush'
                                    : n.kind === 'fiber' ? 'Fiber Plant'
                                      : n.kind === 'frost_shard' ? 'Frost Shard'
                                        : 'Bog Resin';
            tHp = n.hp;
            tMax = n.maxHp;
          }
        }
      }
    }

    this.interactPrompt = prompt;
    this.targetName = tName;
    this.targetHp = tHp;
    this.targetMaxHp = tMax;
    this.harvestProgress = tMax > 0 ? 1 - tHp / tMax : 0;
  }

  private updateMobs(dt: number, currentBiome: BiomeId): void {
    if (!this.world) return;
    const p = this.world.player;
    const dCfg = DIFFICULTIES[this.world.difficulty];
    const isNight = this.world.dayTime < 0.22 || this.world.dayTime > 0.78;

    this.mobSpawnAccum += dt;
    if (this.mobSpawnAccum > 8.5 && this.mobs.length < 22) {
      this.mobSpawnAccum = 0;
      const angle = Math.random() * Math.PI * 2;
      const dist = 24 + Math.random() * 22;
      const sx = p.x + Math.cos(angle) * dist;
      const sz = p.z + Math.sin(angle) * dist;
      const river = getRiverFactor(sx, sz, this.world.seed);
      if (river > 0.28) {
        this.spawnMob('duck', sx, sz);
      } else if (dCfg.hostilesEnabled && Math.random() < (isNight ? 0.78 : 0.42)) {
        const hostileType: MobRuntime['type'] =
          currentBiome === 'SWAMP' || currentBiome === 'JUNGLE' ? 'crawler'
            : currentBiome === 'DESERT' || currentBiome === 'SAVANNA' ? 'marauder'
              : currentBiome === 'DARK_FOREST' ? (Math.random() > 0.5 ? 'spider' : 'stalker')
                : currentBiome === 'SNOWY_MOUNTAINS' ? 'brute'
                  : currentBiome === 'FOREST' && Math.random() > 0.6 ? 'spider'
                    : 'wolf';
        this.spawnMob(hostileType, sx, sz);
      } else {
        const passiveType: MobRuntime['type'] =
          currentBiome === 'HIGHLAND_PEAKS' || currentBiome === 'SNOWY_MOUNTAINS' ? 'ram'
            : Math.random() < 0.35 ? 'rabbit'
              : Math.random() < 0.68 ? 'deer'
                : 'boar';
        this.spawnMob(passiveType, sx, sz);
      }
    }

    let activeAttackers = this.mobs.filter((m) => m.windupTimer > 0).length;

    for (let i = this.mobs.length - 1; i >= 0; i--) {
      const m = this.mobs[i];
      if (m.koTimer > 0) {
        m.koTimer -= dt;
        m.mesh.rotation.z = THREE.MathUtils.lerp(m.mesh.rotation.z, Math.PI / 2, dt * 8);
        m.mesh.scale.multiplyScalar(0.95);
        if (m.koTimer <= 0) {
          this.scene.remove(m.mesh);
          this.disposeObject(m.mesh);
          this.mobs.splice(i, 1);
        }
        continue;
      }

      if (m.hitFlash > 0) {
        m.hitFlash -= dt;
        m.mesh.scale.setScalar(m.hitFlash > 0 ? 1.09 : 1.0);
      } else {
        m.mesh.scale.setScalar(1.0);
      }

      const distToPlayer = Math.hypot(p.x - m.x, p.z - m.z);
      if (distToPlayer > 98) {
        this.scene.remove(m.mesh);
        this.disposeObject(m.mesh);
        this.mobs.splice(i, 1);
        continue;
      }

      m.attackCooldown = Math.max(0, m.attackCooldown - dt);
      const aggroRange = (m.aiPolicy === 'boss' ? 22 : isNight ? 20 : 14) * dCfg.enemyAggroMult;

      if (m.hostile && dCfg.hostilesEnabled && distToPlayer < aggroRange && !this.pilotingVehicleId) {
        const toPlayerX = (p.x - m.x) / Math.max(0.01, distToPlayer);
        const toPlayerZ = (p.z - m.z) / Math.max(0.01, distToPlayer);
        m.yaw = Math.atan2(toPlayerX, toPlayerZ);

        if (m.windupTimer > 0) {
          m.windupTimer -= dt;
          m.mesh.scale.set(1.08, 1.15, 1.08);
          if (m.windupTimer <= 0) {
            if (distToPlayer < (m.aiPolicy === 'boss' ? 3.8 : 2.9)) {
              this.applyHitToPlayer(m);
            }
            m.attackCooldown = m.aiPolicy === 'boss' ? 1.4 : 1.75;
          }
        } else if (distToPlayer < 2.55 && m.attackCooldown <= 0 && activeAttackers < 2) {
          m.windupTimer = m.aiPolicy === 'charger' || m.aiPolicy === 'boss' ? 0.58 : 0.36;
          activeAttackers++;
          audio.playCreatureRoar();
        } else {
          let vx = toPlayerX;
          let vz = toPlayerZ;
          let spdMult = isNight ? 1.18 : 1.0;
          if (m.aiPolicy === 'flanker' && distToPlayer > 4.2 && distToPlayer < 13) {
            vx += -toPlayerZ * m.flankDir * 0.72;
            vz += toPlayerX * m.flankDir * 0.72;
          } else if (m.aiPolicy === 'charger' && distToPlayer > 5 && distToPlayer < 11) {
            spdMult = 1.4;
          }
          const mag = Math.hypot(vx, vz) || 1;
          m.x += (vx / mag) * m.speed * spdMult * dt;
          m.z += (vz / mag) * m.speed * spdMult * dt;
          m.stridePhase += m.speed * dt;
        }
      } else {
        m.stateTimer -= dt;
        if (m.stateTimer <= 0) {
          m.stateTimer = 2 + Math.random() * 3.5;
          m.wanderAngle = Math.random() * Math.PI * 2;
        }
        const spd = m.speed * 0.32;
        const nx = m.x + Math.sin(m.wanderAngle) * spd * dt;
        const nz = m.z + Math.cos(m.wanderAngle) * spd * dt;
        if (m.aquatic) {
          if (getRiverFactor(nx, nz, this.world.seed) > 0.2) {
            m.x = nx;
            m.z = nz;
          } else {
            m.wanderAngle += Math.PI * 0.75;
          }
        } else {
          m.x = nx;
          m.z = nz;
        }
        m.yaw = m.wanderAngle;
        m.stridePhase += spd * dt;
      }

      const rawY = getTerrainHeight(m.x, m.z, this.world.seed, this.world.genConfig);
      m.y = m.aquatic ? Math.max(WATER_LEVEL - 0.1, rawY) : rawY;
      const bounce = m.type === 'rabbit' ? Math.abs(Math.sin(m.stridePhase * 2.2)) * 0.22 : m.aquatic ? Math.sin(this.elapsedTotal * 3.5 + m.x) * 0.04 : Math.abs(Math.sin(m.stridePhase * 1.4)) * 0.08;
      m.mesh.position.set(m.x, m.y + bounce, m.z);
      m.mesh.rotation.y = m.yaw;
    }
  }

  private applyHitToPlayer(mob: MobRuntime): void {
    if (!this.world || this.mode !== 'playing') return;
    const hitPart = pickRandomBodyPart(Math.random());
    const result = applyPlayerDamage({
      hp: this.world.player.hp,
      maxHp: this.world.player.maxHp,
      bodyParts: this.world.player.bodyParts,
      difficulty: this.world.difficulty,
      rawDamage: mob.damage,
      hitPart,
      equipment: this.world.player.equipment,
      sourceName: mob.name,
    });

    this.world.player.hp = result.hp;
    this.world.player.bodyParts = result.bodyParts;
    this.lastDamagedPart = hitPart;
    this.damageFlash = 0.85;
    this.trauma = Math.min(1, this.trauma + 0.45);
    this.hitstopTimer = 0.05;
    audio.playPlayerHurt(result.effectiveDamage >= 20);

    const slotKey = hitPart === 'head' ? 'head' : hitPart === 'chest' ? 'chest' : hitPart === 'leftArm' || hitPart === 'rightArm' ? 'arms' : 'legs';
    const eq = this.world.player.equipment[slotKey];
    if (eq && eq.durability !== undefined) {
      eq.durability = Math.max(0, eq.durability - 2);
    }

    if (result.dead) {
      this.triggerDeath(result.deathCause || `Slain by ${mob.name}`);
    } else if (DIFFICULTIES[this.world.difficulty].bodyPartDamage) {
      const partName = hitPart.replace(/([A-Z])/g, ' $1');
      this.showToast(`${mob.name} struck your ${partName} (-${result.effectiveDamage})`, 'warn');
    }
    this.emitHud();
  }

  private triggerDeath(cause: string): void {
    if (this.mode === 'gameover') return;
    this.mode = 'gameover';
    this.deathCause = cause;
    this.keys.clear();
    this.mouseDownLeft = false;
    this.cancelFishing();
    document.exitPointerLock?.();
    this.persistWorldNow();
    const snap = this.buildHudSnapshot();
    this.onDeath(snap);
  }

  private updateParticles(dt: number): void {
    let dirty = false;
    for (let i = 0; i < this.particleCount; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      dirty = true;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        _mat4.makeTranslation(0, -999, 0);
        this.particleMesh.setMatrixAt(i, _mat4);
        continue;
      }
      p.vy -= 14 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const s = p.size * (1 - p.life / p.maxLife);
      _mat4.makeTranslation(p.x, p.y, p.z);
      _mat4.scale(_vec3B.set(s, s, s));
      this.particleMesh.setMatrixAt(i, _mat4);
      this.particleMesh.setColorAt(i, p.color);
    }
    if (dirty) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
      if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true;
    }
  }

  private updateAmbientEffects(dt: number): void {
    const t = this.elapsedTotal;

    // Animated scrolling water ripples & gentle caustics
    this.textures.waterAlbedo.offset.x += dt * 0.04;
    this.textures.waterAlbedo.offset.y += dt * 0.022;
    this.textures.waterBump.offset.x -= dt * 0.032;
    this.textures.waterBump.offset.y += dt * 0.025;
    this.waterMesh.position.y = WATER_LEVEL + Math.sin(t * 1.4) * 0.035;

    // Swaying tree canopies & hit recoil
    for (const ch of this.chunks.values()) {
      for (const n of ch.nodes) {
        if (n.canopy) {
          n.canopy.rotation.z = Math.sin(t * 1.15 + n.x * 0.35) * 0.011;
          n.canopy.rotation.x = Math.cos(t * 0.9 + n.z * 0.35) * 0.008;
        }
        if (n.hitTimer > 0) {
          n.hitTimer = Math.max(0, n.hitTimer - dt);
          n.mesh.rotation.z = Math.sin(n.hitTimer * 50) * 0.09;
        } else {
          n.mesh.rotation.z = 0;
        }
      }
    }

    // Spin flying boat propellers & gently bob menu showcase airship/boat
    for (const v of this.vehicles.values()) {
      if (v.data.kind === 'flying_boat') {
        v.mesh.traverse((o) => {
          if (o.userData.isPropeller) o.rotation.z += dt * (this.pilotingVehicleId === v.data.id ? 22 : 6.5);
        });
        if (this.mode === 'menu') {
          v.mesh.position.y = v.data.y + Math.sin(t * 1.15) * 0.45;
        }
      } else if (this.mode === 'menu') {
        v.mesh.position.y = WATER_LEVEL - 0.12 + Math.sin(t * 2.2) * 0.06;
      }
    }

    // Subtle shimmer pulse on sky island waterfalls
    for (const isl of this.skyIslands.values()) {
      isl.mesh.traverse((o) => {
        if (o.userData.isWaterfall && (o as THREE.Mesh).material instanceof THREE.MeshBasicMaterial) {
          ((o as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.66 + Math.sin(t * 4.5 + isl.data.x) * 0.12;
        }
      });
    }

    // Animate pooled warm PointLights on nearest campfires (max 4)
    let flIdx = 0;
    for (const fl of this.fireLights) fl.visible = false;
    for (const b of this.buildings.values()) {
      if (b.data.kind === 'campfire') {
        b.mesh.traverse((o) => {
          if (o.userData.isFlame) {
            o.scale.y = 0.85 + Math.sin(t * 13 + b.data.x) * 0.22;
            o.rotation.y += dt * 2.4;
          }
        });
        if (flIdx < this.fireLights.length) {
          const fl = this.fireLights[flIdx++];
          fl.visible = true;
          fl.position.set(b.data.x, b.data.y + 1.0, b.data.z);
          fl.intensity = 3.2 + Math.sin(t * 15 + b.data.z) * 0.6;
        }
      }
    }

    this.cloudGroup.rotation.y += dt * 0.007;

    // Weather precipitation
    if (this.world && (this.world.weather === 'rain' || this.world.weather === 'storm' || this.world.weather === 'snow')) {
      this.weatherPoints.visible = true;
      const isSnow = this.world.weather === 'snow';
      const isStorm = this.world.weather === 'storm';
      (this.weatherPoints.material as THREE.PointsMaterial).color.set(isSnow ? '#f0f6fa' : '#9cc0de');
      (this.weatherPoints.material as THREE.PointsMaterial).size = isSnow ? 0.3 : isStorm ? 0.22 : 0.18;
      const fall = isSnow ? 2.5 : isStorm ? 26 : 18;
      const driftX = isStorm ? 5.5 : isSnow ? 0.9 : 0.5;
      for (let i = 0; i < this.weatherPositions.length; i += 3) {
        this.weatherPositions[i] += driftX * dt;
        this.weatherPositions[i + 1] -= fall * dt;
        if (this.weatherPositions[i + 1] < 0) {
          this.weatherPositions[i] = this.world.player.x + (Math.random() - 0.5) * 48;
          this.weatherPositions[i + 1] = this.world.player.y + 18 + Math.random() * 6;
          this.weatherPositions[i + 2] = this.world.player.z + (Math.random() - 0.5) * 48;
        }
      }
      this.weatherPoints.geometry.attributes.position.needsUpdate = true;
    } else {
      this.weatherPoints.visible = false;
    }

    // Gently drift warm sunlit motes around active focus point
    const showMotes = !this.world || (this.world.weather !== 'rain' && this.world.weather !== 'storm');
    this.motePoints.visible = showMotes;
    if (showMotes) {
      const mAnchorX = this.world ? this.world.player.x : this.camera.position.x * 0.45;
      const mAnchorZ = this.world ? this.world.player.z : this.camera.position.z * 0.45 - 8;
      const mAnchorY = this.world ? this.world.player.y : 2.5;
      const mMat = this.motePoints.material as THREE.PointsMaterial;
      mMat.color.set(this.activeSeason === 'SPRING' ? '#fff3bd' : this.activeSeason === 'AUTUMN' ? '#ffd080' : '#f2f7ff');
      for (let i = 0; i < this.motePositions.length; i += 3) {
        const phase = i * 0.37;
        this.motePositions[i] += Math.sin(t * 0.42 + phase) * 0.32 * dt;
        this.motePositions[i + 1] += Math.sin(t * 0.65 + phase * 1.3) * 0.18 * dt + 0.08 * dt;
        this.motePositions[i + 2] += Math.cos(t * 0.38 + phase) * 0.28 * dt;
        if (this.motePositions[i + 1] > mAnchorY + 13 || Math.hypot(this.motePositions[i] - mAnchorX, this.motePositions[i + 2] - mAnchorZ) > 26) {
          this.motePositions[i] = mAnchorX + (Math.random() - 0.5) * 36;
          this.motePositions[i + 1] = mAnchorY + 0.6 + Math.random() * 10;
          this.motePositions[i + 2] = mAnchorZ + (Math.random() - 0.5) * 36;
        }
      }
      this.motePoints.geometry.attributes.position.needsUpdate = true;
    }

    if (this.damageFlash > 0) this.damageFlash = Math.max(0, this.damageFlash - dt * 1.8);
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.toast = null;
        this.emitHud();
      }
    }
  }

  private buildHudSnapshot(): HudSnapshot {
    const w = this.world;
    if (!w) {
      return {
        hp: 100, maxHp: 100, hunger: 100, stamina: 100, temperature: 37, ambientTemp: 19,
        bodyParts: createFullBodyParts(), biome: 'PLAINS', biomeName: 'Plains', season: 'SPRING',
        dayCount: 1, dayTime: 0.36, weather: 'clear', playerX: 0, playerY: 0, playerZ: 0, yaw: 0,
        difficulty: 'NORMAL', selectedHotbar: 0, hotbar: [], inventory: [],
        equipment: { head: null, chest: null, arms: null, legs: null },
        interactPrompt: null, harvestProgress: 0, targetName: null, targetHp: 0, targetMaxHp: 0,
        nearbyStations: { crafting_table: false, furnace: false, campfire: false },
        damageFlash: 0, lastDamagedPart: null, pointerLocked: false, mobsDefeated: 0,
        structuresDiscovered: 0, playtimeSeconds: 0, buildRotation: 0, buildValid: true,
        selectedBuildKind: null, toast: null, deathCause: null, activeChestId: null,
        activeChestSlots: [], inGameMessage: null, bleedingLevel: 0,
        nearWater: false, pilotingVehicle: null, fishing: null,
      };
    }

    const biomeSample = sampleBiome(w.player.x, w.player.z, w.seed, w.genConfig);
    const nearby = this.getNearbyStations();
    const ambientTemp = computeAmbientTemperature(
      biomeSample.biome, w.dayTime, w.weather, nearby.campfire, nearby.furnace,
      computeTotalArmorWarmth(w.player.equipment), w.season
    );
    const activeChest = this.panels.activeChestId ? this.buildings.get(this.panels.activeChestId)?.data.storage || [] : [];
    const piloting = this.pilotingVehicleId ? this.vehicles.get(this.pilotingVehicleId)?.data.kind || null : null;

    return {
      hp: Math.round(w.player.hp),
      maxHp: w.player.maxHp,
      hunger: Math.round(w.player.hunger),
      stamina: Math.round(w.player.stamina),
      temperature: Math.round(w.player.temperature * 10) / 10,
      ambientTemp,
      bodyParts: { ...w.player.bodyParts },
      biome: biomeSample.biome,
      biomeName: BIOMES[biomeSample.biome].name,
      season: w.season,
      dayCount: w.dayCount,
      dayTime: w.dayTime,
      weather: w.weather,
      playerX: Math.round(w.player.x),
      playerY: Math.round(w.player.y),
      playerZ: Math.round(w.player.z),
      yaw: w.player.yaw,
      difficulty: w.difficulty,
      selectedHotbar: w.player.selectedHotbar,
      hotbar: w.player.hotbar.map((s) => (s ? { ...s } : null)),
      inventory: w.player.inventory.map((s) => (s ? { ...s } : null)),
      equipment: {
        head: w.player.equipment.head ? { ...w.player.equipment.head } : null,
        chest: w.player.equipment.chest ? { ...w.player.equipment.chest } : null,
        arms: w.player.equipment.arms ? { ...w.player.equipment.arms } : null,
        legs: w.player.equipment.legs ? { ...w.player.equipment.legs } : null,
      },
      interactPrompt: this.interactPrompt,
      harvestProgress: this.harvestProgress,
      targetName: this.targetName,
      targetHp: Math.round(this.targetHp),
      targetMaxHp: this.targetMaxHp,
      nearbyStations: nearby,
      damageFlash: this.damageFlash,
      lastDamagedPart: this.lastDamagedPart,
      pointerLocked: this.pointerLocked,
      mobsDefeated: w.mobsDefeated,
      structuresDiscovered: w.discoveredStructures.length,
      playtimeSeconds: w.playtimeSeconds,
      buildRotation: this.buildRotation,
      buildValid: this.buildGhostValid,
      selectedBuildKind: this.getCurrentBuildKind(),
      toast: this.toast,
      deathCause: this.deathCause,
      activeChestId: this.panels.activeChestId,
      activeChestSlots: activeChest.map((s) => (s ? { ...s } : null)),
      inGameMessage: null,
      bleedingLevel: 0,
      nearWater: isNearWater(w.player.x, w.player.z, w.seed, w.genConfig),
      pilotingVehicle: piloting,
      fishing: this.fishingState ? { ...this.fishingState } : null,
    };
  }

  private emitHud(): void {
    this.onHudUpdate(this.buildHudSnapshot());
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl.fenceSync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = Math.max(0.001, (now - this.lastTime) / 1000);
    this.lastTime = now;
    const dt = Math.min(rawDt, 0.05);
    this.elapsedTotal += dt;

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
    } else if (this.mode === 'menu') {
      // Gentle hero 3/4 pendulum framing watchtower right-of-center, open riverboat left, airship & waterfall sky islands!
      this.menuAngle += dt * 0.085;
      const orbit = 0.34 + Math.sin(this.menuAngle) * 0.22;
      const radius = 38.5;
      const cx = Math.sin(orbit) * radius;
      const cz = -12 + Math.cos(orbit) * radius;
      const groundY = getTerrainHeight(cx, cz, this.menuSeed, this.menuConfig);
      this.camera.position.set(cx, Math.max(groundY + 7.6, 11.4), cz);
      this.camera.lookAt(-6.0, 9.6, -24);
      this.updateAmbientEffects(dt);
    } else if (this.mode === 'playing') {
      this.stepGameplay(dt);
      this.updateAmbientEffects(dt);
      this.updateParticles(dt);

      this.hudEmitAccum += dt;
      if (this.hudEmitAccum >= (this.fishingState ? 0.05 : 0.12)) {
        this.hudEmitAccum = 0;
        this.emitHud();
      }
    }

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleWindowBlur);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
    document.removeEventListener('mousemove', this.handleMouseMove);
    window.removeEventListener('mouseup', this.handleMouseUp);

    this.clearWorldMeshes();
    this.grassGeo.dispose();
    this.fernGeo.dispose();
    this.flowerGeo.dispose();
    this.pebbleGeo.dispose();
    this.renderer.dispose();
  }
}

export { buildCharacterModel } from './models';
export type { CharacterAppearance };
