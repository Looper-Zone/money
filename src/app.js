/* Money. Amounts are kept in paise (whole numbers), so totals are always exact. */
const OUT=[['food','Food','tools-kitchen-2'],['groc','Groceries','shopping-cart'],['travel','Travel','bus'],['shop','Shopping','shopping-bag'],['bills','Bills','bolt'],['rent','Rent','home'],['health','Health','pill'],['study','Study','school'],['fun','Fun','movie'],['family','Family','users'],['loan','Loan, EMI','building-bank'],['other','Other','dots']];
const IN=[['salary','Salary','briefcase'],['biz','Business','building-store'],['gift','Gift','gift'],['back','Money back','repeat'],['otherin','Other','cash']];
const MAX=9999999999;
const EMPTY=()=>({v:1,entries:[],cats:[],rep:[],budget:0,set:SET('21:00')});
const cats=t=>[...(t==='in'?IN:OUT),...S.cats.filter(c=>c.type===t).map(c=>[c.id,c.name,c.icon])];
const cat=(t,id)=>cats(t).find(c=>c[0]===id)||[id,'Other','dots'];
const rs=p=>(p<0?'−':'')+'₹'+(Math.abs(p)/100).toLocaleString('en-IN',{minimumFractionDigits:p%100?2:0,maximumFractionDigits:2});
const monthName=y=>M[+y.slice(5)-1],moveMonth=(y,n)=>{const[a,b]=y.split('-').map(Number);return key(new Date(a,b-1+n,1)).slice(0,7)};
const daysIn=y=>{const[a,b]=y.split('-').map(Number);return new Date(a,b,0).getDate()};
const nextOn=(k,day)=>{const y=moveMonth(k.slice(0,7),1);return y+'-'+String(Math.min(day,daysIn(y))).padStart(2,'0')};
let ym=today().slice(0,7),q='';

function clean(o){if(!o||!Array.isArray(o.entries)||(o.app&&o.app!=='money'))throw 0;const out=EMPTY(),id=x=>String(x||'').replace(/[^\w-]/g,'').slice(0,40),ty=t=>t==='in'?'in':'out',amt=a=>Number.isSafeInteger(a)&&a>0&&a<=MAX;
  cleanSet(o.set,out.set);if(Number.isSafeInteger(o.budget)&&o.budget>0&&o.budget<=MAX)out.budget=o.budget;
  for(const c of o.cats||[])if(c&&id(c.id)&&c.name)out.cats.push({id:id(c.id),type:ty(c.type),name:String(c.name).slice(0,20),icon:ICONS[c.icon]?c.icon:'tag'});
  for(const e of o.entries)if(e&&amt(e.amt)&&isDay(e.date))out.entries.push({id:id(e.id)||uid(),type:ty(e.type),amt:e.amt,cat:id(e.cat)||'other',note:String(e.note||'').slice(0,80),date:e.date});
  for(const r of o.rep||[])if(r&&amt(r.amt)&&isDay(r.next)&&r.day>=1&&r.day<=31)out.rep.push({id:id(r.id)||uid(),type:ty(r.type),amt:r.amt,cat:id(r.cat)||'other',note:String(r.note||'').slice(0,80),day:Math.floor(r.day),next:r.next});
  return out}
/* adds every monthly entry that has come due since the app was last open */
function roll(){const t=today(),got=[];for(const r of S.rep)for(let n=0;r.next<=t&&n<240;n++){S.entries.push({id:uid(),type:r.type,amt:r.amt,cat:r.cat,note:r.note,date:r.next});got.push(r.note||cat(r.type,r.cat)[1]);r.next=nextOn(r.next,r.day)}
  if(got.length)toast(got.length===1?`${got[0]} added for this month`:`${got.length} monthly entries added`)}
function alarms(){const t=today(),out=[];if(S.set.eve)for(let n=0;n<7;n++){const k=add(t,n);if(at(k,S.set.eve)<=Date.now()||S.entries.some(e=>e.date===k))continue;out.push({id:'eve_'+n,name:S.set.show?catName()+' says hi!':'Money',text:'Did you spend anything today? Add it in a few seconds.',at:at(k,S.set.eve)})}return out}

const inMonth=y=>S.entries.filter(e=>e.date.slice(0,7)===y),sum=(l,t)=>l.reduce((a,e)=>a+(e.type===t?e.amt:0),0);
const monthBar=()=>`<div class="month"><button class="lz-icon" data-m="-1" aria-label="Previous month">${L}</button><h2>${monthName(ym)} ${ym.slice(0,4)}</h2><button class="lz-icon" data-m="1" aria-label="Next month" ${ym>=today().slice(0,7)?'disabled':''}>${R}</button></div>`;
const line=e=>{const c=cat(e.type,e.cat);return`<button class="lz-card en" data-e="${e.id}">${tile(c[2])}<span><b>${esc(e.note||c[1])}</b>${e.note?`<small>${esc(c[1])}</small>`:''}</span><strong>${e.type==='in'?'+':''}${rs(e.amt)}</strong></button>`};
function days(list){const by={};list.forEach(e=>(by[e.date]=by[e.date]||[]).push(e));return Object.keys(by).sort().reverse().map(k=>{const o=sum(by[k],'out');return`<h2 class="sec sm dh"><span>${k.slice(0,4)===today().slice(0,4)?dayName(k):dayName(k)+' '+k.slice(0,4)}</span>${o?`<span>${rs(o)}</span>`:''}</h2>${by[k].slice().reverse().map(line).join('')}`}).join('')}

/* ---------- Money tab ---------- */
function vMoney(){const now=ym===today().slice(0,7),l=inMonth(ym),o=sum(l,'out'),left=S.budget-o;
  if(!S.entries.length)return stage(1,'Hi!',S.set.show?`I'm ${catName()}. Let's track your money.`:"Let's track your money.")+`<div class="empty"><h2>Add your first spend</h2><p>Tap one below. It takes about 5 seconds.</p><div class="chips two">${OUT.slice(0,6).map(c=>`<button class="lz-card" data-first="${c[0]}">${tile(c[2])}<span>${c[1]}</span></button>`).join('')}</div></div>`;
  const f=q.trim().toLowerCase(),hit=f?S.entries.filter(e=>(e.note+' '+cat(e.type,e.cat)[1]).toLowerCase().includes(f)):[];
  return stage(1,rs(o),S.budget&&now?(left>=0?`spent, ${rs(left)} left`:`spent, ${rs(-left)} over budget`):`spent in ${monthName(ym)}`)
  +`<div class="find"><input class="lz-input" id="q" type="text" maxlength="40" placeholder="Search all months" aria-label="Search" value="${esc(q)}" autocomplete="off" enterkeyhint="search">${q?`<button class="lz-icon" data-clear aria-label="Clear search">${CROSS}</button>`:icon('search')}</div>`
  +(f?(hit.length?`<p class="note" style="margin:12px 2px 0">${some(hit.length,'entry','entries')} found. Spent ${rs(sum(hit,'out'))}${sum(hit,'in')?', got '+rs(sum(hit,'in')):''}.</p>${days(hit.slice().sort((a,b)=>a.date<b.date?1:-1).slice(0,200))}`:'<p class="note" style="margin:16px 2px">Nothing found.</p>')
  :monthBar()+(l.length?days(l):`<p class="note" style="margin:16px 2px">Nothing added in ${monthName(ym)}.</p>`))}

/* ---------- Month tab ---------- */
function vMonth(){const t=today(),now=ym===t.slice(0,7),l=inMonth(ym),o=sum(l,'out'),i=sum(l,'in'),left=S.budget-o,n=daysIn(ym),rest=now?n-+t.slice(8)+1:0,pm=moveMonth(ym,-1),po=sum(inMonth(pm),'out');
  const by=cats('out').map(c=>[c,l.filter(e=>e.type==='out'&&cat('out',e.cat)[0]===c[0]).reduce((a,e)=>a+e.amt,0)]).filter(x=>x[1]);const known=by.reduce((a,x)=>a+x[1],0);if(o>known)by.push([['?','Other','dots'],o-known]);by.sort((a,b)=>b[1]-a[1]);
  const d=Array.from({length:n},(_,x)=>{const k=ym+'-'+String(x+1).padStart(2,'0');return l.reduce((a,e)=>a+(e.type==='out'&&e.date===k?e.amt:0),0)}),top=Math.max(...d);
  return stage(1,...(S.budget?(left>=0?[rs(left),now?'left to spend':'under budget']:[rs(-left),'over budget']):[rs(o),`spent in ${monthName(ym)}`]))+monthBar()
  +`<div class="big"><div class="lz-card"><b>${rs(o)}</b><span>spent</span></div><div class="lz-card"><b>${rs(i)}</b><span>got</span></div><div class="lz-card"><b>${rs(i-o)}</b><span>${i-o<0?'short':'saved'}</span></div></div>
  <button class="lz-card en" data-budget>${ring('target',S.budget?o/S.budget:0)}<span><b>${S.budget?'Monthly budget':'Set a monthly budget'}</b><small>${S.budget?`${rs(o)} of ${rs(S.budget)}${now&&left>0?`. About ${rs(Math.floor(left/rest/100)*100)} a day for ${some(rest,'day')}`:''}`:'See how much is left to spend'}</small></span>${S.budget?`<strong>${Math.round(o/S.budget*100)}%</strong>`:R}</button>
  ${top?`<h2 class="sec">Day by day</h2><div class="lz-card days31" role="img" aria-label="Spending for each day. Highest ${rs(top)} on ${d.indexOf(top)+1} ${monthName(ym)}."><div>${d.map(x=>`<i style="height:${x?Math.max(4,x/top*100):0}%" class="${x===top?'top':''}"></i>`).join('')}</div><p><span>1</span><span>Highest: ${rs(top)} on ${d.indexOf(top)+1} ${monthName(ym).slice(0,3)}</span><span>${n}</span></p></div>`:''}
  ${by.length?`<h2 class="sec">Where it went</h2>${by.map(([c,a])=>`<button class="lz-card en" data-cat-list="${c[0]}">${ring(c[2],a/o)}<span><b>${esc(c[1])}</b><small>${a/o<.01?'Under 1':Math.round(a/o*100)}% of spending</small></span><strong>${rs(a)}</strong></button>`).join('')}`:`<p class="note" style="margin:16px 2px">No spending in ${monthName(ym)}.</p>`}
  ${po&&o?`<p class="note" style="margin:14px 2px">${o===po?`Same as ${monthName(pm)}.`:`${rs(Math.abs(o-po))} ${o<po?'less':'more'} than ${monthName(pm)}${now?' so far':''}.`}</p>`:''}
  <h2 class="sec">Every month</h2>${S.rep.map(r=>{const c=cat(r.type,r.cat);return`<button class="lz-card en" data-r="${r.id}">${tile(c[2])}<span><b>${esc(r.note||c[1])}</b><small>Next on ${date(r.next).getDate()} ${M[date(r.next).getMonth()].slice(0,3)}</small></span><strong>${r.type==='in'?'+':''}${rs(r.amt)}</strong></button>`}).join('')}<p class="note" style="margin:0 2px">${S.rep.length?'These are added by themselves.':'Rent, EMI or salary? Turn on "Every month" when you add it, and it adds itself next time.'}</p>
  ${S.entries.length?`<h2 class="sec">Excel</h2><div class="act"><button class="lz-btn" data-csv="m">${monthName(ym)}</button><button class="lz-btn" data-csv="a">All months</button></div><p class="note" style="margin:8px 2px">Saves a file you can open in Excel or Google Sheets.</p>`:''}`}
function csv(all){const l=(all?S.entries:inMonth(ym)).slice().sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0);if(!l.length)return toast(`Nothing in ${monthName(ym)} to save.`);
  const c=s=>{s=String(s);if(/^[=+\-@\t]/.test(s))s="'"+s;return'"'+s.replace(/"/g,'""')+'"'};
  saveText(`money-${all?'all':ym}.csv`,'\ufeff'+['Date,Type,Category,Note,Amount',...l.map(e=>[e.date,e.type==='in'?'Got':'Spent',c(cat(e.type,e.cat)[1]),c(e.note),(e.amt/100).toFixed(2)].join(','))].join('\r\n')+'\r\n','text/csv')}

/* ---------- sheets ---------- */
function entry(x,preset){let type=x?x.type:'out',a=x?String(x.amt/100):'',every=false;const last=t=>{for(let i=S.entries.length-1;i>=0;i--)if(S.entries[i].type===t)return S.entries[i].cat;return cats(t)[0][0]};let c=x?x.cat:preset||last(type);
  openD(`<form id="ef" class="entry"><div class="lz-seg"><button type="button" data-ty="out">Spent</button><button type="button" data-ty="in">Got money</button></div><p class="amt" id="av" aria-live="polite"></p><div class="cg" id="cg"></div>
  <div class="kp">${['1','2','3','4','5','6','7','8','9','.','0','<'].map(k=>`<button type="button" data-n="${k}" aria-label="${k==='<'?'Delete last number':k==='.'?'Point':k}">${k==='<'?icon('backspace'):k}</button>`).join('')}</div>
  <input class="lz-input" id="en" maxlength="80" placeholder="Note (optional)" aria-label="Note" value="${esc(x?x.note:'')}" autocomplete="off" enterkeyhint="done"><div class="row"><input class="lz-input" id="ed" type="date" aria-label="Date" max="${today()}" value="${x?x.date:today()}">${x?'':`<button type="button" class="lz-btn ev1" id="ee" aria-pressed="false">${icon('repeat')}Every month</button>`}</div>
  <p class="err" id="er" role="alert"></p><div class="act">${x?'<button type="button" class="lz-btn danger" id="dx">Delete</button>':''}<button type="button" class="lz-btn" data-close>Cancel</button><button class="lz-btn main">Save</button></div></form>`,x?'Edit entry':'Add entry');
  const show=()=>{const[i,d]=(a||'0').split('.');$('#av').textContent='₹'+Number(i).toLocaleString('en-IN')+(d===undefined?'':'.'+d)};
  const grid=()=>{if(!cats(type).some(y=>y[0]===c))c=x&&x.type===type?cats(type)[cats(type).length-1][0]:cats(type)[0][0];$('#cg').innerHTML=cats(type).map(y=>`<button type="button" data-c="${y[0]}" aria-pressed="${y[0]===c}">${icon(y[2])}<span>${esc(y[1])}</span></button>`).join('')+`<button type="button" data-newcat>${PLUS}<span>New</span></button>`;dlg.querySelectorAll('[data-ty]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.ty===type))};
  const press=k=>{$('#er').textContent='';if(k==='<')a=a.slice(0,-1);else if(k==='.'){if(!a.includes('.'))a=(a||'0')+'.'}else{const n=a==='0'?k:a+k,[i,d='']=n.split('.');if(i.length>8||d.length>2)return;a=n}show()};
  show();grid();
  $('#ef').onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
    if(d.n)press(d.n);else if(d.ty){type=d.ty;c=last(type);grid()}else if(d.c){c=d.c;grid();$(`[data-c="${c}"]`).focus()}
    else if('newcat'in d)newCat(type,{x,a,note:$('#en').value,date:$('#ed').value,every});
    else if(b.id==='ee'){every=!every;b.setAttribute('aria-pressed',every)}};
  dlg.onkeydown=e=>{if(!$('#ef')||e.target.tagName==='INPUT'||e.ctrlKey||e.metaKey)return;if(/^[0-9.]$/.test(e.key))press(e.key);else if(e.key==='Backspace')press('<')};
  if(x)sure($('#dx'),'Tap again to delete',()=>{S.entries=S.entries.filter(e=>e!==x);save();closeD();render();toast('Deleted')});
  $('#ef').onsubmit=e=>{e.preventDefault();const amt=Math.round(Number(a||0)*100),dt=$('#ed').value;
    if(!(amt>0))return $('#er').textContent='Enter an amount.';if(!isDay(dt)||dt>today())return $('#er').textContent='Choose today or an earlier day.';
    const o={type,amt,cat:c,note:$('#en').value.trim(),date:dt};if(x)Object.assign(x,o);else S.entries.push({id:uid(),...o});
    if(every)S.rep.push({id:uid(),type,amt,cat:c,note:o.note,day:+dt.slice(8),next:nextOn(dt,+dt.slice(8))});
    ym=dt.slice(0,7);if(every)roll();save();closeD();ask();squish=true;
    const left=S.budget-sum(inMonth(ym),'out');speak(x?'Changed!':type==='in'?'Money in! Nice.':S.budget&&ym===today().slice(0,7)?(left>=0?`Noted! ${rs(left)} left.`:'Noted! You are over budget.'):'Noted!');buzz();render()};
  return{fill(s){a=s.a;show();$('#en').value=s.note;$('#ed').value=s.date;every=s.every;if($('#ee'))$('#ee').setAttribute('aria-pressed',every)}}}
function newCat(type,back){let i='tag';openD(`<h2>New category</h2><form id="nf"><div class="f"><label for="nn">Name</label><input class="lz-input" id="nn" maxlength="20" autocomplete="off"></div><div class="f"><p>Icon</p><div class="lz-card ig">${Object.keys(ICONS).map(k=>`<button type="button" data-i="${k}" aria-label="${ICONS[k][0]}" aria-pressed="${k===i}">${icon(k)}</button>`).join('')}</div></div><p class="err" id="ne" role="alert"></p><div class="act"><button type="button" class="lz-btn" id="nb">Back</button><button class="lz-btn main">Save</button></div></form>`);
  const ret=id=>{const h=entry(back.x,back.x?undefined:id);if(type==='in'||back.x)$(`[data-ty="${type}"]`).click();if(id)$(`[data-c="${id}"]`).click();h.fill(back)};
  $('#nb').onclick=()=>ret();dlg.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{i=b.dataset.i;dlg.querySelectorAll('[data-i]').forEach(y=>y.setAttribute('aria-pressed',y===b))});
  $('#nf').onsubmit=e=>{e.preventDefault();const n=$('#nn').value.trim();if(!n){$('#ne').textContent='Enter a name.';return $('#nn').focus()}if(cats(type).some(c=>c[1].toLowerCase()===n.toLowerCase()))return $('#ne').textContent='You already have this category.';const id='c'+uid();S.cats.push({id,type,name:n,icon:i});save();ret(id)};$('#nn').focus()}
function budget(){openD(`<h2>Monthly budget</h2><form id="bf"><p class="note" style="margin-bottom:12px">How much do you want to spend in a month?</p><input class="lz-input" id="bv" type="number" inputmode="decimal" min="1" step="any" aria-label="Budget in rupees" placeholder="15000" value="${S.budget?S.budget/100:''}"><p class="err" id="be" role="alert"></p><div class="act">${S.budget?'<button type="button" class="lz-btn danger" id="bx">Remove</button>':''}<button type="button" class="lz-btn" data-close>Cancel</button><button class="lz-btn main">Save</button></div></form>`);
  if($('#bx'))$('#bx').onclick=()=>{S.budget=0;save();closeD();render()};
  $('#bf').onsubmit=e=>{e.preventDefault();const v=Math.round(Number($('#bv').value)*100);if(!(v>0&&v<=MAX))return $('#be').textContent='Enter an amount.';S.budget=v;save();closeD();render()};$('#bv').focus()}
function repeat(r){const c=cat(r.type,r.cat);openD(`<h2 class="tl">${tile(c[2])}<span>${esc(r.note||c[1])}</span></h2><form id="rf"><div class="f"><label for="ra">Amount</label><input class="lz-input" id="ra" type="number" inputmode="decimal" min="1" step="any" value="${r.amt/100}"></div><p class="note">Added on day ${r.day} of every month. Next on ${date(r.next).getDate()} ${M[date(r.next).getMonth()]}.</p><p class="err" id="re" role="alert"></p><div class="act"><button type="button" class="lz-btn danger" id="rx">Stop repeating</button><button type="button" class="lz-btn" data-close>Cancel</button><button class="lz-btn main">Save</button></div></form>`);
  sure($('#rx'),'Tap again to stop',()=>{S.rep=S.rep.filter(y=>y!==r);save();closeD();render();toast('Stopped. Old entries stay.')});
  $('#rf').onsubmit=e=>{e.preventDefault();const v=Math.round(Number($('#ra').value)*100);if(!(v>0&&v<=MAX))return $('#re').textContent='Enter an amount.';r.amt=v;save();closeD();render()}}
function catList(id){const l=inMonth(ym).filter(e=>e.type==='out'&&(id==='?'?!cats('out').some(c=>c[0]===e.cat):e.cat===id)),c=id==='?'?['','Other','dots']:cat('out',id),own=S.cats.find(y=>y.id===id);
  openD(`<h2 class="tl">${tile(c[2])}<span>${esc(c[1])}, ${rs(sum(l,'out'))}</span></h2>${days(l)}<div class="act" style="margin-top:14px">${own?'<button class="lz-btn danger" id="cx">Delete category</button>':''}<button class="lz-btn main" data-close>Close</button></div>`);
  dlg.querySelectorAll('[data-e]').forEach(b=>b.onclick=()=>entry(S.entries.find(e=>e.id===b.dataset.e)));
  if(own)sure($('#cx'),'Tap again. Its entries move to Other',()=>{S.cats=S.cats.filter(y=>y!==own);[...S.entries,...S.rep].forEach(e=>{if(e.cat===id)e.cat='other'});save();closeD();render()})}

const APP={id:'money',key:'lz-money',name:'Money',version:'1.0',hold:'coin',lines:['Every rupee counts!','Small savings add up.'],
  tabs:{money:['Money','What you spend and get',vMoney],month:['Month','',vMonth]},
  remind:['Evening reminder','Only on days you added nothing','21:00'],start:roll,add:()=>entry(),
  back(){if(q&&tab==='money'){q='';render();return true}return false},
  click(d){if(d.e)entry(S.entries.find(e=>e.id===d.e));else if(d.first)entry(null,d.first);else if(d.m){ym=moveMonth(ym,+d.m);render()}else if('clear'in d){q='';render();$('#q').focus()}else if('budget'in d)budget();else if(d.catList)catList(d.catList);else if(d.r)repeat(S.rep.find(r=>r.id===d.r));else if(d.csv)csv(d.csv==='a')}};
view.addEventListener('input',e=>{if(e.target.id==='q'){q=e.target.value;render()}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&ym>today().slice(0,7))ym=today().slice(0,7)});
boot();
