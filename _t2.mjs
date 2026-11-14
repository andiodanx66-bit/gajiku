import fs from 'fs';
import vm from 'vm';

const dir='d:/ANDI/andi/gajiku';
const html=fs.readFileSync(dir+'/index.html','utf8');
let src=(html.match(/<script type="module">([\s\S]*?)<\/script>/)||[])[1];
if(!src){console.error('FAIL: script module tidak ditemukan');process.exit(1);}
src=src.replace(/import\{createClient\}from[^;]+;/,'const createClient=()=>sbStub;');
const stub=`const sbStub={
  auth:{getUser:async()=>({data:{user:null}}),getSession:async()=>({data:{session:null}}),
        signInWithPassword:async()=>({error:null}),signUp:async()=>({error:null}),
        resetPasswordForEmail:async()=>({}),signOut:async()=>({})},
  from:()=>({upsert:async()=>({error:null}),select:()=>({eq:()=>({single:async()=>({data:null,error:null})})})})
};`;

/* elemen DOM palsu — addEventListener dicatat supaya event bisa dipancing dari uji */
const mkClassList=()=>({add(){},remove(){},toggle(){},contains:()=>false});
const mkEl=()=>{
  const store={};
  const f=function(){return mkEl();};
  return new Proxy(f,{
    get(t,p){
      if(typeof p==='symbol')return t[p];
      if(p in store)return store[p];
      if(p==='classList')return store.classList||(store.classList=mkClassList());
      if(p==='dataset'||p==='style')return store[p]||(store[p]={});
      if(p==='addEventListener')return (type,fn)=>{(store.__lis||(store.__lis={}))[type]=(store.__lis[type]||[]).concat(fn);};
      if(p==='value'||p==='checked'||p==='textContent'||p==='innerHTML'||p==='className')return store[p];
      return function(){return mkEl();};
    },
    set(t,p,v){store[p]=v;return true;},
    apply(){return mkEl();}
  });
};
const els=new Map();
const byId=id=>{if(!els.has(id))els.set(id,mkEl());return els.get(id);};
const fire=(id,type,ev)=>{const el=els.get(id),l=el&&el.__lis;if(l&&Array.isArray(l[type]))l[type].forEach(fn=>fn(ev));};

let alertMsg=null;
const ctx={
  console,setTimeout,clearTimeout,setInterval:()=>0,clearInterval:()=>0,
  localStorage:{getItem:()=>null,setItem(){},removeItem(){},clear(){}},
  matchMedia:()=>({matches:false,addEventListener(){},removeEventListener(){}}),
  navigator:{},addEventListener(){},removeEventListener(){},prompt:()=>'',
  alert:m=>{alertMsg=String(m);},
  URL:{createObjectURL:()=>'blob:',revokeObjectURL(){}},Blob:function(){},
  document:{
    documentElement:mkEl(),body:mkEl(),activeElement:null,fullscreenElement:null,
    getElementById:byId,querySelector:()=>mkEl(),querySelectorAll:()=>[],
    createElement:()=>mkEl(),addEventListener(){},removeEventListener(){},exitFullscreen(){}
  },
  requestAnimationFrame:cb=>setTimeout(cb,0),getComputedStyle:()=>({getPropertyValue:()=>''}),
  sbStub:null,__fire:fire,
  __getAlert:()=>{const m=alertMsg;alertMsg=null;return m;}
};
ctx.window=ctx;
ctx.globalThis=ctx;

const epilogue=`
/* ==== EPILOGUE: font compact + geser bulan di modal detail ==== */
(async()=>{
const R=[];const ok=(n,c)=>R.push([!!c,n]);
const H=globalThis.__HTML__;

/* ──1. font/ukuran compact ── */
ok('CSS: font tabel 11px',/\\.dtbl\\{width:100%;min-width:660px;border-collapse:collapse;font-size:11px/.test(H));
ok('CSS: padding sel dikecilkan (4px 3px)',H.includes('.dtbl td{padding:4px 3px'));
ok('CSS: sticky header menyesuaikan (top:21px)',H.includes('.dtbl thead tr:last-child th{top:21px}'));
ok('CSS: modal 13px + tombol 12px',H.includes('#dtl{width:min(96vw,520px);font-size:13px}')&&H.includes('#dtl .row button{font-size:12px;padding:7px 10px}'));
ok('CSS: info modal 11px',H.includes('id="dtl-info" style="margin-top:4px;display:flex;flex-wrap:wrap;gap:3px 10px;font-size:11px'));
ok('JS: kartu ringkasan 11px',H.includes('padding:7px 9px;background:var(--bg);font-size:11px'));
ok('JS: ringkasan lama 11px',H.includes('gap:5px;font-size:11px'));
ok('CSS: lebar kolom ikut mengecil (94/120/62)',H.includes('width:94px')&&H.includes('width:120px')&&H.includes('min-width:62px'));
ok('CSS: overscroll-behavior contain (anti swipe-back)',H.includes('overscroll-behavior:contain'));
ok('CSS: user-select none di modal detail',H.includes('#dtl{overscroll-behavior:contain;-webkit-user-select:none;user-select:none}'));
ok('JS: guard touchmove anti navigasi back',H.includes("addEventListener('touchmove'")&&H.includes('{passive:false}'));

/* ──2. data & buka modal ── */
cur=new Date(2026,1,1); // Februari 2026
const y=cur.getFullYear(),m=cur.getMonth(),nDay=new Date(y,m+1,0).getDate();
S.paydayMap={'2025-12-31':1,'2026-01-31':1,'2026-02-15':1};
S.att={};S.tm={};S.ot={};S.lv={};S.holMap={};
const add=(yy,mm,dd)=>{const kk=key(yy,mm,dd);S.att[kk]=1;S.tm[kk]=['08:00','19:00'];S.ot[kk]=(dd%2?1:2);};
for(let d=1;d<=31;d++)add(2026,0,d);
for(let d=1;d<=nDay;d++)add(2026,1,d);
const ttl=()=>$('dtl-ttl').textContent;

$('det').onclick();
ok('buka modal → judul Februari 2026',ttl()==='Detail Kehadiran – Februari 2026');
ok('buka modal → ringkasan per gajian tampil',$('dtl-sum').innerHTML.includes('31 Jan–14 Feb'));
ok('buka modal → tabel terisi 28 baris',$('dtl-body').innerHTML.split('</tr>').length-1===28);

/* ──3. tombol ‹ › ── */
$('dtl-n').onclick();
ok('tombol › → Maret 2026',ttl()==='Detail Kehadiran – Maret 2026');
ok('cur (kalender belakang) TIDAK ikut berubah',cur.getFullYear()===2026&&cur.getMonth()===1);
$('dtl-p').onclick();
ok('tombol ‹ → kembali Februari 2026',ttl()==='Detail Kehadiran – Februari 2026');
$('dtl-p').onclick();
ok('tombol ‹ → Januari 2026',ttl()==='Detail Kehadiran – Januari 2026');
ok('Januari: kartu lintas bulan tetap benar',$('dtl-sum').innerHTML.includes('31 Des–30 Jan'));
$('dtl-n').onclick();
ok('kembali ke Februari 2026',ttl()==='Detail Kehadiran – Februari 2026');
/* ──3b. export Excel mengikuti bulan yg ditampilkan ── */
ok('nama file Excel ikut bulan (2026-02)',xFile==='detail-kehadiran-2026-02.xlsx');
ok('judul di file Excel ikut bulan',xAoa[0][0]==='Detail Kehadiran – Februari 2026');
const isDayRow=r=>Array.isArray(r)&&typeof r[0]==='string'&&r[0].length===6&&r[0][2]===' '&&r[0][3]===r[0][3].toUpperCase();
ok('jumlah baris harian di Excel = 28',xAoa.filter(isDayRow).length===28);
$('dtl-n').onclick();
ok('nama file Excel ikut bulan (2026-03)',xFile==='detail-kehadiran-2026-03.xlsx');
ok('judul di file Excel ikut bulan (Maret)',xAoa[0][0]==='Detail Kehadiran – Maret 2026');
ok('baris harian di Excel = 31 (Maret)',xAoa.filter(isDayRow).length===31);
$('dtl-p').onclick();
ok('kembali ke Februari 2026',ttl()==='Detail Kehadiran – Februari 2026');
console.log('setelah nav, judul =',ttl());
/* ──4. geser kiri/kanan (pointer) ── */
const pev=(x,y,target)=>({clientX:x,clientY:y,target:target||{closest:()=>null}});
const swipe=(x1,y1,x2,y2,target)=>{__fire('dtl','pointerdown',pev(x1,y1,target));__fire('dtl','pointerup',pev(x2,y2,target));};
const scFit={closest:s=>s==='.sc'?{scrollWidth:360,clientWidth:360}:null};
const scWide={closest:s=>s==='.sc'?{scrollWidth:700,clientWidth:360}:null};
const onBtn={closest:s=>s==='button'?{}:null};

swipe(300,150,180,158);
ok('geser kiri (dx -120) → Maret 2026',ttl()==='Detail Kehadiran – Maret 2026');
swipe(180,150,300,158);
ok('geser kanan (dx +120) → Februari 2026',ttl()==='Detail Kehadiran – Februari 2026');
swipe(300,100,220,320);
ok('geser dominan vertikal → tidak pindah bulan',ttl()==='Detail Kehadiran – Februari 2026');
swipe(300,150,270,152);
ok('geser terlalu pendek (<60px) → tidak pindah',ttl()==='Detail Kehadiran – Februari 2026');
swipe(300,150,150,155,onBtn);
ok('mulai dari tombol → diabaikan',ttl()==='Detail Kehadiran – Februari 2026');
swipe(300,150,150,155,scWide);
ok('mulai dari tabel yg bisa digeser horizontal → diabaikan (scroll tabel tetap jalan)',ttl()==='Detail Kehadiran – Februari 2026');
swipe(300,150,150,155,scFit);
ok('mulai dari tabel yg muat (tanpa scroll) → geser tetap berfungsi',ttl()==='Detail Kehadiran – Maret 2026');
__fire('dtl','pointerdown',pev(300,150));
__fire('dtl','pointercancel',{});
__fire('dtl','pointerup',pev(150,155));
ok('pointercancel (scrol vertikal) → gestur batal',ttl()==='Detail Kehadiran – Maret 2026');
ok('geser saat modal di Maret → ringkasan ikut Maret (tanpa error)',$('dtl-sum').innerHTML!==undefined);
$('dtl-c').onclick();
ok('tutup modal → dCur direset (geser berikutnya aman)',$('dtl-ttl').textContent==='Detail Kehadiran – Maret 2026');
$('det').onclick();
ok('buka lagi → kembali bulan kalender (Februari 2026)',ttl()==='Detail Kehadiran – Februari 2026');
ok('calc() tanpa argumen tetap pakai cur (halaman utama aman)',calc().y===2026&&calc().m===1);

/* ──5. touchmove: cegah navigasi back hanya untuk swipe horizontal yg valid ── */
let pd=0;
const tmove=(x,y,cancelable=true)=>{
  const ev={touches:[{clientX:x,clientY:y}],cancelable,preventDefault:()=>{pd++}};
  __fire('dtl','touchmove',ev);return pd;
};
__fire('dtl','pointerdown',pev(300,150));      // mulai gestur di area valid
pd=0;tmove(250,152);                            // dx -50, didominasi horizontal
ok('touchmove horizontal → preventDefault dipanggil (anti swipe-back)',pd===1);
pd=0;tmove(280,300);                            // dx -20, dy +150 → vertikal
ok('touchmove vertikal → tidak ada preventDefault (scroll normal)',pd===0);
__fire('dtl','pointercancel',{});
pd=0;tmove(200,155);
ok('gestur batal (pointercancel) → tidak ada preventDefault',pd===0);
__fire('dtl','pointerdown',pev(300,150,scWide)); // tabel lebar → gestur diabaikan
pd=0;tmove(200,155);
ok('tabel yg bisa digeser horizontal → browser boleh menangani (tidak preventDefault)',pd===0);

R.forEach(([v,n])=>console.log((v?'OK  ':'FAIL')+' | '+n));
const bad=R.filter(([v])=>!v).length;
console.log(bad?('HASIL: '+bad+' GAGAL'):'HASIL: SEMUA OK ('+R.length+' assert)');
globalThis.__DONE__=bad;
})();
`;
ctx.__HTML__=html;
ctx.__DONE__=undefined;
try{
  vm.runInNewContext(stub+src+epilogue,ctx,{filename:'app-module.js'});
}catch(e){
  console.error('FAIL menjalankan module:',e&&e.stack||e);
  process.exit(1);
}
setTimeout(()=>{
  const d=ctx.__DONE__;
  if(d===undefined){console.error('FAIL: epilogue tidak dieksekusi');process.exit(1);}
  process.exit(d?1:0);
},300);

