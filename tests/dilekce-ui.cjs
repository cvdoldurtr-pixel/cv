// v9.6 dilekçe formu arayüz testi (jsdom gerekir: npm i -D jsdom). Tarayıcı açmaz; PDF indirme, yazdırma ve onay kutusu taklit edilir.
const fs=require('fs');const {JSDOM}=require('jsdom');
const path=require('path');const R=path.join(__dirname,'..','public')+'/';const OUT=require('os').tmpdir();
let fails=0;const ok=(n,c)=>{console.log((c?'PASS':'FAIL')+'  '+n);if(!c)fails++;};
async function run(slug, fill, checks){
  const html=fs.readFileSync(R+slug+'.html','utf8');
  const dom=new JSDOM(html,{url:'https://cvdoldur.com.tr/'+slug,runScripts:'outside-only',pretendToBeVisual:true});
  const w=dom.window; const saved=[]; w.TextEncoder=TextEncoder; w.TextDecoder=TextDecoder; w.atob=atob; w.btoa=btoa;
  w.eval(fs.readFileSync(R+'dilekce/jspdf.umd.min.js','utf8'));
  w.jspdf.jsPDF.API.save=function(name){ saved.push({name,buf:Buffer.from(this.output('arraybuffer'))}); return this; };
  w.fetch=async (u)=>{const p=R+u.replace(/^\//,''); return {ok:fs.existsSync(p),arrayBuffer:async()=>{const b=fs.readFileSync(p);return b.buffer.slice(b.byteOffset,b.byteOffset+b.length);}};};
  w.print=()=>{w.__printed=(w.__printed||0)+1}; w.confirm=()=>true;
  w.eval(fs.readFileSync(R+'dilekce/dilekce-core.js','utf8'));
  w.eval(fs.readFileSync(R+'dilekce/dilekce-ui.js','utf8'));
  const $=(s)=>w.document.querySelector(s);
  const set=(n,v)=>{const els=w.document.getElementsByName(n); const el=els[0];
    if(el.type==='checkbox'){el.checked=v} else if(el.type==='radio'){[...els].forEach(e=>e.checked=e.value===v)} else el.value=v;
    el.dispatchEvent(new w.Event(el.type==='checkbox'||el.type==='radio'||el.tagName==='SELECT'?'change':'input',{bubbles:true}));};
  ok(slug+': araç hazır', $('[data-dlk]').classList.contains('dlk-ready'));
  ok(slug+': tarih bugünle dolu', /^\d{4}-\d{2}-\d{2}$/.test(w.document.getElementsByName('tarih')[0].value));
  // boşken PDF → hata mesajı
  $('[data-act="pdf"]').click(); await new Promise(r=>setTimeout(r,50));
  ok(slug+': boş formda hata', $('.dlk-msg').classList.contains('dlk-err') && saved.length===0);
  for(const [k,v] of Object.entries(fill)) set(k,v);
  await checks({w,$,set,saved,dom});
  return dom;
}
(async()=>{
 const base={ad:'Mehmet Çelik',isveren:'Deniz Lojistik Ltd. Şti.',gorev:'Depo Sorumlusu',giris:'2024-02-15',tarih:'2026-12-17',sehir:'mersin'};
 await run('istifa-dilekcesi',base,async({w,$,set,saved})=>{
   const p=$('.dlk-paper').textContent;
   ok('istifa: ön izleme dolu',p.includes('DENİZ LOJİSTİK LTD. ŞTİ.')&&p.includes('MERSİN')&&p.includes('Mehmet Çelik'));
   ok('istifa: bildirim kutusu 6 hafta',!$('.dlk-notice').hidden&&$('.dlk-notice').textContent.includes('6 hafta'));
   ok('istifa: son gün alanı gizli',$('#dlk-sonGun').closest('[data-show]').hidden);
   set('sekil','tarihli'); ok('istifa: tarihli → son gün görünür',!$('#dlk-sonGun').closest('[data-show]').hidden);
   set('sonGun','2026-12-20'); ok('istifa: erken son gün uyarısı',$('.dlk-notice').textContent.includes('ihbar tazminatı'));
   set('sekil','hakli'); ok('istifa: haklı → nedenler görünür, talepler gizli',!$('#dlk-h_diger').closest('[data-show]').hidden && $('[name=t_izin]').closest('[data-show]').hidden);
   set('h_ucret',true);
   ok('istifa: haklı metin',$('.dlk-paper').textContent.includes('24. maddesi'));
   $('[data-act="pdf"]').click(); await new Promise(r=>setTimeout(r,400));
   ok('istifa: PDF indirildi',saved.length===1 && saved[0].name==='istifa-dilekcesi-mehmet-celik.pdf' && saved[0].buf.subarray(0,5).toString()==='%PDF-');
   if(saved[0]) fs.writeFileSync(path.join(OUT,'dilekce-ui-istifa.pdf'),saved[0].buf);
   ok('istifa: başarı mesajı',$('.dlk-msg').classList.contains('dlk-ok'));
   $('[data-act="print"]').click(); ok('istifa: yazdır çağrıldı',w.__printed===1);
   await new Promise(r=>setTimeout(r,400));
   const st=JSON.parse(w.localStorage.getItem('cvd-dilekce-istifa')); ok('istifa: tarayıcıda saklandı',st&&st.ad==='Mehmet Çelik'&&st.sekil==='hakli');
 }).then(async(dom)=>{
   // aynı localStorage ile yeniden yükle → geri gelsin
 });
 await run('ihbar-dilekcesi',{...base,arama:'toplu',hafta:'10'},async({$})=>{
   ok('ihbar: 10 hafta ve toplu izin',$('.dlk-notice').textContent.includes('10 hafta')&&$('.dlk-paper').textContent.includes('toplu olarak'));
 });
 await run('kidem-tazminati-dilekcesi',{...base,cikis:'2026-11-30',iban:'TR33 0006 1005 1978 6457 8413 26'},async({$,set,saved})=>{
   ok('kıdem: ihbar seçeneği görünür',!$('[name=t_ihbar]').closest('[data-show]').hidden);
   ok('kıdem: metin',$('.dlk-paper').textContent.includes('ihbar tazminatımın')&&$('.dlk-paper').textContent.includes('TR33 0006'));
   set('sekil','askerlik');
   ok('kıdem: askerlik → ihbar gizli, ek eklendi',$('[name=t_ihbar]').closest('[data-show]').hidden&&!$('.dlk-paper').textContent.includes('ihbar tazminatımın')&&$('.dlk-paper').textContent.includes('Askerlik sevk belgesi'));
   $('[data-act="pdf"]').click(); await new Promise(r=>setTimeout(r,400));
   ok('kıdem: PDF',saved.length===1); if(saved[0]) fs.writeFileSync(path.join(OUT,'dilekce-ui-kidem.pdf'),saved[0].buf);
   $('[data-act="clear"]').click();
   ok('kıdem: temizle',$('#dlk-ad').value===''&&$('.dlk-paper').textContent.includes('…')||$('.dlk-empty'));
 });
 // geri yükleme testi
 {
  const html=fs.readFileSync(R+'istifa-dilekcesi.html','utf8');
  const dom=new JSDOM(html,{url:'https://cvdoldur.com.tr/istifa-dilekcesi',runScripts:'outside-only'});
  dom.window.TextEncoder=TextEncoder; dom.window.localStorage.setItem('cvd-dilekce-istifa',JSON.stringify({ad:'Kayıtlı Kişi',sekil:'tarihli',isveren:'X A.Ş.'}));
  dom.window.eval(fs.readFileSync(R+'dilekce/dilekce-core.js','utf8')); dom.window.eval(fs.readFileSync(R+'dilekce/dilekce-ui.js','utf8'));
  const d=dom.window.document; ok('geri yükleme: alanlar ve seçim',d.querySelector('#dlk-ad').value==='Kayıtlı Kişi'&&!d.querySelector('#dlk-sonGun').closest('[data-show]').hidden);
 }
 console.log(fails?fails+' başarısız':'UI testleri geçti'); process.exit(fails?1:0);
})();
