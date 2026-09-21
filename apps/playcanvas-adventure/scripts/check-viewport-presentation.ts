/**
 * Quick viewport camera profile sanity checks (no DOM).
 * Run: npx tsx scripts/check-viewport-presentation.ts
 */
import {
  DESKTOP_CAMERA,
  cameraForViewport,
  isCompactViewport,
  renderQualityForViewport,
} from '../src/perf/ViewportPresentation';

function approx(a: number, b: number, eps = 0.15) {
  if (Math.abs(a - b) > eps) throw new Error(`expected ${b}, got ${a}`);
}

const desktop = cameraForViewport(1920, 1080);
approx(desktop.distance, DESKTOP_CAMERA.distance, 0.01);
approx(desktop.fov, DESKTOP_CAMERA.fov, 0.01);
if (isCompactViewport(1920, 1080)) throw new Error('desktop marked compact');

const landA = cameraForViewport(844, 390);
const landB = cameraForViewport(932, 430);
const port = cameraForViewport(390, 844);

if (!isCompactViewport(844, 390)) throw new Error('844x390 should be compact');
if (landA.distance >= DESKTOP_CAMERA.distance) throw new Error('mobile should be closer');
if (landA.fov >= DESKTOP_CAMERA.fov) throw new Error('mobile FOV should be tighter');
if (landB.distance > landA.distance + 0.5) throw new Error('wider phone should not be farther');
if (port.distance > landA.distance + 0.8) throw new Error('portrait should stay close');

const rq = renderQualityForViewport(844, 390, 3);
if (rq.dprCap > 2) throw new Error('dpr cap too high');
if (!rq.softShadows || !rq.keepAtmosphere) throw new Error('mobile should keep atmosphere/shadows');

console.log('OK viewport presentation');
console.table({
  desktop_1920x1080: desktop,
  mobile_844x390: landA,
  mobile_932x430: landB,
  mobile_390x844: port,
});
console.log('render 844x390 @3x', rq);
