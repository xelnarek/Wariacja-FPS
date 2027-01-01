import { readFile, readdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const partsDir = join(root, 'src/assets/models/hound_shadow_predator.glb.parts');
const output = join(root, 'src/assets/models/hound_shadow_predator.glb');
const files = (await readdir(partsDir))
  .filter((name) => /^part-\\d{2}\\.b64$/.test(name))
  .sort();

if (files.length !== 34) {
  throw new Error(`Expected 34 Hound GLB parts; found ${files.length}.`);
}
const encoded = (await Promise.all(files.map((name) => readFile(join(partsDir, name), 'utf8'))))
  .join('')
  .replace(/\\s/g, '');
const glb = Buffer.from(encoded, 'base64');
if (glb.subarray(0, 4).toString('ascii') !== 'glTF' || glb.readUInt32LE(8) !== glb.length) {
  throw new Error('Assembled Hound GLB failed its header/length check.');
}
await writeFile(output, glb);
console.log(`Assembled Shadow Hound GLB: ${glb.length.toLocaleString()} bytes.`);
