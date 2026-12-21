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
test('excludes optional qubit and double-slit experiment from migrated sharing tools',async()=>{
 const sharing=await read('public/legacy/share-module.js');
 assert.doesNotMatch(sharing,/qubit|double.?slit|two.?slits|quantum moon/i);
 assert.match(sharing,/CREATE MOON CARD/);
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
