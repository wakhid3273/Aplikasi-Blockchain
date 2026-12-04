/* BLOCKCHAIN.JS: inti blockchain. Struktur blok, mining (proof of work), tanda tangan digital, penyimpanan, dan validasi rantai. */
let chain=[],good=[],keys={},bad=new Set(),dl=null;

function save(){good=JSON.parse(JSON.stringify(chain));try{localStorage.setItem('sertichain',JSON.stringify({chain,keys}))}catch(e){}}
function load(){try{const s=JSON.parse(localStorage.getItem('sertichain'));if(s&&s.chain&&s.chain.length){chain=s.chain;keys=s.keys||{};good=JSON.parse(JSON.stringify(chain));return true}}catch(e){}return false}
const bh=b=>sha(b.index+'|'+b.time+'|'+JSON.stringify(b.data)+'|'+b.prev+'|'+b.nonce);
async function mine(data,tick){
  const p=chain[chain.length-1];
  const b={index:chain.length,time:new Date().toISOString(),data,prev:p?p.hash:'0'.repeat(64),nonce:0};
  for(;;){b.hash=await bh(b);if(b.hash.startsWith(D))break;b.nonce++;if(tick&&b.nonce%150===0){tick(b);await new Promise(r=>setTimeout(r,0))}}
  chain.push(b);save();return b;
}
const msgOf=d=>[d.certId,d.issuerId,d.nama,d.kegiatan,d.peringkat,d.tanggal,d.fileHash].join('|');
async function sign(privJwk,msg){const k=await crypto.subtle.importKey('jwk',privJwk,EC,false,['sign']);return hex(await crypto.subtle.sign(SG,k,enc.encode(msg)))}
async function ver(pubJwk,msg,sig){try{const k=await crypto.subtle.importKey('jwk',pubJwk,EC,false,['verify']);return await crypto.subtle.verify(SG,k,unhex(sig),enc.encode(msg))}catch(e){return false}}

async function addIssuer(name){
  const kp=await crypto.subtle.generateKey(EC,true,['sign','verify']);
  const pub=await crypto.subtle.exportKey('jwk',kp.publicKey),priv=await crypto.subtle.exportKey('jwk',kp.privateKey);
  const id=name.replace(/[^A-Za-z]/g,'').slice(0,4).toUpperCase()+'-'+(chain.filter(b=>b.data.type==='ISSUER').length+1);
  keys[id]=priv;
  await mine({type:'ISSUER',id,name,pub});
  return id;
}
async function validate(){
  const err=[],iss={};bad=new Set();
  for(let i=0;i<chain.length;i++){
    const b=chain[i],d=b.data;
    if(await bh(b)!==b.hash||!b.hash.startsWith(D)){err.push([i,'Isi blok diubah: hash tidak cocok dengan isinya.']);bad.add(i)}
    if(i>0&&b.prev!==chain[i-1].hash){err.push([i,'Tidak tersambung dengan blok sebelumnya.']);bad.add(i)}
    if(d.type==='ISSUER')iss[d.id]=d.pub;
    if(d.type==='CERT'&&!(iss[d.issuerId]&&await ver(iss[d.issuerId],msgOf(d),d.sig))){err.push([i,'Tanda tangan penerbit tidak sah.']);bad.add(i)}
  }
  return err;
}
const issuers=()=>chain.filter(b=>b.data.type==='ISSUER').map(b=>b.data);
const certs=()=>chain.filter(b=>b.data.type==='CERT');
const sh=h=>h.slice(0,12)+'…'+h.slice(-6);

