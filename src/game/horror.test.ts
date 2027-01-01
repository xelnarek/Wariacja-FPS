import { test } from 'vitest';
import assert from 'node:assert/strict';
import {
  groundHeightAt,
  rollWeaponDrop,
  ALL_WEAPON_MODES,
  ALL_WEAPON_AFFIXES,
  RARITY_HEX,
} from './worldRules';
import {
  FOCUS_ORDER,
  FOCUS_META,
  BESTIARY_ORDER,
  ENEMY_INFO,
} from './types';
import { COPY } from './i18n';

test('groundHeightAt stays flat at spawn center and arena rim', () => {
  const radius = 46;
  // Center (r < 1.8) must be exactly 0
  assert.equal(groundHeightAt(0, 0, radius), 0);
  assert.equal(groundHeightAt(0.5, 0.5, radius), 0);
  assert.equal(groundHeightAt(1.2, 0, radius), 0);

  // Rim (r >= radius - 0.65) must be exactly 0
  assert.equal(groundHeightAt(radius, 0, radius), 0);
  assert.equal(groundHeightAt(0, radius - 0.3, radius), 0);

  // In-between points produce smooth bounded relief
  for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 4) {
    const x = Math.cos(angle) * 10;
    const z = Math.sin(angle) * 10;
    const h = groundHeightAt(x, z, radius);
    assert.ok(Number.isFinite(h));
    assert.ok(Math.abs(h) <= 0.4, `Height ${h} exceeds maximum relief bounds`);
  }
});

test('rollWeaponDrop generates valid weapons, rarities, and affixes', () => {
  for (let i = 0; i < 30; i++) {
    const drop = rollWeaponDrop(i % 10 + 1, i % 3 === 0, Math.random(), Math.random(), Math.random());
    assert.ok(ALL_WEAPON_MODES.includes(drop.weapon));
    assert.ok(['common', 'cursed', 'ancient'].includes(drop.rarity));
    assert.ok(ALL_WEAPON_AFFIXES.includes(drop.affix));
    assert.ok(drop.dmgMult >= 1.0);
    assert.ok(drop.rateMult > 0 && drop.rateMult <= 1.0);
    assert.ok(drop.critAdd >= 0);
  }

  // Exclusion check
  const exclude = 'halberd';
  for (let i = 0; i < 20; i++) {
    const drop = rollWeaponDrop(5, false, Math.random(), Math.random(), Math.random(), exclude);
    assert.notEqual(drop.weapon, exclude);
  }
});

test('parity: all 8 weapons exist across types, metadata, and i18n dictionaries', () => {
  assert.equal(ALL_WEAPON_MODES.length, 8);
  assert.equal(FOCUS_ORDER.length, 8);

  for (const mode of ALL_WEAPON_MODES) {
    assert.ok(FOCUS_ORDER.includes(mode), `Missing ${mode} in FOCUS_ORDER`);
    assert.ok(FOCUS_META[mode], `Missing ${mode} in FOCUS_META`);
    assert.ok(COPY.pl.focusNames[mode], `Missing ${mode} in COPY.pl.focusNames`);
    assert.ok(COPY.en.focusNames[mode], `Missing ${mode} in COPY.en.focusNames`);
    assert.ok(COPY.pl.weaponModes[mode]?.mode1, `Missing ${mode} mode1 in COPY.pl`);
    assert.ok(COPY.pl.weaponModes[mode]?.mode2, `Missing ${mode} mode2 in COPY.pl`);
    assert.ok(COPY.en.weaponModes[mode]?.mode1, `Missing ${mode} mode1 in COPY.en`);
    assert.ok(COPY.en.weaponModes[mode]?.mode2, `Missing ${mode} mode2 in COPY.en`);
  }
});

test('parity: all 15 enemies exist across types, metadata, and i18n dictionaries', () => {
  assert.equal(BESTIARY_ORDER.length, 15);

  for (const kind of BESTIARY_ORDER) {
    assert.ok(ENEMY_INFO[kind], `Missing ${kind} in ENEMY_INFO`);
    assert.ok(COPY.pl.enemies[kind]?.name, `Missing ${kind} name in COPY.pl.enemies`);
    assert.ok(COPY.en.enemies[kind]?.name, `Missing ${kind} name in COPY.en.enemies`);
  }
});

test('parity: rarities and affixes exist with hex codes and localized strings', () => {
  const rarities = ['common', 'cursed', 'ancient'] as const;
  for (const r of rarities) {
    assert.ok(RARITY_HEX[r]);
    assert.ok(COPY.pl.rarities[r]);
    assert.ok(COPY.en.rarities[r]);
  }

  for (const a of ALL_WEAPON_AFFIXES) {
    assert.ok(COPY.pl.affixes[a]?.name);
    assert.ok(COPY.en.affixes[a]?.name);
  }
});
