// Bundles assets/quant_core.wasm into assets/quant-wasm-bin.js (zero-fetch offline WASM loader)
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const wasmPath = resolve(root, 'assets/quant_core.wasm');
const outPath = resolve(root, 'assets/quant-wasm-bin.js');

const b64 = readFileSync(wasmPath).toString('base64');
const code = `// Auto-generated from crates/quant-wasm (Rust -> wasm32-unknown-unknown)\n// Offline zero-fetch WASM payload for strict connect-src 'none' apps\nglobalThis.__QUANT_WASM_B64__ = "${b64}";\n`;
writeFileSync(outPath, code, 'utf8');
console.log(`Bundled ${wasmPath} (${b64.length} base64 chars) -> ${outPath}`);
