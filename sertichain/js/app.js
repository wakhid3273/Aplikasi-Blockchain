/* APP.JS: antarmuka. Membuat sertifikat, QR, statistik, tab, event tombol, dan inisialisasi. */
function certSvg(c){
  const t=(y,s,x,col='#d8ffe8')=>`<text x="400" y="${y}" text-anchor="middle" font-family="monospace" font-size="${s}" fill="${col}">${esc(x)}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="560" viewBox="0 0 800 560"><rect width="800" height="560" fill="#050908"/><rect x="16" y="16" width="768" height="528" fill="none" stroke="#00ff66" stroke-width="4"/><rect x="26" y="26" width="748" height="508" fill="none" stroke="#00e5ff" stroke-width="1" stroke-dasharray="6 4"/>${t(115,40,'[ SERTIFIKAT DIGITAL ]','#ffb300')}${t(175,18,'DIBERIKAN KEPADA','#6ba686')}${t(245,36,c.nama,'#00ff66')}${t(305,18,'ATAS PENCAPAIAN','#6ba686')}${t(355,25,c.peringkat+' // '+c.kegiatan,'#d8ffe8')}${t(425,18,c.tanggal,'#00e5ff')}${t(495,15,'ISSUER: '+c.issuerName+' | CERT_ID: '+c.certId,'#6ba686')}</svg>`;
}
function qr(t){try{const q=qrcode(0,'M');q.addData(t);q.make();return q.createSvgTag(3,2)}catch(e){return ''}}
function certHtml(d,b){return `<div class="cert"><div class="seal">&#10003;</div><p class="ct">SERTIFIKAT</p><p>diberikan kepada</p><h3>${esc(d.nama)}</h3><p>${esc(d.peringkat)} &ndash; ${esc(d.kegiatan)}</p><p class="cm">${esc(d.tanggal)} &middot; ${esc(d.issuerName)} &middot; No. ${esc(d.certId)}</p><div class="qr">${qr('SERTICHAIN:'+d.certId+':'+d.fileHash.slice(0,16))}</div><p class="mono">Blok ${b.index} &middot; ${esc(sh(d.fileHash))}</p></div>`}
function stats(){$('#sBlk').textContent=chain.length;$('#sIss').textContent=issuers().length;$('#sCert').textContent=certs().length;const x=bad.size>0;$('#sSt').textContent=x?'Rusak':'Utuh';$('#sStBox').className='st '+(x?'no':'ok');
$('#strip').innerHTML=chain.map((b,i)=>(i?'<span class="lk"></span>':'')+`<div class="mb${bad.has(i)?' bad':''}"><b>#${i}</b>${b.data.type==='CERT'?'Sertifikat':b.data.type==='ISSUER'?'Penerbit':'Genesis'}<br><span class="mono">${esc(b.hash.slice(0,8))}</span></div>`).join('')}
function refreshIssuers(){
  const cur=$('#iss').value,l=issuers();
  $('#iss').innerHTML=l.map(i=>`<option value="${esc(i.id)}">${esc(i.name)} (${esc(i.id)})</option>`).join('');
  if(cur&&l.some(i=>i.id===cur))$('#iss').value=cur;
  const i=l.find(x=>x.id===$('#iss').value);
  $('#pubInfo').textContent=i?'Kunci publik tercatat di blockchain. x = '+i.pub.x.slice(0,24)+'…':'';
  suggestId();
}
function suggestId(){const id=$('#iss').value;if(!id)return;const n=certs().filter(b=>b.data.issuerId===id).length+1;$('#cid').value=id+'-'+String(n).padStart(3,'0')}
function refreshAtk(){$('#atk').innerHTML=certs().map(b=>`<option value="${b.index}">Blok ${b.index}: ${esc(b.data.certId)} – ${esc(b.data.nama)}</option>`).join('')||'<option value="">(belum ada sertifikat)</option>'}
function renderChain(){stats();
  $('#blocks').innerHTML=chain.map(b=>{
    const d=b.data,t=d.type==='ISSUER'?`Penerbit terdaftar: ${esc(d.name)}`:`${esc(d.certId)} · ${esc(d.nama)}`;
    const rows=d.type==='CERT'?`<span>Kegiatan</span><span>${esc(d.kegiatan)}, ${esc(d.peringkat)}, ${esc(d.tanggal)}</span><span>Penerbit</span><span>${esc(d.issuerName)}</span><span>Hash file</span><span class="mono">${esc(d.fileHash)}</span><span>Tanda tangan</span><span class="mono">${esc(d.sig.slice(0,40))}…</span>`:`<span>ID</span><span>${esc(d.id)}</span>`;
    return `<div class="blk${bad.has(b.index)?' bad':''}"><h3>Blok ${b.index}${b.index===0?' (genesis)':''}: ${b.index===0?'Awal rantai':t} ${bad.has(b.index)?'<span class="tag">RUSAK</span>':''}</h3><div class="kv">${rows}<span>Hash sebelumnya</span><span class="mono">${esc(b.prev)}</span><span>Hash blok</span><span class="mono">${esc(b.hash)}</span><span>Nonce</span><span>${b.nonce}</span></div></div>`}).join('');
  refreshAtk();
}
const res=(c,t,h)=>`<div class="res ${c}"><b>${t}</b><div>${h}</div></div>`;
function certInfo(b){const d=b.data;return `Penerima: ${esc(d.nama)}<br>Kegiatan: ${esc(d.kegiatan)}, ${esc(d.peringkat)}<br>Tanggal: ${esc(d.tanggal)}<br>Penerbit: ${esc(d.issuerName)}<br>Blok: ${b.index} · No. ${esc(d.certId)}`}

async function verdict(b,extra){
  const errs=await validate();
  if(!b)return res('no','Tidak valid',`Hash file tidak ditemukan di blockchain. File ini bukan sertifikat yang pernah diterbitkan, atau sudah diedit.${extra||''}`);
  if(bad.has(b.index))return res('no','Tidak dapat dipercaya',`Hash cocok, tetapi blok ${b.index} sudah dimanipulasi (hash atau tanda tangan tidak sah).<br>${certInfo(b)}`);
  if(errs.length)return res('wn','Asli, tetapi rantai bermasalah',`Sertifikat ini sah, namun ada blok lain yang rusak (blok ${[...bad].join(', ')}). Periksa tab Rantai blok.<br>${certInfo(b)}`);
  return res('ok','Valid dan asli',`Hash cocok, tanda tangan penerbit sah, rantai utuh.<br>${certInfo(b)}`);
}
async function runIssue(){
  const out=$('#issueOut'),btn=$('#issueBtn'),id=$('#iss').value;
  if(!id){out.innerHTML=res('no','Belum ada penerbit','Buat penerbit terlebih dahulu.');return}
  const cid=$('#cid').value.trim();
  if(!cid||!$('#nama').value.trim()){out.innerHTML=res('no','Data belum lengkap','Isi nama penerima dan nomor sertifikat.');return}
  if(certs().some(b=>b.data.certId===cid&&b.data.issuerId===id)){out.innerHTML=res('no','Nomor sudah dipakai','Penerbit ini sudah menerbitkan nomor tersebut. Gunakan nomor lain.');return}
  btn.disabled=true;
  try{
    out.innerHTML=res('wn','Menambang blok…','<span class="mono" id="tk"></span>');const tk=b=>{const e=$('#tk');if(e)e.textContent='nonce '+b.nonce+' | hash '+b.hash};
    const iss=issuers().find(i=>i.id===id);
    const d={type:'CERT',certId:cid,issuerId:id,issuerName:iss.name,nama:$('#nama').value.trim(),kegiatan:$('#kegiatan').value.trim(),peringkat:$('#rank').value.trim(),tanggal:$('#tgl').value};
    let link='';const f=$('#file').files[0];
    if(f){d.fileHash=await sha(await f.arrayBuffer())}
    else{const svg=certSvg(d);d.fileHash=await sha(enc.encode(svg));if(dl)URL.revokeObjectURL(dl);dl=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));link=`<br><a href="${dl}" download="${esc(cid)}.svg">Unduh sertifikat contoh (.svg)</a>`}
    d.sig=await sign(keys[id],msgOf(d));
    const b=await mine(d,tk);
    out.innerHTML=certHtml(d,b)+res('ok','Sertifikat tercatat di blok '+b.index,`Hash file: <span class="mono">${esc(d.fileHash)}</span><br>Nonce: ${b.nonce}${link}`);
    refreshAtk();renderChain();suggestId();
  }finally{btn.disabled=false}
}

$('#nav').onclick=e=>{const t=e.target.dataset.t;if(!t)return;document.querySelectorAll('nav button').forEach(x=>x.classList.toggle('on',x===e.target));document.querySelectorAll('.pane').forEach(p=>p.classList.toggle('on',p.id===t));if(t==='chain')renderChain()};
$('#iss').onchange=refreshIssuers;
$('#addIss').onclick=async()=>{const n=$('#newIss').value.trim();if(!n)return;$('#addIss').disabled=true;const id=await addIssuer(n);$('#newIss').value='';$('#addIss').disabled=false;refreshIssuers();$('#iss').value=id;refreshIssuers();renderChain()};
$('#issueBtn').onclick=runIssue;
$('#vf').onchange=async e=>{const f=e.target.files[0];if(!f)return;const h=await sha(await f.arrayBuffer());const b=certs().find(x=>x.data.fileHash===h);$('#vOut1').innerHTML=await verdict(b)+`<p class="mono" style="margin-top:8px">Hash file: ${h}</p>`;renderChain()};
$('#vidBtn').onclick=async()=>{const v=$('#vid').value.trim();const b=certs().find(x=>x.data.certId===v);$('#vOut2').innerHTML=b?await verdict(b):res('no','Tidak ditemukan','Nomor sertifikat ini tidak ada di blockchain.');renderChain()};
$('#valBtn').onclick=async()=>{const e=await validate();renderChain();$('#valOut').innerHTML=e.length?res('no','Rantai TIDAK valid',e.map(x=>`Blok ${x[0]}: ${x[1]}`).join('<br>')):res('ok','Rantai valid',`${chain.length} blok diperiksa: semua hash, sambungan, dan tanda tangan sah.`)};
$('#atkBtn').onclick=async()=>{const i=+$('#atk').value;if(isNaN(i)||!chain[i])return;chain[i].data.nama='PALSU (diubah penyerang)';const e=await validate();renderChain();$('#valOut').innerHTML=res('no','Serangan terdeteksi',`Data di blok ${i} diubah tanpa kunci penerbit.<br>`+e.map(x=>`Blok ${x[0]}: ${x[1]}`).join('<br>'))};
$('#fixBtn').onclick=()=>{chain=JSON.parse(JSON.stringify(good));bad=new Set();renderChain();$('#valOut').innerHTML=res('ok','Data dipulihkan','Rantai dikembalikan ke kondisi sah terakhir.')};
$('#rstBtn').onclick=async()=>{try{localStorage.removeItem('sertichain')}catch(e){}chain=[];keys={};bad=new Set();await function startMatrix(){
  const c=$('#mx');if(!c||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  const ctx=c.getContext('2d'),chars='0123456789ABCDEF#$%><*';let cols=0,drops=[];
  const fit=()=>{c.width=innerWidth;c.height=innerHeight;cols=Math.floor(c.width/18);drops=Array(cols).fill(1).map(()=>Math.random()*-40)};
  fit();addEventListener('resize',fit);
  setInterval(()=>{
    ctx.fillStyle='rgba(5,9,8,0.12)';ctx.fillRect(0,0,c.width,c.height);
    ctx.fillStyle='#00ff66';ctx.font='14px "IBM Plex Mono",monospace';
    for(let i=0;i<cols;i++){
      const ch=chars[Math.floor(Math.random()*chars.length)];
      ctx.fillText(ch,i*18,drops[i]*18);
      if(drops[i]*18>c.height&&Math.random()>.975)drops[i]=0;
      drops[i]++;
    }
  },65);
}
startMatrix();
init();$('#valOut').innerHTML='';$('#issueOut').innerHTML=''};

async function init(){
  $('#tgl').value=new Date().toISOString().slice(0,10);
  if(!chain.length&&!load()){
    await mine({type:'GENESIS',note:'Blok awal SertiChain'});
    await addIssuer('Panitia OSN Demo');
  }
  refreshIssuers();renderChain();
}
function startMatrix(){
  const c=$('#mx');if(!c||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  const ctx=c.getContext('2d'),chars='0123456789ABCDEF#$%><*';let cols=0,drops=[];
  const fit=()=>{c.width=innerWidth;c.height=innerHeight;cols=Math.floor(c.width/18);drops=Array(cols).fill(1).map(()=>Math.random()*-40)};
  fit();addEventListener('resize',fit);
  setInterval(()=>{
    ctx.fillStyle='rgba(5,9,8,0.12)';ctx.fillRect(0,0,c.width,c.height);
    ctx.fillStyle='#00ff66';ctx.font='14px "IBM Plex Mono",monospace';
    for(let i=0;i<cols;i++){
      const ch=chars[Math.floor(Math.random()*chars.length)];
      ctx.fillText(ch,i*18,drops[i]*18);
      if(drops[i]*18>c.height&&Math.random()>.975)drops[i]=0;
      drops[i]++;
    }
  },65);
}
startMatrix();
init();
