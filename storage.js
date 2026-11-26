import {initial,validate} from './core.js';
const KEY='little-english-v1';let db=null,mode='IndexedDB',queue=Promise.resolve();
function open(){return new Promise((resolve,reject)=>{const r=indexedDB.open(KEY,1);r.onupgradeneeded=()=>r.result.createObjectStore('state');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('قاعدة البيانات مشغولة'));});}
function read(){return new Promise((resolve,reject)=>{const t=db.transaction('state');const r=t.objectStore('state').get('main');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
function write(data){return new Promise((resolve,reject)=>{const t=db.transaction('state','readwrite');t.objectStore('state').put(data,'main');t.oncomplete=()=>resolve();t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error);});}
export async function load(){try{db=await open();}catch(e){mode='localStorage';db=null;}let raw;if(db){raw=await read();if(raw===undefined){const old=localStorageSafe();if(old!==null)raw=old;}}else{const value=localStorage.getItem(KEY);raw=value===null?undefined:JSON.parse(value);}if(raw!==undefined){const data=validate(raw);if(db)await write(data);return data;}const data=initial();await save(data);return data;}
function localStorageSafe(){try{const x=localStorage.getItem(KEY);return x===null?null:JSON.parse(x);}catch{return null;}}
export function save(data){const snapshot=JSON.parse(JSON.stringify(data));const task=queue.catch(()=>{}).then(()=>db?write(snapshot):localStorage.setItem(KEY,JSON.stringify(snapshot)));queue=task;return task;}
export const storageMode=()=>mode;
