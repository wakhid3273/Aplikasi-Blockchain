/* BLOCKCHAIN.JS: inti blockchain. Struktur blok, mining (proof of work), tanda tangan digital, simulasi jaringan multi-node, konsensus mayoritas, penyimpanan, dan validasi rantai berantai. */
const NODE_NAMES=['Node A (Utama)','Node B (Kampus)','Node C (Auditor)'];
let nodes=NODE_NAMES.map((name,idx)=>({id:'NODE-'+(idx+1),name,chain:[]}));
let chain=nodes[0].chain,keys={},liveKeys={},bad=new Set(),dl=null;

const clone=o=>JSON.parse(JSON.stringify(o));
function syncNodeRef(){chain=nodes[0].chain}
function save(){
  try{localStorage.setItem('sertichain',JSON.stringify({nodes,keys}))}catch(e){}
}
function load(){
  try{
    const s=JSON.parse(localStorage.getItem('sertichain'));
    if(s&&Array.isArray(s.nodes)&&s.nodes.length===NODE_NAMES.length&&s.nodes[0].chain&&s.nodes[0].chain.length){
      nodes=s.nodes;keys=s.keys||{};syncNodeRef();return true;
    }
    if(s&&Array.isArray(s.chain)&&s.chain.length){
      nodes=NODE_NAMES.map((name,idx)=>({id:'NODE-'+(idx+1),name,chain:clone(s.chain)}));
      keys=s.keys||{};syncNodeRef();save();return true;
    }
  }catch(e){}
  return false;
}
function resetNodes(){
  nodes=NODE_NAMES.map((name,idx)=>({id:'NODE-'+(idx+1),name,chain:[]}));
  keys={};liveKeys={};bad=new Set();syncNodeRef();
}
const bh=b=>sha(b.index+'|'+b.time+'|'+JSON.stringify(b.data)+'|'+b.prev+'|'+b.nonce);
async function mine(data,tick){
  const p=chain[chain.length-1];
  const b={index:chain.length,time:new Date().toISOString(),data,prev:p?p.hash:'0'.repeat(64),nonce:0};
  for(;;){b.hash=await bh(b);if(b.hash.startsWith(D))break;b.nonce++;if(tick&&b.nonce%150===0){tick(b);await new Promise(r=>setTimeout(r,0))}}
  nodes.forEach(n=>n.chain.push(clone(b)));
  syncNodeRef();save();return b;
}
const msgOf=d=>[d.certId,d.issuerId,d.nama,d.kegiatan,d.peringkat,d.tanggal,d.fileHash].join('|');
async function sign(privJwk,msg,issuerId){
  let k=issuerId&&liveKeys[issuerId]?liveKeys[issuerId]:null;
  if(!k){
    const jwk={kty:privJwk.kty||'EC',crv:privJwk.crv||'P-256',x:privJwk.x,y:privJwk.y,d:privJwk.d};
    k=await crypto.subtle.importKey('jwk',jwk,EC,true,['sign']);
    if(issuerId)liveKeys[issuerId]=k;
  }
  return hex(await crypto.subtle.sign(SG,k,enc.encode(msg)));
}
async function ver(pubJwk,msg,sig){
  try{
    const jwk={kty:pubJwk.kty||'EC',crv:pubJwk.crv||'P-256',x:pubJwk.x,y:pubJwk.y};
    const k=await crypto.subtle.importKey('jwk',jwk,EC,true,['verify']);
    return await crypto.subtle.verify(SG,k,unhex(sig),enc.encode(msg));
  }catch(e){return false}
}

async function addIssuer(name){
  const kp=await crypto.subtle.generateKey(EC,true,['sign','verify']);
  const pub=await crypto.subtle.exportKey('jwk',kp.publicKey),priv=await crypto.subtle.exportKey('jwk',kp.privateKey);
  const id=name.replace(/[^A-Za-z]/g,'').slice(0,4).toUpperCase()+'-'+(chain.filter(b=>b.data.type==='ISSUER').length+1);
  keys[id]=priv;liveKeys[id]=kp.privateKey;
  await mine({type:'ISSUER',id,name,pub});
  return id;
}
async function validateChain(c){
  const err=[],iss={},badSet=new Set();
  let broken=false;
  for(let i=0;i<c.length;i++){
    const b=c[i],d=b.data;
    if(await bh(b)!==b.hash||!b.hash.startsWith(D)){
      err.push([i,'Isi blok diubah: hash tidak cocok dengan isinya atau gagal Proof of Work.']);
      badSet.add(i);
    }
    if(i>0&&b.prev!==c[i-1].hash){
      err.push([i,'Rantai putus: previous hash tidak cocok dengan hash blok sebelumnya.']);
      badSet.add(i);broken=true;
    }else if(broken){
      err.push([i,'Efek berantai (cascading): blok tidak valid karena rantai sebelumnya rusak.']);
      badSet.add(i);
    }
    if(d.type==='ISSUER')iss[d.id]=d.pub;
    if(d.type==='CERT'&&!(iss[d.issuerId]&&await ver(iss[d.issuerId],msgOf(d),d.sig))){
      err.push([i,'Tanda tangan digital ECDSA penerbit tidak sah.']);
      badSet.add(i);
    }
  }
  return {err,badSet};
}
async function validate(){
  const r=await validateChain(chain);
  bad=r.badSet;
  return r.err;
}
async function getNodesStatus(){
  const list=[];
  for(const n of nodes){
    const r=await validateChain(n.chain);
    const tip=n.chain[n.chain.length-1];
    list.push({id:n.id,name:n.name,len:n.chain.length,tip:tip?tip.hash:'',valid:r.err.length===0,errors:r.err.length});
  }
  return list;
}
async function syncConsensus(){
  const groups={};
  const status=await getNodesStatus();
  for(let idx=0;idx<nodes.length;idx++){
    const st=status[idx];
    if(!st.valid)continue;
    const key=st.len+'|'+st.tip;
    if(!groups[key])groups[key]={count:0,chain:nodes[idx].chain};
    groups[key].count++;
  }
  const best=Object.values(groups).sort((a,b)=>b.count-a.count)[0];
  const quorum=Math.ceil(nodes.length/2);
  if(!best||best.count<quorum){
    return {ok:false,message:'Konsensus gagal: tidak ada mayoritas node dengan rantai valid.'};
  }
  const repaired=[];
  for(let idx=0;idx<nodes.length;idx++){
    const st=status[idx];
    const bestTip=best.chain[best.chain.length-1]?.hash||'';
    if(!st.valid||st.len!==best.chain.length||st.tip!==bestTip){
      nodes[idx].chain=clone(best.chain);
      repaired.push(nodes[idx].name);
    }
  }
  syncNodeRef();bad=new Set();save();
  return {
    ok:true,
    agreed:best.count,
    total:nodes.length,
    repaired,
    message:repaired.length
      ?`Konsensus tercapai (${best.count}/${nodes.length} node sepakat). ${repaired.join(', ')} berhasil dipulihkan dari salinan sah jaringan.`
      :`Seluruh ${nodes.length} node sudah sinkron dan valid.`
  };
}
const issuers=()=>chain.filter(b=>b.data.type==='ISSUER').map(b=>b.data);
const certs=()=>chain.filter(b=>b.data.type==='CERT');
const sh=h=>h.slice(0,12)+'…'+h.slice(-6);

