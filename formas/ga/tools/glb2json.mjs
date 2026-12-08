// Convierte un .glb de Sculta en glTF JSON con el binario dentro (data URI), para servidores que no sirven .glb.
import { readFileSync, writeFileSync } from 'node:fs';
const [src, dst] = process.argv.slice(2);
const b = readFileSync(src);
if (b.readUInt32LE(0) !== 0x46546c67) throw new Error('no es un GLB');
let off = 12, json, bin;
while (off < b.length) {
  const len = b.readUInt32LE(off), type = b.readUInt32LE(off + 4), data = b.subarray(off + 8, off + 8 + len);
  if (type === 0x4e4f534a) json = JSON.parse(data.toString('utf8')); else if (type === 0x004e4942) bin = data;
  off += 8 + len;
}
if (bin) json.buffers[0].uri = 'data:application/octet-stream;base64,' + Buffer.from(bin).toString('base64');
writeFileSync(dst, JSON.stringify(json));
console.log(dst, (JSON.stringify(json).length / 1024).toFixed(1) + ' KB');
