import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';

const root=new URL('../',import.meta.url);
const read=path=>readFile(new URL(path,root),'utf8');
test('preserves original Ancient Rhythm entry and ordered scripts',async()=>{
 const html=await read('public/legacy/index.html');
 const scripts=[...html.matchAll(/<script src="([^"]+)"/g)].map(m=>m[1]);
 assert.deepEqual(scripts,['moon-engine.js','cycle-module.js','awaken-module.js','share-module.js']);
 for(const path of ['index.html','moon-engine.js','cycle-module.js','awaken-module.js','share-module.js']) {
  await access(new URL('public/legacy/'+path,root));
 }
});
test('keeps the return path to the sanctuary',async()=>{
 const html=await read('public/legacy/index.html');
 assert.match(html,/href="\.\.\/sanctuary\.html"/);
});
test('removes the optional quantum and double-slit panel from all legacy tools',async()=>{
 const sharing=await read('public/legacy/share-module.js');
 const moonEngine=await read('public/legacy/moon-engine.js');
 const cycle=await read('public/legacy/cycle-module.js');
 const awaken=await read('public/legacy/awaken-module.js');
 for(const source of [sharing,moonEngine,cycle,awaken]) {
  assert.doesNotMatch(source,/qubit|double.?slit|two.?slits|quantum moon|observe which slit/i);
 }
 assert.match(sharing,/CREATE MOON CARD/);
 assert.doesNotMatch(awaken,/class="q"/);
 assert.ok(moonEngine.includes('api/dialamoon'));
 assert.ok(moonEngine.includes('data.image.url'));
 assert.match(cycle,/cycle-wheel/);
});
test('legacy storage keys match the migration helper',async()=>{
 const html=await read('public/legacy/index.html');
 const awaken=await read('public/legacy/awaken-module.js');
 const helper=await read('src/data/legacy-storage.js');
 assert.match(html,/ancestral_moon_v89/);
 for(const key of ['ar_compass','ar_loc','ar_quest']) assert.ok(awaken.includes("'"+key+"'"),'missing '+key);
 for(const key of ['ancestral_moon_v89','ar_compass','ar_loc','ar_quest']) assert.ok(helper.includes("'"+key+"'"),'backup helper missing '+key);
});

test('keeps legacy storage controls disabled on third-party previews',async()=>{
 const html=await read('sanctuary.html');
 assert.match(html,/const isGitHubPagesOrigin=location\.hostname==='shanaesepulveda-ctrl\.github\.io'/);
 assert.match(html,/legacy-export'\)\.disabled=true/);
 assert.match(html,/legacy-import'\)\.disabled=true/);
 assert.match(html,/cannot see or change entries saved by your live Ancient Rhythm site/);
});

test('sanctuary front page displays only NASA Dial-A-Moon imagery',async()=>{
 const html=await read('sanctuary.html');
 assert.ok(html.includes("import { fetchNasaMoon, nasaAnnualMoonFrame } from './src/data/nasa-moon.js'"));
 assert.ok(html.includes('const moon=await fetchNasaMoon()'));
 assert.match(html,/No illustration has been substituted/);
 assert.doesNotMatch(html,/moon-fallback/);
 assert.ok(!html.includes('const ids={2026:5587}'));
 const moonStart=html.indexOf('<div class="moon-sphere">');
 const moonEnd=html.indexOf('</div>',moonStart);
 const moonSlot=html.slice(moonStart,moonEnd);
 assert.doesNotMatch(moonSlot,/☾|🌑|🌒|🌓|🌔|🌕|🌖|🌗|🌘/);
});
