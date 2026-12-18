// REAL 3D mode: streams Google Photorealistic 3D Tiles (the same 3D city as Google Maps / Google Earth)
// around the line, re-oriented so that (LAT0, LON0) is the origin, +y is up, +x east, -z north.
// Needs a Google Maps Platform API key with the "Map Tiles API" enabled. Tiles stream live from Google
// and are never stored, as Google's terms require; the attribution text must stay on screen.
import { TilesRenderer } from '3d-tiles-renderer';
import { GoogleCloudAuthPlugin, ReorientationPlugin, GLTFExtensionsPlugin, TileCompressionPlugin } from '3d-tiles-renderer/plugins';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';

export function setupRealCity(THREE, { scene, camera, renderer, lat, lon, key, height = 80, onStatus = () => {} }) {
  const url = 'https://tile.googleapis.com/v1/3dtiles/root.json';
  const tiles = new TilesRenderer(key === 'proxy' ? url : undefined);
  if (key !== 'proxy') tiles.registerPlugin(new GoogleCloudAuthPlugin({ apiToken: key, autoRefreshToken: true }));
  const draco = new DRACOLoader().setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
  tiles.registerPlugin(new GLTFExtensionsPlugin({ dracoLoader: draco }));
  tiles.registerPlugin(new TileCompressionPlugin());
  tiles.registerPlugin(new ReorientationPlugin({ lat: lat * Math.PI / 180, lon: lon * Math.PI / 180, height, up: '+y', recenter: true }));
  tiles.errorTarget = matchMedia('(pointer: coarse)').matches ? 24 : 12;
  tiles.setCamera(camera);
  tiles.setResolutionFromRenderer(camera, renderer);
  scene.add(tiles.group);

  // Night look: darken and tint the photo textures; keep a list so N can switch day/night.
  const mats = new Set();
  const NIGHT = new THREE.Color(0.30, 0.30, 0.48), DAY = new THREE.Color(1, 1, 1);
  let night = true;
  tiles.addEventListener('load-model', ({ scene: s }) => {
    s.traverse(o => {
      if (!o.material) return;
      for (const m of [].concat(o.material)) { mats.add(m); m.color?.copy(night ? NIGHT : DAY); m.fog = true; m.needsUpdate = true; }
    });
  });
  tiles.addEventListener('dispose-model', ({ scene: s }) => s.traverse(o => { if (o.material) [].concat(o.material).forEach(m => mats.delete(m)); }));
  let failed = false;
  tiles.addEventListener('load-error', e => { if (!failed) { failed = true; onStatus('error', String(e.error?.message || e.error || 'load error')); } });
  tiles.addEventListener('load-tile-set', () => onStatus('ok'));

  const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0);
  return {
    tiles,
    update() { camera.updateMatrixWorld(); tiles.setResolutionFromRenderer(camera, renderer); tiles.update(); },
    setNight(v) { night = v; mats.forEach(m => m.color?.copy(v ? NIGHT : DAY)); },
    get night() { return night; },
    // Height of the real surface (ground, roof or bridge) under x,z, or null if nothing loaded there yet.
    surfaceAt(x, z, from = 400) {
      ray.set(new THREE.Vector3(x, from, z), down); ray.far = from + 400;
      const hit = ray.intersectObject(tiles.group, true)[0];
      return hit ? hit.point.y : null;
    },
    attributions() {
      const out = []; tiles.getAttributions(out);
      return out.filter(a => a.type === 'string').map(a => a.value).join(' · ');
    },
    loading() { return tiles.stats ? tiles.stats.downloading + tiles.stats.parsing : 0; }
  };
}
