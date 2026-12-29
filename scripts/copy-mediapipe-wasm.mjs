import fs from 'node:fs';
import path from 'node:path';

const srcDir = path.resolve('node_modules/@mediapipe/tasks-vision/wasm');
const dstDir = path.resolve('public/mediapipe/wasm');

if (fs.existsSync(srcDir)) {
  fs.mkdirSync(dstDir, { recursive: true });
  for (const file of fs.readdirSync(srcDir)) {
    fs.copyFileSync(path.join(srcDir, file), path.join(dstDir, file));
  }
  console.log('Copied MediaPipe WASM runtime files to public/mediapipe/wasm');
}
