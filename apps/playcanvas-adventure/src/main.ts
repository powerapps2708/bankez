import {
  Application,
  Color,
  ElementInput,
  Entity,
  FILLMODE_FILL_WINDOW,
  FOG_NONE,
  Keyboard,
  Mouse,
  RESOLUTION_AUTO,
  Vec3,
} from 'playcanvas';
import { AudioManager } from './audio/AudioManager';
import { createBankezBridge } from './bridge/bankezBridge';
import { ThirdPersonCamera } from './camera/ThirdPersonCamera';
import { AdventureInput } from './input/AdventureInput';
import { isLitePlay } from './perf/litePlay';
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
  const bridge = createBankezBridge();
  const canvas = document.getElementById('application-canvas') as HTMLCanvasElement | null;
  const boot = document.getElementById('boot');
  const promptEl = document.getElementById('interact-prompt');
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
      // Quiz / Bankez wallet coins win when higher than local island save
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
        powerPreference: touchPlay ? 'low-power' : 'high-performance',
        preferWebGl2: true,
      },
    });

    app.setCanvasFillMode(FILLMODE_FILL_WINDOW);
    // DPR — sharper on phone (blur felt soft at 1.5)
    const dprCap = touchPlay ? 2.0 : 2.0;
    const dpr = Math.min(dprCap, Math.max(1, window.devicePixelRatio || 1));
    app.graphicsDevice.maxPixelRatio = dpr;
    app.setCanvasResolution(RESOLUTION_AUTO);
    app.maxDeltaTime = 0.1;
    if (touchPlay) {
      app.scene.fog.type = FOG_NONE;
    }
    const resize = () => {
      app.graphicsDevice.maxPixelRatio = Math.min(
        2.0,
        Math.max(1, window.devicePixelRatio || 1),
      );
      app.resizeCanvas();
    };
    window.addEventListener('resize', resize);
    window.addEventListener('orientationchange', () => window.setTimeout(resize, 80));
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) resize();
    });
    resize();

    // Start the engine early so GLB asset loads can resolve (otherwise boot can hang on “Awakening…”)
    app.start();
    app.resizeCanvas();

    const status = document.querySelector('#boot .kicker:last-of-type');
    if (status) status.textContent = 'Awakening your island…';

    const world = await buildWonderlandWorld(app);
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
    // Pull quiz coins from Bankez bootstrap into the island wallet
    const wallet = new CoinWallet(world.progress, bridge);
    void wallet;
    bindResourceHudToggle();
    syncHud();

    const audio = new AudioManager();

    const player = await PlayerController.create(app, new Vec3(0, 0, 22), {
      bounds: { minX: -95, maxX: 95, minZ: -320, maxZ: 85 },
      scale: touchPlay ? 1.72 : 1.55,
      indoorScale: touchPlay ? 0.85 : 0.78,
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

    // Soft rim light on the hero so they read against scenery (desktop only)
    if (!touchPlay) {
      const rim = new Entity('HeroRim');
      rim.addComponent('light', {
        type: 'point',
        color: new Color(1, 0.92, 0.8),
        intensity: 0.28,
        range: 2.8,
        castShadows: false,
      });
      rim.setLocalPosition(0, 1.4, -0.6);
      player.entity.addChild(rim);
    }

    const camera = new ThirdPersonCamera(app, player.entity, canvas);
    // Camera AABB probes hitch WebView after long sprints — skip on touch/embedded
    if (!touchPlay) {
      camera.setCollisions(world.collisions);
    }
    camera.yaw = 0;
    camera.pitch = touchPlay ? 10 : 11;
    // Mobile: closer camera so the world reads bigger (was feeling tiny)
    camera.distance = touchPlay ? 7.4 : 10.2;
    camera.height = touchPlay ? 2.05 : 2.35;
    camera.shoulder = 0.5;
    camera.minDistance = touchPlay ? 4.2 : 5;
    camera.maxDistance = touchPlay ? 12 : 16;
    camera.snapToTarget();
    player.entity.setEulerAngles(0, 180, 0);
    world.mountain.setCamera(camera);
    world.shop.setCamera(camera);
    world.garden.setCamera(camera);
    world.lots.setCamera(camera);
    camera.setPointerLockGate(() => !(world.shop.isChoosing || world.garden.isChoosing || world.lots.isChoosing));

    if (camera.cameraEntity.camera) {
      camera.cameraEntity.camera.clearColor = new Color(0.86, 0.78, 0.82);
      camera.cameraEntity.camera.farClip = touchPlay ? 320 : 480;
      camera.cameraEntity.camera.fov = touchPlay ? 48 : 52;
    }

    (window as unknown as { __wonderDebug?: object }).__wonderDebug = {
      player,
      camera,
      app,
      progress: world.progress,
      getPose: () => {
        const p = player.entity.getPosition();
        return { x: p.x, y: p.y, z: p.z };
      },
      resetSave: () => {
        localStorage.removeItem('bankez.wonderland.v3');
        localStorage.removeItem('bankez.wonderland.v2');
        localStorage.removeItem('bankez.wonderland.v1');
        location.reload();
      },
    };

    const skyDay = new Color(0.86, 0.78, 0.82);
    const skyDusk = new Color(0.82, 0.52, 0.45);
    const skyNight = new Color(0.1, 0.1, 0.2);
    let lastSky = -1;
    const baseFov = 52;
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
    let cachedActive: ReturnType<typeof world.interacts.update> = null;

    app.on('update', (dt: number) => {
      const frameDt = Math.min(dt, 0.05);
      tick++;
      // Touch is always "stressed" — never run full secondary stack every frame
      const lite = touchPlay;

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
      } else if (tick % 8 === 0) {
        world.dayNight.setPlayerPos(pos.x, pos.z, climbH);
      }

      const indoor = world.houses.update(pos.x, pos.z);
      camera.setIndoor(indoor);
      player.setIndoor(!!indoor);

      const baseDist = touchPlay ? 7.4 : 10.2;
      const baseH = touchPlay ? 2.05 : 2.35;
      if (!indoor) {
        if (climbH > 1.5) {
          const h = Math.min(climbH, 28);
          camera.distance = Math.min(touchPlay ? 10.5 : 12.5, baseDist + h * 0.1);
          camera.height = baseH + Math.min(0.9, h * 0.04);
          camera.pitch = Math.min(16, (touchPlay ? 10 : 12) + h * 0.08);
        } else {
          if (camera.height > baseH + 0.2) camera.height = baseH;
          // Dreamy follow: soft zoom when something is interactable
          const wantDist = !locked && cachedActive ? baseDist * 0.9 : baseDist;
          camera.distance += (wantDist - camera.distance) * Math.min(1, frameDt * 2.4);
        }
      }

      camera.update(frameDt);
      updateSpeechBubbles(camera.cameraEntity);
      if (!lite || tick % 6 === 0) world.dayNight.update(frameDt * (lite ? 6 : 1));

      if (!lite && tick % 2 === 0) {
        world.life.update(frameDt * 2);
        world.villagers.update(frameDt * 2);
        world.fox.update(frameDt * 2, pos);
        world.pets.update(frameDt * 2, pos);
        world.shoppers.update(frameDt * 2);
      } else if (lite && tick % 3 === 0) {
        // Keep townfolk moving smoothly on phone (was every 8 frames — looked stuck)
        world.villagers.update(frameDt * 3);
        world.fox.update(frameDt * 3, pos);
        world.pets.update(frameDt * 3, pos);
        world.shoppers.update(frameDt * 3);
      }

      if (!lite || world.mountain.isRevealing) world.mountain.update(frameDt);
      if (tick % (lite ? 10 : 3) === 0) world.shop.update(frameDt * (lite ? 10 : 3));
      if (tick % (lite ? 10 : 3) === 0) world.lots.update(frameDt * (lite ? 10 : 3));
      if (tick % (lite ? 12 : 3) === 0) world.land.update(frameDt * (lite ? 12 : 3));
      if (tick % (lite ? 8 : 2) === 0) world.garden.update(frameDt * (lite ? 8 : 2));
      if (tick % (lite ? 8 : 2) === 0) world.resources.update(frameDt * (lite ? 8 : 2));

      if (camera.cameraEntity.camera) {
        const sky = world.dayNight.isNight ? 2 : world.dayNight.phase > 0.45 && world.dayNight.phase < 0.62 ? 1 : 0;
        if (sky !== lastSky) {
          lastSky = sky;
          camera.cameraEntity.camera.clearColor = sky === 2 ? skyNight : sky === 1 ? skyDusk : skyDay;
        }
        if (!lite) {
          const sprinting = !locked && !indoor && sample.sprint && !sample.walk;
          const want = indoor ? 58 : sprinting ? baseFov + 3 : baseFov;
          const cur = camera.cameraEntity.camera.fov;
          if (Math.abs(cur - want) > 0.05) {
            camera.cameraEntity.camera.fov = cur + (want - cur) * Math.min(1, frameDt * 6);
          }
        } else if (indoor && camera.cameraEntity.camera.fov !== 56) {
          camera.cameraEntity.camera.fov = 56;
        } else if (!indoor && camera.cameraEntity.camera.fov !== baseFov) {
          camera.cameraEntity.camera.fov = baseFov;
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
            text = buyLabel ? `USE — ${active.prompt}` : `USE — ${active.prompt}`;
          } else {
            text = buyLabel ? `B  Buy — ${active.prompt}` : `E  ${active.prompt}`;
          }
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
    console.info('[Wonderland] launch polish', canvas.width, canvas.height);
  } catch (err) {
    console.error(err);
    const message = err instanceof Error ? err.message : 'Failed to start';
    if (boot) {
      boot.classList.remove('hidden');
      boot.innerHTML = `<div class="kicker">BANKEZ</div><h1>Couldn’t load</h1><div class="kicker">${message}</div>
        <button type="button" id="boot-reset" style="margin-top:14px;padding:10px 16px;border-radius:12px;border:0;cursor:pointer;font:600 14px Fraunces,Georgia,serif;background:#f0c98a;color:#3d2e24">Reset save & reload</button>`;
      document.getElementById('boot-reset')?.addEventListener('click', () => {
        localStorage.removeItem('bankez.wonderland.v3');
        localStorage.removeItem('bankez.wonderland.v2');
        localStorage.removeItem('bankez.wonderland.v1');
        location.href = location.pathname + '?v=' + Date.now();
      });
    }
    bridge.error(message);
  }
}

void main();
