/* APP.JS: antarmuka. Membuat sertifikat, QR, statistik, tab, event tombol, dan inisialisasi. */
function certSvg(c){
  const t=(y,s,x,col='#0f2544',w='400',ff='Georgia, serif')=>`<text x="400" y="${y}" text-anchor="middle" font-family="${ff}" font-size="${s}" font-weight="${w}" fill="${col}">${esc(x)}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="560" viewBox="0 0 800 560"><rect width="800" height="560" fill="#fffdf9"/><rect x="18" y="18" width="764" height="524" fill="none" stroke="#0f2544" stroke-width="5"/><rect x="28" y="28" width="744" height="504" fill="none" stroke="#c59b27" stroke-width="1.8"/><line x1="250" y1="138" x2="550" y2="138" stroke="#c59b27" stroke-width="1.5"/>${t(118,36,'SERTIFIKAT PENGHARGAAN','#0f2544','700')}${t(182,16,'DIBERIKAN KEPADA','#64748b','600','sans-serif')}${t(248,38,c.nama,'#0f2544','700')}${t(302,16,'ATAS PENCAPAIAN','#64748b','600','sans-serif')}${t(352,24,c.peringkat+' — '+c.kegiatan,'#0d9488','700','sans-serif')}${t(418,16,'Tanggal Penerbitan: '+c.tanggal,'#334155','500','sans-serif')}${t(488,14,'Penerbit: '+c.issuerName+'  |  No. Sertifikat: '+c.certId,'#475569','600','sans-serif')}</svg>`;
}
function qr(t){try{const q=qrcode(0,'M');q.addData(t);q.make();return q.createSvgTag(3,2)}catch(e){return ''}}
function certHtml(d,b){return `<div class="cert"><div class="seal">&#10003;</div><p class="ct">SERTIFIKAT</p><p>diberikan kepada</p><h3>${esc(d.nama)}</h3><p>${esc(d.peringkat)} &ndash; ${esc(d.kegiatan)}</p><p class="cm">${esc(d.tanggal)} &middot; ${esc(d.issuerName)} &middot; No. ${esc(d.certId)}</p><div class="qr">${qr('SERTICHAIN:'+d.certId+':'+d.fileHash.slice(0,16))}</div><p class="mono">Blok ${b.index} &middot; ${esc(sh(d.fileHash))}</p></div>`}
function stats(){$('#sBlk').textContent=chain.length;$('#sIss').textContent=issuers().length;$('#sCert').textContent=certs().length;const x=bad.size>0;$('#sSt').textContent=x?'Rusak':'Utuh';$('#sStBox').className='st '+(x?'no':'ok');
$('#strip').innerHTML=chain.map((b,i)=>(i?`<span class="lk${bad.has(i)?' bad':''}"></span>`:'')+`<div class="mb${bad.has(i)?' bad':''}"><b>#${i}</b>${b.data.type==='CERT'?'Sertifikat':b.data.type==='ISSUER'?'Penerbit':'Genesis'}<br><span class="mono">${esc(b.hash.slice(0,8))}</span></div>`).join('')}
async function renderNodes(){
  const grid=$('#nodesGrid');if(!grid)return;
  const st=await getNodesStatus();
  grid.innerHTML=st.map(n=>`<div class="node-card${n.valid?'':' no'}"><div class="node-head"><b>${esc(n.name)}</b><span class="node-badge ${n.valid?'ok':'no'}">${n.valid?'UTUH':'RUSAK ('+n.errors+')'}</span></div><div>Blok: <b>${n.len}</b></div><div class="mono">Tip: ${n.tip?esc(sh(n.tip)):'-'}</div></div>`).join('');
}
function refreshIssuers(){
  const cur=$('#iss').value,l=issuers();
  $('#iss').innerHTML=l.map(i=>`<option value="${esc(i.id)}">${esc(i.name)} (${esc(i.id)})</option>`).join('');
  if(cur&&l.some(i=>i.id===cur))$('#iss').value=cur;
  const i=l.find(x=>x.id===$('#iss').value);
  $('#pubInfo').textContent=i?'Kunci publik tercatat di blockchain. x = '+i.pub.x.slice(0,24)+'…':'';
  suggestId();
}
function suggestId(){const id=$('#iss').value;if(!id)return;const n=certs().filter(b=>b.data.issuerId===id).length+1;$('#cid').value=id+'-'+String(n).padStart(3,'0')}
function renderChain(){stats();renderNodes();
  $('#blocks').innerHTML=chain.map(b=>{
    const d=b.data,t=d.type==='ISSUER'?`Penerbit terdaftar: ${esc(d.name)}`:`${esc(d.certId)} · ${esc(d.nama)}`;
    const rows=d.type==='CERT'?`<span>Kegiatan</span><span>${esc(d.kegiatan)}, ${esc(d.peringkat)}, ${esc(d.tanggal)}</span><span>Penerbit</span><span>${esc(d.issuerName)}</span><span>Hash file</span><span class="mono">${esc(d.fileHash)}</span><span>Tanda tangan</span><span class="mono">${esc(d.sig.slice(0,40))}…</span>`:d.type==='ISSUER'?`<span>ID</span><span>${esc(d.id)}</span>`:`<span>Catatan</span><span>${esc(d.note||'-')}</span>`;
    return `<div class="blk${bad.has(b.index)?' bad':''}"><h3>Blok ${b.index}${b.index===0?' (genesis)':''}: ${b.index===0?'Awal rantai':t} ${bad.has(b.index)?'<span class="tag">RUSAK</span>':''}</h3><div class="kv"><span>Timestamp</span><span class="mono">${esc(b.time)}</span>${rows}<span>Hash sebelumnya</span><span class="mono">${esc(b.prev)}</span><span>Hash blok</span><span class="mono">${esc(b.hash)}</span><span>Nonce</span><span>${b.nonce}</span></div></div>`}).join('');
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
    if(!iss||!keys[id])throw new Error('Data atau kunci privat penerbit tidak ditemukan. Coba klik "Reset data demo" di tab Rantai blok atau buat penerbit baru.');
    const d={type:'CERT',certId:cid,issuerId:id,issuerName:iss.name,nama:$('#nama').value.trim(),kegiatan:$('#kegiatan').value.trim(),peringkat:$('#rank').value.trim(),tanggal:$('#tgl').value};
    let link='';const f=$('#file').files[0];
    if(f){d.fileHash=await sha(await f.arrayBuffer())}
    else{const svg=certSvg(d);d.fileHash=await sha(enc.encode(svg));if(dl)URL.revokeObjectURL(dl);dl=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));link=`<br><a href="${dl}" download="${esc(cid)}.svg">Unduh sertifikat contoh (.svg)</a>`}
    d.sig=await sign(keys[id],msgOf(d),id);
    const b=await mine(d,tk);
    out.innerHTML=certHtml(d,b)+res('ok','Sertifikat tercatat di blok '+b.index,`Hash file: <span class="mono">${esc(d.fileHash)}</span><br>Nonce: ${b.nonce}${link}`);
    renderChain();suggestId();
  }catch(err){
    console.error('runIssue error:',err);
    const detail=esc(err&&err.message?err.message:String(err));
    const msg=err&&err.name==='DataError'
      ?`Kunci privat penerbit di penyimpanan browser (localStorage) tidak valid / rusak.<br><span class="mono">${detail}</span><br><button class="btn sec" id="quickFixKey" style="margin-top:10px">Perbaiki &amp; Reset Kunci Sekarang</button>`
      :detail;
    out.innerHTML=res('no','Gagal menerbitkan sertifikat',msg);
    const qf=$('#quickFixKey');
    if(qf)qf.onclick=async()=>{try{localStorage.removeItem('sertichain')}catch(e){}resetNodes();await init();$('#valOut').innerHTML='';out.innerHTML=res('ok','Kunci berhasil diperbaiki','Kunci ECDSA baru yang bersih telah dibuat. Sekarang klik <b>Terbitkan ke blockchain</b> lagi.')};
  }finally{btn.disabled=false}
}

async function runAudit(silentIfOk=false){
  load();
  const e=await validate();
  renderChain();
  if(e.length){
    $('#valOut').innerHTML=res('no','Perubahan data tidak sah terdeteksi',e.map(x=>`Blok ${x[0]}: ${x[1]}`).join('<br>'));
  }else if(!silentIfOk){
    $('#valOut').innerHTML=res('ok','Rantai valid',`${chain.length} blok diperiksa: semua hash, sambungan, dan tanda tangan ECDSA sah.`);
  }
  return e;
}

$('#nav').onclick=e=>{const t=e.target.dataset.t;if(!t)return;document.querySelectorAll('nav button').forEach(x=>x.classList.toggle('on',x===e.target));document.querySelectorAll('.pane').forEach(p=>p.classList.toggle('on',p.id===t));if(t==='chain')runAudit(true)};
$('#iss').onchange=refreshIssuers;
$('#addIss').onclick=async()=>{const n=$('#newIss').value.trim();if(!n)return;$('#addIss').disabled=true;const id=await addIssuer(n);$('#newIss').value='';$('#addIss').disabled=false;refreshIssuers();$('#iss').value=id;refreshIssuers();renderChain()};
$('#issueBtn').onclick=runIssue;
$('#vf').onchange=async e=>{const f=e.target.files[0];if(!f)return;load();const h=await sha(await f.arrayBuffer());const b=certs().find(x=>x.data.fileHash===h);$('#vOut1').innerHTML=await verdict(b)+`<p class="mono" style="margin-top:8px">Hash file: ${h}</p>`;renderChain()};
$('#vidBtn').onclick=async()=>{load();const v=$('#vid').value.trim();const b=certs().find(x=>x.data.certId===v);$('#vOut2').innerHTML=b?await verdict(b):res('no','Tidak ditemukan','Nomor sertifikat ini tidak ada di blockchain.');renderChain()};
$('#valBtn').onclick=()=>runAudit(false);
$('#expBtn').onclick=()=>{const payload={exportedAt:new Date().toISOString(),difficulty:D,totalBlocks:chain.length,nodes:nodes.map(n=>({id:n.id,name:n.name,blocks:n.chain.length})),chain};const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='sertichain-ledger.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
$('#fixBtn').onclick=async()=>{load();const r=await syncConsensus();renderChain();$('#valOut').innerHTML=res(r.ok?'ok':'no',r.ok?'Konsensus berhasil':'Konsensus gagal',r.message)};
$('#rstBtn').onclick=async()=>{try{localStorage.removeItem('sertichain')}catch(e){}resetNodes();await init();$('#valOut').innerHTML='';$('#issueOut').innerHTML=''};
addEventListener('storage',e=>{if(e.key==='sertichain')runAudit(true)});

async function init(){
  $('#tgl').value=new Date().toISOString().slice(0,10);
  if(!chain.length&&!load()){
    await mine({type:'GENESIS',note:'Blok awal SertiChain'});
    await addIssuer('Panitia OSN Demo');
  }
  refreshIssuers();
  await runAudit(true);
}
init();
