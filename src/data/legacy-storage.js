/**
 * Conservative backup/import helpers for the current Ancient Rhythm browser data.
 * Pass a Storage-like object explicitly so personal data is accessed only on demand.
 */
export const LEGACY_STORAGE_KEYS = Object.freeze([
  'ancestral_moon_v89',
  'ar_compass',
  'ar_loc',
  'ar_quest',
]);
export const BACKUP_FORMAT = 'ancient-rhythm-local-backup';
export const BACKUP_VERSION = 1;
const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
function parseStoredJson(raw,key) {
  try { const value=JSON.parse(raw); if(!isRecord(value)) throw new TypeError('Stored value is not a JSON object.'); return value; }
  catch(error) { throw new Error('Could not safely read '+key+': '+error.message,{cause:error}); }
}
function mergeMap(current,incoming) {
  const result={...current};
  for(const [key,value] of Object.entries(incoming)) if(!Object.hasOwn(result,key)) result[key]=value;
  return result;
}
function mergeMain(current,incoming) {
  const result={...current},buckets=new Set(['logs','journals','zodCache','energy']);
  for(const [key,value] of Object.entries(incoming)) {
    if(!Object.hasOwn(result,key)) result[key]=value;
    else if(buckets.has(key)&&isRecord(result[key])&&isRecord(value)) result[key]=mergeMap(result[key],value);
  }
  return result;
}
export function createLegacyBackup(storage,exportedAt=new Date().toISOString()) {
  if(!storage||typeof storage.getItem!=='function') throw new TypeError('A Storage-like object with getItem() is required.');
  const keys={};
  for(const key of LEGACY_STORAGE_KEYS) { const raw=storage.getItem(key); if(raw!==null) keys[key]={raw}; }
  return {format:BACKUP_FORMAT,version:BACKUP_VERSION,exportedAt,keys};
}
export function stringifyLegacyBackup(backup) { validateLegacyBackup(backup); return JSON.stringify(backup,null,2); }
export function validateLegacyBackup(backup) {
  if(!isRecord(backup)||backup.format!==BACKUP_FORMAT||backup.version!==BACKUP_VERSION) throw new TypeError('This file is not a supported Ancient Rhythm local backup.');
  if(!isRecord(backup.keys)) throw new TypeError('Backup is missing its keys object.');
  for(const [key,entry] of Object.entries(backup.keys)) {
    if(!LEGACY_STORAGE_KEYS.includes(key)) throw new TypeError('Backup contains an unsupported storage key: '+key);
    if(!isRecord(entry)||typeof entry.raw!=='string') throw new TypeError('Backup entry '+key+' must contain its original raw string.');
    parseStoredJson(entry.raw,key);
  }
  return true;
}
export function importLegacyBackup(backup,storage) {
  validateLegacyBackup(backup);
  if(!storage||typeof storage.getItem!=='function'||typeof storage.setItem!=='function') throw new TypeError('A Storage-like object with getItem() and setItem() is required.');
  const result={imported:[],merged:[],unchanged:[],conflicts:[]},currentValues=new Map();
  for(const key of Object.keys(backup.keys)) {
    const raw=storage.getItem(key);
    if(raw===null) currentValues.set(key,{raw:null,value:null});
    else try { currentValues.set(key,{raw,value:parseStoredJson(raw,key)}); }
    catch { currentValues.set(key,{raw,value:null,error:true}); result.conflicts.push({key,reason:'destination value is not valid JSON; left unchanged'}); }
  }
  for(const [key,entry] of Object.entries(backup.keys)) {
    const current=currentValues.get(key);
    if(current?.error) continue;
    if(current?.raw===null) { storage.setItem(key,entry.raw); result.imported.push(key); continue; }
    if(key==='ar_loc') { result.unchanged.push(key); continue; }
    const incoming=parseStoredJson(entry.raw,key);
    const merged=key==='ancestral_moon_v89'?mergeMain(current.value,incoming):mergeMap(current.value,incoming);
    const serialized=JSON.stringify(merged);
    if(serialized!==current.raw) { storage.setItem(key,serialized); result.merged.push(key); }
    else result.unchanged.push(key);
  }
  return result;
}
export function downloadLegacyBackup(storage,filename='ancient-rhythm-local-backup.json') {
  if(typeof document==='undefined'||typeof URL==='undefined'||typeof Blob==='undefined') throw new Error('Downloading a backup requires a browser environment.');
  const backup=createLegacyBackup(storage),blob=new Blob([stringifyLegacyBackup(backup)],{type:'application/json'}),url=URL.createObjectURL(blob),link=document.createElement('a');
  try { link.href=url; link.download=filename; link.hidden=true; document.body.appendChild(link); link.click(); }
  finally { link.remove(); URL.revokeObjectURL(url); }
  return backup;
}