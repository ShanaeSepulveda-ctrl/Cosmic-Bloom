import test from 'node:test';
import assert from 'node:assert/strict';
import { createLegacyBackup, importLegacyBackup, validateLegacyBackup, BACKUP_FORMAT } from '../src/data/legacy-storage.js';
class MemoryStorage {
  constructor(seed={}) { this.data=new Map(Object.entries(seed)); }
  getItem(key) { return this.data.has(key)?this.data.get(key):null; }
  setItem(key,value) { this.data.set(key,String(value)); }
}
const json=value=>JSON.stringify(value);
test('backup captures all known keys and excludes unrelated keys',()=>{
 const source=new MemoryStorage({ancestral_moon_v89:json({journals:{d1:'hello'}}),ar_compass:json({d1:{e:3}}),other:'private'});
 const backup=createLegacyBackup(source,'2026-12-21T00:00:00.000Z');
 assert.equal(backup.format,BACKUP_FORMAT);
 assert.deepEqual(Object.keys(backup.keys).sort(),['ancestral_moon_v89','ar_compass']);
 assert.equal(validateLegacyBackup(backup),true);
});
test('imports into an empty browser storage',()=>{
 const source=new MemoryStorage({ancestral_moon_v89:json({logs:{d1:true},journals:{d1:'note'}}),ar_loc:json({la:40,lo:-104}),ar_quest:json({d1:true})});
 const destination=new MemoryStorage();
 const result=importLegacyBackup(createLegacyBackup(source),destination);
 assert.equal(result.imported.length,3);
 assert.equal(JSON.parse(destination.getItem('ancestral_moon_v89')).journals.d1,'note');
});
test('merges missing records without overwriting existing entries',()=>{
 const backup={format:BACKUP_FORMAT,version:1,exportedAt:'2026-12-21',keys:{ancestral_moon_v89:{raw:json({logs:{d1:true,d2:true},journals:{d1:'old',d2:'new'}})}}};
 const destination=new MemoryStorage({ancestral_moon_v89:json({logs:{d1:false},journals:{d1:'keep'}})});
 importLegacyBackup(backup,destination);
 const result=JSON.parse(destination.getItem('ancestral_moon_v89'));
 assert.equal(result.logs.d1,false); assert.equal(result.logs.d2,true);
 assert.equal(result.journals.d1,'keep'); assert.equal(result.journals.d2,'new');
});
test('does not replace an existing saved location',()=>{
 const backup={format:BACKUP_FORMAT,version:1,exportedAt:'2026-12-21',keys:{ar_loc:{raw:json({la:39,lo:-105})}}};
 const destination=new MemoryStorage({ar_loc:json({la:40,lo:-104})});
 importLegacyBackup(backup,destination);
 assert.deepEqual(JSON.parse(destination.getItem('ar_loc')),{la:40,lo:-104});
});
test('rejects malformed backups before writing',()=>{
 const destination=new MemoryStorage();
 const backup={format:BACKUP_FORMAT,version:1,exportedAt:'2026-12-21',keys:{ar_quest:{raw:'not json'}}};
 assert.throws(()=>importLegacyBackup(backup,destination),/Could not safely read/);
 assert.equal(destination.getItem('ar_quest'),null);
});
