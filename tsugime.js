'use strict';
const people = {mio:['三浦','制作進行'],aki:['安藤','印刷'],nagi:['森','受付']};
const artwork = {indigo:['凪','NAGI / EXHIBITION'],apricot:['市','SUNDAY MARKET'],fern:['森','BOTANICAL NOTES'],blank:['継','WORK ORDER']};
const key = 'glue.tsugime.1';
const $ = id => document.getElementById(id);
const escapeText = value => String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const personName = id => people[id][0];
const dateValue = date => [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
const stamp = () => new Date().toISOString();
function dueLabel(value){
  if(!value)return '期限なし';
  const d=new Date(value);
  const now=new Date(), tomorrow=new Date();
  tomorrow.setDate(now.getDate()+1);
  const day=dateValue(d)===dateValue(now)?'今日':dateValue(d)===dateValue(tomorrow)?'明日':(d.getMonth()+1)+'/'+d.getDate();
  return day+' '+value.slice(11,16);
}
function seed(){
  const day=dateValue(new Date()), tomorrow=new Date(); tomorrow.setDate(tomorrow.getDate()+1);
  const items=[
    ['nagi-print','喫茶 凪の展示ポスター','aki','mio','色校正を見て、青を決める','青の濃さを変えた色校を2枚、作業台の左に置きました。店頭の照明ではB案が見やすそうです。決まった方の裏に丸をお願いします。',day+'T14:30','indigo'],
    ['sunday-map','日曜市の会場マップ','nagi','mio','主催者に部数を確認する','折り見本は確認済み。300部と500部の見積をメールで送りました。返事が来たら発注票に部数を記入してください。',day+'T16:00','apricot'],
    ['forest-book','植物店のショップカード','aki','mio','紙見本を受け取りに行く','白と生成りの2種類を取り置きしてもらいました。紙店のカウンターで植物店の件と伝えれば受け取れます。',dateValue(tomorrow)+'T10:00','fern'],
    ['market-label','日曜市の値札','mio','nagi','店頭で見本を渡す','試し刷りは封筒に10枚。レジ下の棚に置いています。',day+'T15:00','apricot']
  ];
  return items.map(([id,title,from,to,next,note,due,art])=>({id,title,from,to,next,note,due,art,status:'new',history:[{label:personName(from)+'が'+personName(to)+'に渡しました',time:stamp()}]}));
}
let memory=seed(), writable=true;
function read(){
  try{const raw=localStorage.getItem(key);if(raw){const rows=JSON.parse(raw);if(Array.isArray(rows))return rows;}else{localStorage.setItem(key,JSON.stringify(memory));}}
  catch{writable=false;}
  return memory;
}
let jobs=read(), actor='mio', tab='in', draftId=null, noticeTimer, focusReturn=null;
try{const saved=sessionStorage.getItem(key+'.actor');if(Object.hasOwn(people,saved))actor=saved;}catch{}
const statusLabel={new:'受け取り待ち',active:'対応中',done:'完了'};
function displayStatus(job){
  if(job.status!=='done'||!hasProofs(job))return statusLabel[job.status];
  if(job.proof==='A'||job.proof==='B')return '青は'+job.proof+'案に決定';
  // Older handoffs only recorded the transfer in the history.
  const forwarded=job.forwardedUndecided ?? job.history.at(-1)?.label.endsWith('に渡しました');
  return forwarded?'青を決めずに引き継ぎ済み':'青の選択記録なし';
}
function art(kind){
  const [glyph,name]=artwork[kind]||artwork.blank;
  return '<div class="tg-art '+kind+'" aria-hidden="true"><div class="tg-sheetprint"><small>'+name+'</small><b>'+glyph+'</b></div></div>';
}
function list(group){
  return jobs.filter(j=>group==='done'?j.status==='done'&&(j.to===actor||j.from===actor):j.status!=='done'&&(group==='in'?j.to===actor:j.from===actor))
    .sort((a,b)=>group==='done'?b.history.at(-1).time.localeCompare(a.history.at(-1).time):(a.due||'9999').localeCompare(b.due||'9999'));
}
function meta(j){return '<div class="tg-meta"><span class="tg-state">'+displayStatus(j)+'</span><span>'+dueLabel(j.due)+'</span></div>';}
function route(j){return escapeText(personName(j.from))+' から '+escapeText(personName(j.to))+' へ';}
function nextBlock(j){return '<div class="tg-next"><small>次にすること</small><p>'+escapeText(j.next)+'</p></div>';}
function row(j){return '<button class="tg-row" data-job="'+j.id+'">'+art(j.art)+'<span><strong>'+escapeText(j.title)+'</strong><small>'+dueLabel(j.due)+' · '+personName(tab==='out'?j.to:j.from)+' · '+displayStatus(j)+'</small></span></button>';}
function render(){
  $('person-name').textContent=personName(actor);$('avatar').textContent=personName(actor)[0];
  $('person-button').setAttribute('aria-label','担当を切り替える。現在は'+personName(actor));
  document.querySelectorAll('[data-tab]').forEach(b=>{b.setAttribute('aria-pressed',String(b.dataset.tab===tab));b.querySelector('span').textContent=list(b.dataset.tab).length;});
  $('team').innerHTML=Object.entries(people).map(([id,[name,role]])=>'<div class="tg-member"><span class="tg-avatar">'+name[0]+'</span>'+name+'<small>'+role+(id===actor?' · あなた':'')+'</small></div>').join('');
  const rows=list(tab), first=rows[0];
  const firstButton = $('first-handoff');
  if (firstButton) {
    firstButton.hidden = tab !== 'in' || !first;
    if (first && tab === 'in') {
      firstButton.textContent = personName(first.from) + 'さんからの引き継ぎを読む →';
      firstButton.onclick = () => detail(first.id);
    }
  }
  if(!first){
    const copy={in:['受信箱は空です','ほかの担当から届いた引き継ぎがここに並びます。'],out:['送信済みの引き継ぎはありません','「書いて渡す」から次の担当者に仕事を渡せます。'],done:['完了した引き継ぎはありません','対応が終わった仕事は、ここで経緯を読み返せます。']}[tab];
    $('inbox').innerHTML='<div class="tg-empty"><h2>'+copy[0]+'</h2><p>'+copy[1]+'</p></div>';return;
  }
  if(tab!=='in'){$('inbox').innerHTML='<h2 class="tg-group">'+(tab==='done'?'完了した仕事':'渡した仕事')+'</h2>'+rows.map(row).join('');return;}
  $('inbox').innerHTML='<article class="tg-ticket"><div class="tg-copy">'+meta(first)+'<h2>'+escapeText(first.title)+'</h2><p class="tg-from">'+route(first)+'</p>'+nextBlock(first)+'<button class="tg-detail" data-job="'+first.id+'">引き継ぎを開く</button></div>'+art(first.art)+'</article>'+
    (rows.length>1?'<h2 class="tg-group">ほかの引き継ぎ</h2>'+rows.slice(1).map(row).join(''):'');
}
function notify(message){clearTimeout(noticeTimer);$('notice').textContent=message;noticeTimer=setTimeout(()=>{$('notice').textContent='';},3800);}
function openSheet(markup){
  const dialog=$('sheet');if(!dialog.open)focusReturn=document.activeElement;
  $('sheet-body').innerHTML=markup;
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
  const heading=$('sheet-title');heading.tabIndex=-1;heading.focus({preventScroll:true});
}
function closeSheet(){if($('sheet').open)$('sheet').close();}
function options(){return '<option value="" disabled selected>担当者を選ぶ</option>'+Object.keys(people).filter(id=>id!==actor).map(id=>'<option value="'+id+'">'+personName(id)+'（'+people[id][1]+'）</option>').join('');}
function hasProofs(job){return job.id==='nagi-print'||job.withProofs===true;}
function awaitingProof(job){return hasProofs(job)&&!job.proof;}
function proofChoices(job){
  if(!hasProofs(job)||job.status!=='active'||job.to!==actor)return '';
  return '<section class="proofs"><h3>店頭に飾るなら、どちらの青？</h3><div>'+
    ['A','B'].map((code,i)=>'<button type="button" data-op="proof" data-proof="'+code+'" aria-pressed="'+(job.proof===code)+'"><b aria-hidden="true">凪</b>'+code+'案 · '+(i?'深い青':'明るい青')+(job.proof===code?' ○ 選択中':'')+'</button>').join('')+
    '</div><p>'+(job.proof?'もう一方を押すと選び直せます。完了すると、'+personName(job.from)+'さんも選んだ案を確認できます。':'どちらかを選ぶと完了できます。迷ったら、決めずに次の人に渡せます。')+'</p></section>';
}
function detail(id){
  const j=jobs.find(x=>x.id===id);if(!j){closeSheet();return;}
  let commands='';
  if(j.to===actor&&j.status==='new')commands='<button class="tg-primary" data-op="receive">受け取って担当する</button>';
  if(j.to===actor&&j.status==='active'){
    if(!awaitingProof(j))commands='<button class="tg-primary" data-op="finish">完了にする</button>';
    commands+='<button class="tg-secondary" data-op="forward">'+(awaitingProof(j)?'青を決めずに次の人に渡す':'次の人に渡す')+'</button>';
  }
  if(j.from===actor&&j.status!=='done')commands='<button class="tg-secondary" data-op="visit">'+personName(j.to)+'の受信箱を見る</button>';
  const history=j.history.map(e=>'<li>'+escapeText(e.label)+'</li>').join('');
  openSheet('<div data-current="'+id+'">'+meta(j)+'<h2 id="sheet-title">'+escapeText(j.title)+'</h2><p class="tg-from">'+route(j)+'</p>'+nextBlock(j)+'<h3>ここまでの経緯</h3><p>'+escapeText(j.note||'補足はありません。')+'</p>'+proofChoices(j)+'<details><summary>引き継ぎの履歴（'+j.history.length+'）</summary><ol>'+history+'</ol></details><div class="tg-actions">'+commands+'</div></div>');
}
function compose(id=null){
  draftId=id;const original=jobs.find(j=>j.id===id);
  const proof=original?.proof;
  openSheet('<div class="tg-location">差出人 · '+personName(actor)+'</div><h2 id="sheet-title">'+(original?'次の人に渡す':'引き継ぎを書く')+'</h2><form id="handoff-form"><label>件名<input name="title" required maxlength="60" placeholder="例：展示ポスターの色校正" value="'+escapeText(original?.title||'')+'"></label><label>次にすること<input name="next" required maxlength="120" placeholder="例：青の濃さを2案から選ぶ"></label><label>ここまでの経緯 <small>（任意）</small><textarea name="note" maxlength="800" placeholder="済んだことや、資料の置き場所など">'+escapeText(proof?proof+'案に決まりました。見本は作業台の左です。':original?.note||'')+'</textarea></label><label>渡す相手<select name="to" required>'+options()+'</select></label><label>期限 <small>（任意）</small><input name="due" type="datetime-local"></label><div class="tg-actions"><button class="tg-primary" type="submit">この内容で渡す</button></div></form>');
  if(original&&awaitingProof(original)){
    const fields=$('handoff-form').elements;
    fields.next.value=original.next;
    const pending='青を決めずに見本を2枚、引き継ぎました。';
    if(!fields.note.value.startsWith(pending))fields.note.value=pending+fields.note.value;
  }
  if(proof){
    const fields=$('handoff-form').elements;
    fields.next.value=proof+'案で印刷に進んでよいか確認する';
    if(actor!=='aki')fields.to.value='aki';
  }
}
function choose(){
  openSheet('<h2 id="sheet-title">担当を切り替える</h2><p class="tg-helper">選んだ人の受信箱を開きます。</p>'+Object.entries(people).map(([id,[name,role]])=>'<button class="tg-person-choice" data-person="'+id+'"><span class="tg-avatar">'+name[0]+'</span>'+name+'<small>'+role+(id===actor?' · 選択中':'')+'</small></button>').join(''));
}
function switchTo(id){actor=id;tab='in';try{sessionStorage.setItem(key+'.actor',id);}catch{}closeSheet();render();notify(personName(id)+'の受信箱を開きました');}
async function saveChange(fn){
  const write=()=>{jobs=writable?read():memory;const changed=fn(jobs);if(changed){memory=jobs;try{localStorage.setItem(key,JSON.stringify(jobs));}catch{writable=false;}}return changed;};
  const ok=navigator.locks?await navigator.locks.request(key,write):write();render();return ok;
}
function feedback(s){notify(writable?s:s+'（この画面のみ）');}
function setJobStatus(j,status,label){j.status=status;j.history.push({label,time:stamp()});}
$('inbox').addEventListener('click',e=>{const b=e.target.closest('[data-job]');if(b)detail(b.dataset.job);});
document.querySelector('.tg-tabs').addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(b){tab=b.dataset.tab;render();}});
$('create').onclick=()=>compose();$('person-button').onclick=choose;$('switch').onclick=choose;$('close').onclick=closeSheet;
$('sheet').addEventListener('click',e=>{if(e.target===$('sheet'))closeSheet();});
$('sheet').addEventListener('close',()=>{if($('sheet').open)return;const target=focusReturn?.isConnected?focusReturn:document.querySelector('[data-tab][aria-pressed="true"]');target?.focus({preventScroll:true});});
$('reset').onclick=()=>openSheet('<h2 id="sheet-title">体験を最初から始めますか？</h2><p>このブラウザで追加した引き継ぎと操作履歴を消し、印刷室の見本に戻します。</p><div class="tg-actions"><button class="tg-secondary" data-op="cancel">キャンセル</button><button class="tg-primary" data-op="reset">最初に戻す</button></div>');
$('sheet-body').addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.person){switchTo(b.dataset.person);return;}
  const op=b.dataset.op;if(!op)return;
  if(op==='cancel'){closeSheet();return;}
  if(op==='reset'){await saveChange(rows=>{rows.splice(0,rows.length,...seed());return true;});switchTo('mio');feedback('最初の状態に戻しました');return;}
  const id=b.closest('[data-current]')?.dataset.current, item=jobs.find(j=>j.id===id);if(!item)return;
  if(op==='visit'){switchTo(item.to);return;}if(op==='forward'){compose(id);return;}
  const ok=await saveChange(rows=>{const j=rows.find(x=>x.id===id);if(!j||j.to!==actor)return false;
    if(op==='proof'&&hasProofs(j)&&j.status==='active'&&['A','B'].includes(b.dataset.proof)){
      j.proof=b.dataset.proof;return true;
    }
    if(op==='receive'&&j.status==='new'){setJobStatus(j,'active',personName(actor)+'が受け取りました');return true;}
    if(op==='finish'&&j.status==='active'&&!awaitingProof(j)){setJobStatus(j,'done',personName(actor)+'が対応を完了しました');return true;}return false;});
  if(!ok){closeSheet();notify('最新の状態に更新しました');return;}
  if(op==='proof'){
    detail(id);
    $('sheet-body').querySelector('[data-proof][aria-pressed=true]')?.focus();
    return;
  }
  if(op==='receive'){detail(id);feedback('受け取りました');}else{closeSheet();feedback('完了に移しました');}
});
$('sheet-body').addEventListener('submit',async e=>{
  e.preventDefault();const form=e.target;if(form.id!=='handoff-form')return;
  for(const name of ['title','next']){const input=form.elements[name];if(!input.value.trim()){input.setCustomValidity('内容を入力してください');input.reportValidity();input.oninput=()=>input.setCustomValidity('');return;}}
  const data=new FormData(form),to=data.get('to');if(!Object.hasOwn(people,to)||to===actor)return;
  const id=crypto.randomUUID(),parent=draftId;form.querySelector('[type=submit]').disabled=true;
  const ok=await saveChange(rows=>{
    const prior=parent?rows.find(j=>j.id===parent):null;if(parent&&(!prior||prior.status!=='active'||prior.to!==actor))return false;
    const label=personName(actor)+'が'+personName(to)+'に渡しました';
    const history=prior?[...prior.history]:[];
    if(prior){
      history.push({label:'前の工程：'+prior.next,time:stamp()});
      if(awaitingProof(prior))prior.forwardedUndecided=true;
      setJobStatus(prior,'done',label);
    }
    rows.push({id,title:data.get('title').trim(),next:data.get('next').trim(),note:data.get('note').trim(),from:actor,to,art:prior?.art||'blank',withProofs:!!prior&&awaitingProof(prior),status:'new',due:data.get('due'),history:[...history,{label,time:stamp()}]});return true;});
  if(!ok){closeSheet();notify('最新の状態に更新しました');return;}
  tab='out';render();detail(id);feedback(personName(to)+'に渡しました');
});
window.addEventListener('storage',e=>{if(e.key===key){jobs=read();render();const id=document.querySelector('[data-current]')?.dataset.current;if($('sheet').open&&id)detail(id);}});
render();
