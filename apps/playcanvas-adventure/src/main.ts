import {
  Application,
  Color,
  ElementInput,
  Entity,
  FILLMODE_FILL_WINDOW,
  Keyboard,
  Mouse,
  RESOLUTION_AUTO,
  Vec3,
} from 'playcanvas';
import { AudioManager } from './audio/AudioManager';
import { createWonderRankBridge } from './bridge/wonderrankBridge';
import { ThirdPersonCamera } from './camera/ThirdPersonCamera';
import { AdventureInput } from './input/AdventureInput';
import { isLitePlay } from './perf/litePlay';
import {
  DESKTOP_CAMERA,
  effectivePixelRatio,
  measurePresentation,
  type CameraProfile,
} from './perf/ViewportPresentation';
import { PlayerController } from './player/PlayerController';
import {
  loadIslandSave,
  seedIslandSave,
  setIslandSaveUser,
  type IslandSaveData,
} from './progress/IslandProgress';
import { CoinWallet } from './progress/CoinWallet';
import { bindMobileControls } from './ui/MobileControls';
import { updateSpeechBubbles } from './wonder/SpeechBubbles';
import { bindResourceHudToggle, refreshResourceHud, setObjective, whisper } from './wonder/Whisper';
import { buildWonderlandWorld } from './world/WonderlandWorld';

function wonderObjective(p: {
  gardenStyle?: string | null;
  shopStyle?: string | null;
  summitSeen?: boolean;
  ownedLand?: string[];
  wood: number;
  flowers: number;
}) {
  if (!p.gardenStyle) return 'Gather wood & flowers — build a garden by your cottage.';
  if (!p.shopStyle) return 'Visit the empty plot east of town and open a shop.';
  if ((p.ownedLand?.length ?? 1) < 2) return 'Claim new land and grow your island.';
  if (!p.summitSeen) return 'Follow the mountain trail south — the summit waits.';
  return 'Your island thrives. Explore, gather, and enjoy the day.';
}

async function main() {
  const bridge = createWonderRankBridge();
  const canvas = document.getElementById('application-canvas') as HTMLCanvasElement | null;
  const boot = document.getElementById('boot');
  const promptEl = document.getElementById('interact-prompt');
  const detailEl = document.getElementById('interact-detail');
  if (!canvas) {
    bridge.error('Missing canvas');
    return;
  }

  canvas.style.display = 'block';
  canvas.style.width = '100%';
  canvas.style.height = '100%';

  const input = new AdventureInput(canvas);
  (window as unknown as { __bellwaterInput?: AdventureInput }).__bellwaterInput = input;
  bindMobileControls(input);

  const touchPlay =
    isLitePlay() ||
    bridge.embedded ||
    document.body.classList.contains('touch-play');

  let presentation = measurePresentation(touchPlay);
  const applyCameraProfile = (cam: ThirdPersonCamera, profile: CameraProfile, snap = false) => {
    cam.distance = profile.distance;
    cam.height = profile.height;
    cam.pitch = profile.pitch;
    cam.shoulder = profile.shoulder;
    cam.minDistance = profile.minDistance;
    cam.maxDistance = profile.maxDistance;
    cam.setOutdoorFov(profile.fov);
    cam.setIndoorFov(profile.indoorFov);
    if (cam.cameraEntity.camera) {
      cam.cameraEntity.camera.fov = profile.fov;
      cam.cameraEntity.camera.farClip = profile.farClip;
    }
    if (snap) cam.snapToTarget();
  };

  const desktopBuy = document.getElementById('desktop-buy');
  // Laptop only — phone uses USE button, never "B"
  if (!touchPlay) {
    const fireBuy = (e?: Event) => {
      e?.preventDefault();
      e?.stopPropagation();
      if (document.pointerLockElement) document.exitPointerLock?.();
      input.queueVirtualBuy();
    };
    desktopBuy?.addEventListener('click', fireBuy);
    promptEl?.addEventListener('click', fireBuy);
    promptEl?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'b' || e.key === 'B') fireBuy(e);
    });
  } else {
    desktopBuy?.classList.remove('show');
    desktopBuy?.setAttribute('hidden', 'true');
  }

  try {
    if (bridge.embedded) {
      const bootStatus = document.querySelector('#boot .kicker:last-of-type');
      if (bootStatus) bootStatus.textContent = 'Loading your island…';
      const bootData = await bridge.waitForBootstrap(2200);
      setIslandSaveUser(bootData.userId ?? null);
      if (bootData.save) seedIslandSave(bootData.save as Partial<IslandSaveData>);
      // Quiz / WonderRank wallet coins win when higher than local island save
      if (typeof bootData.coins === 'number') {
        const cur = loadIslandSave();
        if (bootData.coins > (cur.coins ?? 0)) {
          seedIslandSave({ ...cur, coins: bootData.coins });
        }
      }
    }

    const app = new Application(canvas, {
      mouse: new Mouse(canvas),
      keyboard: new Keyboard(window),
      elementInput: new ElementInput(canvas),
      graphicsDeviceOptions: {
        alpha: false,
        antialias: true,
        powerPreference: presentation.render.highPerformance ? 'high-performance' : 'default',
        preferWebGl2: true,
      },
    });

    app.setCanvasFillMode(FILLMODE_FILL_WINDOW);
    // DPR: keep textures sharp; cap only when fill-rate needs it
    app.graphicsDevice.maxPixelRatio = effectivePixelRatio(presentation.render.dprCap);
    app.setCanvasResolution(RESOLUTION_AUTO);
    app.maxDeltaTime = 0.1;
    // Fog stays on — mobile uses DayNight.enableMobileQuality (tighter range), not FOG_NONE

    const refreshPresentation = () => {
      presentation = measurePresentation(touchPlay);
      app.graphicsDevice.maxPixelRatio = effectivePixelRatio(presentation.render.dprCap);
      app.resizeCanvas();
      document.body.classList.toggle('compact-play', presentation.compact);
      document.body.classList.toggle('landscape-play', presentation.landscape);
      document.body.classList.toggle('portrait-play', !presentation.landscape);
    };
    window.addEventListener('resize', refreshPresentation);
    window.addEventListener('orientationchange', () => window.setTimeout(refreshPresentation, 80));
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) refreshPresentation();
    });
    refreshPresentation();

    // Start the engine early so GLB asset loads can resolve (otherwise boot can hang on “Awakening…”)
    app.start();
    app.resizeCanvas();

    const status = document.querySelector('#boot .kicker:last-of-type');
    if (status) status.textContent = 'Awakening your island…';

    const world = await buildWonderlandWorld(app);
    // Align atmosphere with measured viewport (compact phones keep fog + soft shadows)
    if (presentation.compact) {
      world.dayNight.enableMobileQuality({
        softShadows: presentation.render.softShadows,
        shadowResolution: presentation.render.shadowResolution,
        shadowDistance: presentation.render.shadowDistance,
        fireflyStride: presentation.render.fireflyStride,
        fogStartScale: presentation.render.fogStartScale,
        fogEndScale: presentation.render.fogEndScale,
      });
    } else {
      world.dayNight.enableDesktopShadows({
        shadowResolution: presentation.render.shadowResolution,
        shadowDistance: presentation.render.shadowDistance,
      });
    }
    let lastObjText = '';
    const syncHud = () => {
      refreshResourceHud(world.progress.data);
      const obj = wonderObjective(world.progress.data);
      // Only refresh tip when the goal actually changes — gathering must not re-show it
      if (obj !== lastObjText) {
        lastObjText = obj;
        setObjective(obj);
        bridge.setObjective(obj);
      }
    };
    world.progress.onChange = () => syncHud();
    world.progress.onPersist = (data) => {
      bridge.event('wonderland.save', { save: data, userId: bridge.getBootstrap().userId });
    };
    // Pull quiz coins from WonderRank bootstrap into the island wallet
    const wallet = new CoinWallet(world.progress, bridge);
    void wallet;
    bindResourceHudToggle();
    syncHud();

    const audio = new AudioManager();

    const player = await PlayerController.create(app, new Vec3(0, 0, 22), {
      bounds: { minX: -160, maxX: 160, minZ: -320, maxZ: 95 },
      scale: 1.1,
      indoorScale: 0.78,
      sprintSpeed: 6.8,
      runSpeed: 4.8,
      walkSpeed: 3.2,
    });
    player.setCollisions(world.collisions);
    player.setWater(world.water);
    player.setGroundSampler((x, z) => world.heights.sample(x, z));
    player.onFootstep = () => audio.playFootstep();
    world.fox.setGroundSampler((x, z) => world.heights.sample(x, z));
    world.pets?.setGroundSampler((x, z) => world.heights.sample(x, z));

    // Soft rim light on the hero so they read against scenery
    {
      const rim = new Entity('HeroRim');
      rim.addComponent('light', {
        type: 'point',
        color: new Color(1, 0.92, 0.8),
        intensity: presentation.compact ? 0.22 : 0.28,
        range: 2.8,
        castShadows: false,
      });
      rim.setLocalPosition(0, 1.4, -0.6);
      player.entity.addChild(rim);
    }

    const camera = new ThirdPersonCamera(app, player.entity, canvas);
    // Camera AABB probes hitch WebView after long sprints — skip on compact touch
    if (!presentation.compact) {
      camera.setCollisions(world.collisions);
    }
    camera.yaw = 0;
    applyCameraProfile(camera, presentation.camera, true);
    player.entity.setEulerAngles(0, 180, 0);
    world.mountain.setCamera(camera);
    world.shop.setCamera(camera);
    world.garden.setCamera(camera);
    world.lots.setCamera(camera);
    camera.setPointerLockGate(() => !(world.shop.isChoosing || world.garden.isChoosing || world.lots.isChoosing));

    if (camera.cameraEntity.camera) {
      camera.cameraEntity.camera.clearColor = new Color(0.62, 0.74, 0.88);
    }

    // Re-apply aspect camera when rotating phone / resizing — desktop stays DESKTOP_CAMERA
    let lastProfileKey = '';
    const syncCameraToViewport = (snap = false) => {
      const profile = presentation.compact ? presentation.camera : DESKTOP_CAMERA;
      const key = `${profile.distance.toFixed(2)}:${profile.fov.toFixed(2)}:${profile.height.toFixed(2)}`;
      if (key === lastProfileKey && !snap) return;
      lastProfileKey = key;
      camera.setOutdoorFov(profile.fov);
      camera.setIndoorFov(profile.indoorFov);
      if (camera.isIndoor) {
        if (camera.cameraEntity.camera) camera.cameraEntity.camera.farClip = profile.farClip;
        return;
      }
      applyCameraProfile(camera, profile, snap);
    };
    syncCameraToViewport(true);
    const onViewportChange = () => {
      refreshPresentation();
      syncCameraToViewport(false);
    };
    window.addEventListener('resize', onViewportChange);
    window.addEventListener('orientationchange', () => window.setTimeout(onViewportChange, 100));

    (window as unknown as { __wonderDebug?: object }).__wonderDebug = {
      player,
      camera,
      app,
      progress: world.progress,
      presentation: () => ({
        ...presentation,
        canvas: { w: canvas.width, h: canvas.height },
        dpr: app.graphicsDevice.maxPixelRatio,
        fog: app.scene.fog?.type,
        cam: {
          distance: camera.distance,
          height: camera.height,
          pitch: camera.pitch,
          fov: camera.cameraEntity.camera?.fov,
        },
      }),
      getPose: () => {
        const p = player.entity.getPosition();
        return { x: p.x, y: p.y, z: p.z };
      },
      resetSave: () => {
        localStorage.removeItem('wonderrank.wonderland.v3');
        localStorage.removeItem('wonderrank.wonderland.v2');
        localStorage.removeItem('wonderrank.wonderland.v1');
        location.reload();
      },
    };

    const skyDay = new Color(0.62, 0.74, 0.88);
    const skyDusk = new Color(0.72, 0.55, 0.48);
    const skyNight = new Color(0.08, 0.1, 0.18);
    let lastSky = -1;
    let tipShown = false;
    let tick = 0;

    window.setTimeout(() => {
      if (tipShown) return;
      tipShown = true;
      whisper(
        touchPlay
          ? 'Welcome to your warm town · Left stick move · USE to build & gather'
          : 'Welcome home — build cute shops on empty lots · WASD · E interact · B buy',
        5200,
      );
    }, 1800);

    let lastPrompt = '';
    let lastPromptShow = false;
    let lastDetail = '';
    let cachedActive: ReturnType<typeof world.interacts.update> = null;

    app.on('update', (dt: number) => {
      const frameDt = Math.min(dt, 0.05);
      tick++;
      // Compact phones throttle secondary systems lightly — visuals stay full
      const lite = presentation.compact;

      const choosing = world.shop.isChoosing || world.garden.isChoosing || world.lots.isChoosing;
      const locked = choosing || world.mountain.isRevealing;
      const sample = input.sample();
      if (!locked) {
        camera.applyLook(sample.lookDx, sample.lookDy);
        player.update(frameDt, camera.yaw, sample);
      }

      const pos = player.entity.getPosition();
      const climbH = world.heights.sample(pos.x, pos.z);
      if (!lite) {
        world.dayNight.setPlayerPos(pos.x, pos.z, climbH);
        world.life.setPlayerPos(pos.x, pos.z);
      } else if (tick % 4 === 0) {
        world.dayNight.setPlayerPos(pos.x, pos.z, climbH);
        world.life.setPlayerPos(pos.x, pos.z);
      }

      const indoor = world.houses.update(pos.x, pos.z);
      camera.setIndoor(indoor);
      player.setIndoor(!!indoor);

      const profile = presentation.compact ? presentation.camera : DESKTOP_CAMERA;
      const baseDist = profile.distance;
      const baseH = profile.height;
      const basePitch = profile.pitch;
      const baseFov = profile.fov;
      if (!indoor) {
        if (climbH > 1.5) {
          const h = Math.min(climbH, 28);
          camera.distance = Math.min(profile.climbMaxDistance, baseDist + h * 0.1);
          camera.height = baseH + Math.min(0.9, h * 0.04);
          camera.pitch = Math.min(basePitch + 5, basePitch + h * 0.08);
        } else {
          if (camera.height > baseH + 0.2) camera.height = baseH;
          // Dreamy follow: soft zoom when something is interactable
          const zoomIn = presentation.compact ? 0.95 : 0.9;
          const wantDist = !locked && cachedActive ? baseDist * zoomIn : baseDist;
          camera.distance += (wantDist - camera.distance) * Math.min(1, frameDt * 2.4);
        }
      }

      camera.update(frameDt);
      updateSpeechBubbles(camera.cameraEntity);
      if (!lite || tick % 3 === 0) world.dayNight.update(frameDt * (lite ? 3 : 1));

      if (!lite && tick % 2 === 0) {
        world.life.update(frameDt * 2);
        world.villagers.update(frameDt * 2);
        world.fox.update(frameDt * 2, pos);
        world.pets.update(frameDt * 2, pos);
        world.shoppers.update(frameDt * 2);
      } else if (lite && tick % 2 === 0) {
        world.life.update(frameDt * 2);
        world.villagers.update(frameDt * 2);
        world.fox.update(frameDt * 2, pos);
        world.pets.update(frameDt * 2, pos);
        world.shoppers.update(frameDt * 2);
      }

      if (!lite || world.mountain.isRevealing) world.mountain.update(frameDt);
      if (tick % (lite ? 6 : 3) === 0) world.shop.update(frameDt * (lite ? 6 : 3));
      if (tick % (lite ? 6 : 3) === 0) world.lots.update(frameDt * (lite ? 6 : 3));
      if (tick % (lite ? 8 : 3) === 0) world.land.update(frameDt * (lite ? 8 : 3));
      if (tick % (lite ? 4 : 2) === 0) world.garden.update(frameDt * (lite ? 4 : 2));
      if (tick % (lite ? 4 : 2) === 0) world.resources.update(frameDt * (lite ? 4 : 2));

      if (camera.cameraEntity.camera) {
        const sky = world.dayNight.isNight ? 2 : world.dayNight.phase > 0.45 && world.dayNight.phase < 0.62 ? 1 : 0;
        if (sky !== lastSky) {
          lastSky = sky;
          camera.cameraEntity.camera.clearColor = sky === 2 ? skyNight : sky === 1 ? skyDusk : skyDay;
        }
        const sprinting = !locked && !indoor && sample.sprint && !sample.walk;
        const want = indoor
          ? profile.indoorFov
          : sprinting
            ? baseFov + (presentation.compact ? 2 : 3)
            : baseFov;
        const cur = camera.cameraEntity.camera.fov;
        if (Math.abs(cur - want) > 0.05) {
          camera.cameraEntity.camera.fov = cur + (want - cur) * Math.min(1, frameDt * 6);
        }
      }

      if (!locked && (!lite || tick % 3 === 0)) {
        cachedActive = world.interacts.update(pos.x, pos.z);
      } else if (locked) {
        cachedActive = null;
      }
      const active = locked ? null : cachedActive;

      if (promptEl) {
        let text = '';
        let detail = '';
        let show = false;
        if (locked) {
          show = false;
        } else if (player.isSitting) {
          text = touchPlay ? 'USE — stand up' : 'E  Stand';
          show = true;
        } else if (active?.sitSpot) {
          text = touchPlay ? `USE — ${active.prompt}` : `E  ${active.prompt}`;
          show = true;
        } else if (active?.kind === 'door') {
          text =
            active.prompt === 'Close'
              ? touchPlay
                ? 'USE — close door'
                : 'E  Close door'
              : touchPlay
                ? 'USE — open'
                : 'E  Open';
          show = true;
        } else if (active) {
          const buyLabel =
            active.prompt.toLowerCase().includes('shop') ||
            active.prompt.toLowerCase().includes('garden') ||
            active.prompt.toLowerCase().includes('build') ||
            active.id.includes('_buy_') ||
            active.id.endsWith('_build');
          if (touchPlay) {
            text = `USE — ${active.prompt}`;
          } else {
            text = buyLabel ? `B  Buy — ${active.prompt}` : `E  ${active.prompt}`;
          }
          detail = active.detail ?? '';
          show = true;
        }
        if (show !== lastPromptShow || text !== lastPrompt) {
          lastPromptShow = show;
          lastPrompt = text;
          if (show) {
            promptEl.textContent = text;
            promptEl.classList.add('show');
          } else {
            promptEl.classList.remove('show');
          }
        }
        if (detailEl) {
          const nextDetail = show ? detail : '';
          if (nextDetail !== lastDetail) {
            lastDetail = nextDetail;
            if (nextDetail) {
              detailEl.textContent = nextDetail;
              detailEl.classList.add('show');
              document.body.classList.add('has-interact-detail');
            } else {
              detailEl.textContent = '';
              detailEl.classList.remove('show');
              document.body.classList.remove('has-interact-detail');
            }
          }
        }
        document.body.classList.toggle('has-interact-prompt', show);
        if (desktopBuy && !touchPlay) {
          const buyTarget = world.interacts.findNearestBuyable(pos.x, pos.z, 7);
          if (buyTarget && !locked) {
            desktopBuy.textContent = `B · Buy`;
            desktopBuy.classList.add('show');
          } else {
            desktopBuy.classList.remove('show');
          }
        }
      }

      if (!locked && (sample.buyPressed || sample.interactPressed)) {
        if (player.isSitting) player.standUp();
        else if (active?.sitSpot && !sample.buyPressed) player.sitAt(active.sitSpot);
        else {
          const buyTarget =
            sample.buyPressed || (active && (active.id.includes('_buy_') || active.id.endsWith('_build') || active.kind === 'use'))
              ? world.interacts.findNearestBuyable(pos.x, pos.z, 7) ?? active
              : active;
          if (buyTarget) {
            if (document.pointerLockElement) document.exitPointerLock?.();
            audio.playUi();
            void world.interacts.tryActivateItem(buyTarget);
          } else if (active) {
            audio.playUi();
            void world.interacts.tryActivate();
          } else if (sample.buyPressed || (touchPlay && sample.interactPressed)) {
            whisper(
              touchPlay
                ? 'Walk onto a BUILD SHOP lot, then tap USE.'
                : 'Walk onto a BUILD SHOP lot, then press B to buy.',
            );
          }
        }
      }
    });

    window.addEventListener('beforeunload', () => world.progress.flush());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) world.progress.flush();
    });

    boot?.classList.add('hidden');
    bridge.ready();
    bridge.event('island.entered');
    console.info(
      '[Wonderland] presentation',
      presentation.compact ? 'compact' : 'desktop',
      `${window.innerWidth}x${window.innerHeight}`,
      `cam d=${presentation.camera.distance.toFixed(2)} fov=${presentation.camera.fov.toFixed(1)}`,
      `dpr=${app.graphicsDevice.maxPixelRatio}`,
      `canvas=${canvas.width}x${canvas.height}`,
    );
  } catch (err) {
    console.error(err);
    const message = err instanceof Error ? err.message : 'Failed to start';
    if (boot) {
      boot.classList.remove('hidden');
      boot.innerHTML = `<div class="kicker">WONDERRANK</div><h1>Couldn’t load</h1><div class="kicker">${message}</div>
        <button type="button" id="boot-reset" style="margin-top:14px;padding:10px 16px;border-radius:12px;border:0;cursor:pointer;font:600 14px Fraunces,Georgia,serif;background:#f0c98a;color:#3d2e24">Reset save & reload</button>`;
      document.getElementById('boot-reset')?.addEventListener('click', () => {
        localStorage.removeItem('wonderrank.wonderland.v3');
        localStorage.removeItem('wonderrank.wonderland.v2');
        localStorage.removeItem('wonderrank.wonderland.v1');
        location.href = location.pathname + '?v=' + Date.now();
      });
    }
    bridge.error(message);
  }
}

void main();
