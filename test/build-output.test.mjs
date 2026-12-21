import test from 'node:test';
import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';

const root=new URL('../',import.meta.url);
test('Vite build emits sanctuary and preserved Ancient Rhythm pages',async()=>{
 for(const path of [
  'dist/index.html',
  'dist/sanctuary.html',
  'dist/legacy/index.html',
  'dist/legacy/moon-engine.js',
  'dist/legacy/cycle-module.js',
  'dist/legacy/awaken-module.js',
  'dist/legacy/share-module.js',
  'dist/manifest.webmanifest',
  'dist/sw.js',
  'dist/offline.html',
  'dist/icons/ancient-rhythm-192.png',
  'dist/icons/ancient-rhythm-512.png'
 ]) await access(new URL(path,root));
});
