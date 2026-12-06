'use strict';
const key = 'glue-folio-wedding-v1';
const planNames = ['挙式のみ', '挙式＋披露宴'];
const initial = () => ({
  photo: {stage:'choose', choice:null, prices:[60000,90000], history:['撮影の候補と見積もりが届きました。']},
  flower: {stage:'quote', amount:35000, history:['季節の白い花を中心に、お花屋さんへ見積もりを依頼しました。']},
});
function read() {
  try {
    const data = JSON.parse(localStorage.getItem(key));
    if (['choose','book','done'].includes(data?.photo?.stage) && ['quote','choose','book','done'].includes(data?.flower?.stage) && Array.isArray(data.photo.prices) && Array.isArray(data.flower.history) && Array.isArray(data.photo.history)) return data;
  } catch {}
  return initial();
}
const $ = id => document.getElementById(id);
const yen = n => new Intl.NumberFormat('ja-JP').format(n) + '円';
const esc = value => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let state = read(), role = 'couple', topic = null, lastTrigger, toastTimer;
const titles = {photo:'当日の撮影',flower:'テーブル装花',schedule:'当日の進行'};
const drawings = {
  photo:'<path d="M3 8h4l1.5-3h7L17 8h4v11H3z"/><circle cx="12" cy="13" r="3.5"/>',
  flower:'<path d="M12 21v-7m0 5c-3 0-5-1-6-4 3 0 5 1 6 4zm0-2c1-3 3-4 6-4-1 3-3 4-6 4zM12 14C4 13 4 8 6 6c2 0 3 1 4 2 0-3 1-4 2-5 2 1 3 3 3 5l3-2c3 4 0 8-6 8z"/>',
  schedule:'<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M8 3v4m8-4v4M4 10h16m-12 4h3m2 0h3m-8 3h3"/>'
};
function info(id) {
  const planner = role === 'planner', s = state[id];
  if (id === 'schedule') return ['確定','受付からおひらきまでの進行表',false];
  if (s.stage === 'done') return ['確定',id === 'photo' ? planNames[s.choice]+'で予約済み' : '白い季節の花で発注済み',false];
  if (s.stage === 'quote') return [planner?'見積もりを共有':'見積もり待ち',planner?'花店からの金額をおふたりへ':'プランナーが花店に確認中。金曜にご案内します。',planner];
  if (s.stage === 'book') return [planner?'正式手配へ':'手配中',planner?'おふたりの希望が届きました':'希望を受け付けました。プランナーが手配します。',planner];
  return [planner?'おふたりの回答待ち':(id==='photo'?'プランを選ぶ':'見積もりを確認'),id==='photo'?'挙式のみ・披露宴までの2案':'白い季節の花 · '+yen(s.amount),!planner];
}
function board() {
  document.querySelectorAll('[data-role]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.role===role)));
  $('board-title').textContent = role==='couple'?'打ち合わせの項目':'見積もりと手配';
  $('perspective').textContent = role==='couple'?'おふたりの希望と、決まった内容を見返せます。':'おふたりの回答を確認して、次の手配に進めます。';
  $('progress').textContent = (1+Number(state.photo.stage==='done')+Number(state.flower.stage==='done'))+' / 3 件確定';
  const ids=Object.keys(titles).sort((a,b)=>Number(info(b)[2])-Number(info(a)[2]));
  const next = ids.find(id => info(id)[2]);
  const lead = $('next-topic');
  if (lead) {
    lead.hidden = !next;
    if (next) {
      const label = next === 'photo'
        ? (role === 'couple' ? '撮影の2つのプランを比べる' : '撮影の正式手配を確認する')
        : (role === 'couple' ? '装花の見積もりを見る' : (state.flower.stage === 'quote' ? '装花の見積もりを共有する' : '装花の正式手配を確認する'));
      lead.textContent = label + ' →';
      lead.onclick = () => openSheet(next, lead);
    }
  }
  $('topics').innerHTML=ids.map(id=>{
    const [tag,sub,due]=info(id);
    return '<button class="topic '+(due?'due':'')+'" data-topic="'+id+'"><span class="icon" aria-hidden="true"><svg viewBox="0 0 24 24">'+drawings[id]+'</svg></span><span><b>'+titles[id]+'</b><span class="meta">'+sub+'</span></span><span class="status">'+tag+'</span><span class="chev" aria-hidden="true"></span></button>';
  }).join('');
}
function message(msg) {clearTimeout(toastTimer);$('notice').textContent=msg;toastTimer=setTimeout(()=>$('notice').textContent='',3500);}
function save() {try{localStorage.setItem(key,JSON.stringify(state));return true;}catch{return false;}}
const action=(name,label)=>'<button type="button" class="primary" data-action="'+name+'">'+label+'</button>';
function fact(entries){return '<div class="fact"><dl>'+entries.map(([a,b])=>'<div><dt>'+a+'</dt><dd>'+b+'</dd></div>').join('')+'</dl></div>';}
function priceInput(name,label,value){return '<label class="label">'+label+'（円）<input class="input" type="number" inputmode="numeric" min="1" max="9999999" step="1" required name="'+name+'" value="'+value+'"></label>';}
function photoBody() {
  const p=state.photo;
  if (p.stage==='choose' && role==='couple') {
    return '<form data-form="choose"><fieldset><legend>どこまで撮影しますか？</legend>'+planNames.map((name,i)=>'<label class="choice"><input required type="radio" name="plan" value="'+i+'"><span><strong>'+name+'</strong><span class="minor">'+['式の入場から退場まで','式から披露宴のおひらきまで'][i]+'</span><span class="money">'+yen(p.prices[i])+'</span></span></label>').join('')+'</fieldset><button class="primary">この希望を伝える</button></form>';
  }
  if (p.stage==='choose') return '<form data-form="prices"><h3>おふたりに提示中の見積もり</h3>'+priceInput('first',planNames[0],p.prices[0])+priceInput('second',planNames[1],p.prices[1])+'<button class="primary">見積もりを更新する</button></form>';
  return fact([['おふたりの希望',planNames[p.choice]],['撮影料金',yen(p.prices[p.choice])],['予約',p.stage==='done'?'確定':'正式手配待ち']])+(p.stage==='book' && role==='planner'?action('book','正式予約を記録する'):'');
}
function flowerBody() {
  const f=state.flower;
  if(f.stage==='quote' && role==='planner')return '<form data-form="quote">'+fact([['手配先','庭の花店'],['依頼内容','白い季節の花・ゲスト卓5卓']])+priceInput('amount','花店の見積もり',f.amount)+'<button class="primary">おふたりに見積もりを共有</button></form>';
  if(f.stage==='quote')return fact([['依頼内容','白い季節の花・ゲスト卓5卓'],['次のご案内','金曜日'],['おふたりがすること','今はありません']]);
  return fact([['装花','白い季節の花・ゲスト卓5卓'],['合計',yen(f.amount)]])+(f.stage==='choose' && role==='couple'?action('approve','この見積もりでお願いする'):'')+(f.stage==='book' && role==='planner'?action('book','花店への正式発注を記録する'):'');
}
function detail() {
  $('sheet-role').textContent=role==='couple'?'おふたりの準備ノート':'プランナーの手配ノート';
  if(topic==='reset'){$('detail').innerHTML='<h2 id="detail-title">体験を最初に戻しますか？</h2><p>このブラウザで試した選択と手配履歴をリセットします。</p>'+action('reset','最初に戻す')+'<button class="secondary" data-action="close">そのまま続ける</button>';return;}
  let body, history;
  if(topic==='schedule'){
    body='<ol class="steps">'+[['11:00','ゲスト受付'],['11:30','ガーデン挙式'],['12:15','披露宴スタート'],['14:30','おひらき']].map(([t,n])=>'<li><time>'+t+'</time>'+n+'</li>').join('')+'</ol>';history=['打ち合わせで、おふたりと進行表を確定しました。'];
  }else{body=topic==='photo'?photoBody():flowerBody();history=state[topic].history;}
  $('detail').innerHTML='<h2 id="detail-title">'+titles[topic]+'</h2><p class="lead">'+info(topic)[1]+'</p>'+body+'<div class="split-note"><h3>これまでの記録</h3><ol class="hist" reversed>'+history.slice().reverse().map(h=>'<li>'+esc(h)+'</li>').join('')+'</ol></div>';
}
function openSheet(id,trigger){topic=id;lastTrigger=trigger;detail();$('sheet').showModal();$('sheet').scrollTop=0;$('close').focus();}
function record(stage,note){state[topic].stage=stage;state[topic].history.push(note);const saved=save();board();detail();$('sheet').scrollTop=0;$('close').focus();$('sheet-role').setAttribute('role','status');$('sheet-role').textContent=saved?'記録しました':'画面に反映しました · ブラウザ保存は利用できません';}
document.querySelector('.switch').addEventListener('click',e=>{const b=e.target.closest('[data-role]');if(b){role=b.dataset.role;board();}});
$('topics').addEventListener('click',e=>{const b=e.target.closest('[data-topic]');if(b)openSheet(b.dataset.topic,b);});
$('restart').onclick=e=>openSheet('reset',e.currentTarget);
$('close').onclick=()=>$('sheet').close();
$('sheet').addEventListener('click',e=>{if(e.target===$('sheet')){const r=$('sheet').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('sheet').close();}});
$('sheet').addEventListener('close',()=>{const back=document.querySelector('[data-topic="'+topic+'"]')||lastTrigger;topic=null;back?.focus();});
$('detail').addEventListener('submit',e=>{
  e.preventDefault();const f=e.target,data=new FormData(f);
  if(f.dataset.form==='choose'){const i=Number(data.get('plan'));state.photo.choice=i;record('book','おふたりが「'+planNames[i]+'」を希望しました。');}
  if(f.dataset.form==='quote'){state.flower.amount=Number(data.get('amount'));record('choose','プランナーが装花の見積もり（'+yen(state.flower.amount)+'）を共有しました。');}
  if(f.dataset.form==='prices'){state.photo.prices=[Number(data.get('first')),Number(data.get('second'))];record('choose','プランナーが撮影料金を更新しました（'+state.photo.prices.map(yen).join('／')+'）。');}
});
$('detail').addEventListener('click',e=>{
  const name=e.target.closest('[data-action]')?.dataset.action;
  if(name==='close')$('sheet').close();
  if(name==='approve')record('book','おふたりが装花の見積もりを承認しました。');
  if(name==='book')record('done',topic==='photo'?'プランナーが撮影の正式予約を記録しました。':'プランナーが花店への正式発注を記録しました。');
  if(name==='reset'){state=initial();const saved=save();role='couple';board();$('sheet').close();message(saved?'体験を最初に戻しました':'この画面の体験を最初に戻しました');}
});
window.addEventListener('storage',e=>{if(e.key===key){state=read();board();if(topic)detail();}});
board();
