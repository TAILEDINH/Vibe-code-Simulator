import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  BUILD_NAV_CATEGORIES,
  filterAndSortCatalogItems,
  getItemsForNavCategory,
  mapToolOrItemCategoryToNav,
} from '../src/components/build/buildStudioConfig';
import { OFFICE_ITEM_CATALOG } from '../src/core/office/officeCatalog';
import {
  VIRTUAL_OFFICE_GRID_HEIGHT,
  VIRTUAL_OFFICE_GRID_WIDTH,
} from '../src/core/office/officeTypes';
import { getDirectionalSpriteInfo, OFFICE_SPRITE_MANIFEST } from '../src/office25d/assetManifest';
import { GUIDE_TOPIC_MAP } from '../src/core/guide';
import {
  assignRoomFunctionAction,
  createFreeformRoomAction,
  createInitialState,
  moveOrRotateOfficeObjectAction,
  placeOfficeObjectAction,
  removeOfficeObjectAction,
} from '../src/engine/simulation';
import { validateSerializedGameState } from '../src/engine/storage';

const ROOT = process.cwd();
let passed = 0;

function run(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`  [PASS] ${name}`);
}

console.log('=== Virtual Studio Build Mode Redesign Verification Suite ===');

run('Build Studio defines exactly 6 clean navigation categories covering 100% of OFFICE_ITEM_CATALOG with zero orphans', () => {
  assert.equal(BUILD_NAV_CATEGORIES.length, 6);
  const itemNavIds = ['furniture', 'equipment', 'lighting_utils', 'decor'] as const;
  const covered = new Set<string>();

  for (const navId of itemNavIds) {
    const items = getItemsForNavCategory(navId);
    assert.ok(items.length > 0, `Category ${navId} should not be empty`);
    for (const item of items) {
      assert.ok(!covered.has(item.id), `Item ${item.id} appears in duplicate Build Studio nav categories`);
      covered.add(item.id);
    }
  }

  for (const item of OFFICE_ITEM_CATALOG) {
    assert.ok(covered.has(item.id), `Catalog item ${item.id} (cat=${item.category}) is missing from Build Studio nav`);
    const mapped = mapToolOrItemCategoryToNav(item.category);
    assert.ok(itemNavIds.includes(mapped as (typeof itemNavIds)[number]));
  }
  assert.equal(covered.size, OFFICE_ITEM_CATALOG.length);
});

run('Dual catalog filtering works across Search, Functional vs Decor, Department affinity, and Price Sort', () => {
  const functionalOnly = filterAndSortCatalogItems({
    navCategory: 'furniture',
    searchQuery: '',
    filterMode: 'functional',
    departmentFilter: 'all',
    sortMode: 'default',
  });
  assert.ok(functionalOnly.length > 0);
  assert.ok(functionalOnly.every((i) => i.kind !== 'decoration'));

  const cosmeticOnly = filterAndSortCatalogItems({
    navCategory: 'decor',
    searchQuery: '',
    filterMode: 'cosmetic',
    departmentFilter: 'all',
    sortMode: 'default',
  });
  assert.ok(cosmeticOnly.length > 0);
  assert.ok(cosmeticOnly.every((i) => i.kind === 'decoration'));

  const sortedAsc = filterAndSortCatalogItems({
    navCategory: 'furniture',
    searchQuery: '',
    filterMode: 'all',
    departmentFilter: 'all',
    sortMode: 'price_asc',
  });
  for (let i = 1; i < sortedAsc.length; i++) {
    assert.ok(sortedAsc[i]!.cost >= sortedAsc[i - 1]!.cost, 'price_asc sort order violated');
  }

  const sortedDesc = filterAndSortCatalogItems({
    navCategory: 'furniture',
    searchQuery: '',
    filterMode: 'all',
    departmentFilter: 'all',
    sortMode: 'price_desc',
  });
  for (let i = 1; i < sortedDesc.length; i++) {
    assert.ok(sortedDesc[i]!.cost <= sortedDesc[i - 1]!.cost, 'price_desc sort order violated');
  }

  const engItems = filterAndSortCatalogItems({
    navCategory: 'equipment',
    searchQuery: '',
    filterMode: 'all',
    departmentFilter: 'engineering',
    sortMode: 'default',
  });
  assert.ok(engItems.length > 0);

  const searchDesk = filterAndSortCatalogItems({
    navCategory: 'furniture',
    searchQuery: 'desk',
    filterMode: 'all',
    departmentFilter: 'all',
    sortMode: 'default',
  });
  assert.ok(searchDesk.length > 0, 'Search query "desk" should return matching desks');
});

run('Every catalog item resolves to a real verified Kenney sprite asset in OFFICE_SPRITE_MANIFEST', () => {
  for (const item of OFFICE_ITEM_CATALOG) {
    const entry = OFFICE_SPRITE_MANIFEST[item.id];
    assert.ok(entry, `Missing OFFICE_SPRITE_MANIFEST entry for ${item.id}`);
    const dirInfo = getDirectionalSpriteInfo(item.id, 0);
    assert.ok(dirInfo?.dir?.path, `Could not resolve directional sprite for ${item.id}`);
    const spriteFile = path.join(ROOT, 'public', 'assets', 'office25d', 'sprites', dirInfo.dir.path);
    assert.ok(fs.existsSync(spriteFile), `Missing sprite PNG on disk for ${item.id}: ${spriteFile}`);
  }
});

run('32x32 construction grid, room draw, department assignment, object place/rotate/move/sell & save round-trip stay intact', () => {
  assert.equal(VIRTUAL_OFFICE_GRID_WIDTH, 32);
  assert.equal(VIRTUAL_OFFICE_GRID_HEIGHT, 32);

  let state = createInitialState('en');
  state = { ...state, money: 10_000 };

  // Find a non-overlapping 4x4 rect inside unlockedBounds
  const b = state.virtualOffice.unlockedBounds;
  let candidateRect: { x: number; y: number; width: number; height: number } | null = null;
  for (let y = b.minY; y <= b.maxY - 4 && !candidateRect; y++) {
    for (let x = b.minX; x <= b.maxX - 4 && !candidateRect; x++) {
      const overlaps = state.virtualOffice.rooms.some(
        (r) => x < r.x + r.width && x + 4 > r.x && y < r.y + r.height && y + 4 > r.y
      );
      if (!overlaps) {
        candidateRect = { x, y, width: 4, height: 4 };
      }
    }
  }
  assert.ok(candidateRect, 'Expected an open 4x4 plot inside starter unlockedBounds');

  const roomRes = createFreeformRoomAction(state, candidateRect!);
  assert.ok(!roomRes.error, `Expected valid room creation, got: ${roomRes.error}`);
  state = roomRes.state;
  const newRoom = state.virtualOffice.rooms[state.virtualOffice.rooms.length - 1]!;
  assert.equal(newRoom.width, 4);
  assert.equal(newRoom.height, 4);

  const assignRes = assignRoomFunctionAction(state, newRoom.id, 'design');
  assert.ok(!assignRes.error, `Expected valid room assignment, got: ${assignRes.error}`);
  state = assignRes.state;
  assert.equal(
    state.virtualOffice.rooms.find((r) => r.id === newRoom.id)?.departmentId,
    'design'
  );

  const deskItem = OFFICE_ITEM_CATALOG.find(
    (i) => i.placementLayer === 'floor' && i.rotatable && i.width <= 2 && i.height <= 2
  )!;
  assert.ok(deskItem, 'Expected at least one rotatable floor item in OFFICE_ITEM_CATALOG');
  const beforePlaceMoney = state.money;
  const placeRes = placeOfficeObjectAction(state, {
    itemId: deskItem.id,
    gridX: newRoom.x + 1,
    gridY: newRoom.y + 1,
    rotationDeg: 0,
  });
  assert.ok(!placeRes.error, `Expected valid desk placement, got: ${placeRes.error}`);
  state = placeRes.state;
  assert.equal(state.money, beforePlaceMoney - deskItem.cost);

  const placedObj = state.virtualOffice.placedObjects[state.virtualOffice.placedObjects.length - 1]!;
  const rotRes = moveOrRotateOfficeObjectAction(state, placedObj.instanceId, { rotationDeg: 90 });
  assert.ok(!rotRes.error, `Expected valid rotation, got: ${rotRes.error}`);
  state = rotRes.state;
  assert.equal(
    state.virtualOffice.placedObjects.find((o) => o.instanceId === placedObj.instanceId)?.rotationDeg,
    90
  );

  // Save/load round-trip preserves 32x32 rooms & placed object coordinates
  const json = JSON.stringify(state);
  assert.equal(validateSerializedGameState(json), true, 'Serialized state should pass save validation');
  const restored = JSON.parse(json) as typeof state;
  assert.equal(
    restored.virtualOffice.rooms.find((r) => r.id === newRoom.id)?.departmentId,
    'design'
  );
  assert.equal(
    restored.virtualOffice.placedObjects.find((o) => o.instanceId === placedObj.instanceId)?.rotationDeg,
    90
  );

  // Sell refunds 70%
  const beforeSellMoney = state.money;
  const sellRes = removeOfficeObjectAction(state, placedObj.instanceId);
  assert.ok(!sellRes.error);
  state = sellRes.state;
  assert.equal(state.money, beforeSellMoney + Math.round(deskItem.cost * 0.7));
});

run('Build Studio UI eliminates legacy cream surfaces, orange coral active buttons, and wires dedicated build_studio Guide topic', () => {
  assert.ok(GUIDE_TOPIC_MAP.build_studio, 'Expected build_studio topic in GUIDE_TOPIC_MAP');
  assert.ok(GUIDE_TOPIC_MAP.build_studio.stepsEn.length >= 4);
  assert.ok(GUIDE_TOPIC_MAP.build_studio.stepsVi.length >= 4);

  const buildFiles = [
    'src/components/OfficeBuildToolbar.tsx',
    'src/components/OfficeRoomInspector.tsx',
    'src/components/build/BuildStudioInspector.tsx',
    'src/components/build/BuildItemThumbnail.tsx',
    'src/components/build/buildStudioConfig.ts',
  ];

  for (const rel of buildFiles) {
    const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.ok(!src.includes('#fcfaf5'), `Legacy cream #fcfaf5 found in ${rel}`);
    assert.ok(!src.includes('252, 250, 245'), `Legacy cream rgba found in ${rel}`);
    assert.ok(!src.includes('--cta-coral'), `Legacy orange --cta-coral found in ${rel}`);
  }

  const toolbarSrc = fs.readFileSync(path.join(ROOT, 'src/components/OfficeBuildToolbar.tsx'), 'utf8');
  assert.ok(toolbarSrc.includes('build-studio-toolstrip'), 'Missing Top Toolstrip data-testid');
  assert.ok(toolbarSrc.includes('build-category-rail'), 'Missing Left Category Rail data-testid');
  assert.ok(toolbarSrc.includes('build-catalog-drawer'), 'Missing Left Catalog Drawer data-testid');
  assert.ok(toolbarSrc.includes('build-studio-guide-btn'), 'Missing Build Guide button data-testid');

  const cssSrc = fs.readFileSync(path.join(ROOT, 'src/index.css'), 'utf8');
  assert.ok(!cssSrc.includes('rgba(252, 250, 245, 0.97)'), 'Legacy cream .office-room-inspector still in src/index.css');
  assert.ok(!cssSrc.includes('.left-build-cat-btn.active'), 'Legacy coral .left-build-cat-btn still in src/index.css');
  assert.ok(cssSrc.includes('.build-top-toolstrip'), 'Missing .build-top-toolstrip CSS');
  assert.ok(cssSrc.includes('.build-right-inspector'), 'Missing .build-right-inspector CSS');
});

console.log(`\nALL ${passed} BUILD STUDIO REDESIGN TESTS PASSED.`);
