'use strict';
const members = [
  { name:'佐藤 優希', kana:'さとう ゆうき', call:'サトウ・ユウキ', id:'PC-1042', birth:'1996年3月12日' },
  { name:'佐藤 祐樹', kana:'さとう ゆうき', call:'サトウ・ユウキ', id:'PC-1186', birth:'1993年9月18日' },
  { name:'高橋 美咲', kana:'たかはし みさき', call:'タカハシ・ミサキ', id:'PC-1231', birth:'1998年4月7日' },
  { name:'小川 直人', kana:'おがわ なおと', call:'オガワ・ナオト', id:'PC-1305', birth:'1991年11月2日' }
];
const scenes = [
  { time:'07:00', guests:[1,0], opening:'サトウ・ユウキです。今日は会員証を忘れてしまって。', named:true, card:false },
  { time:'07:25', guests:[2,3], opening:'さっき会員証をかざしました。もう受付できていますか？', card:true },
  { time:'08:10', guests:[3,2], opening:'久しぶりなんですけど、今日からまた利用できますか？', card:true }
];
const actions = {
  admit:'入館を登録しました', existing:'受付済みであることをお伝えしました', staff:'担当者へ引き継ぎました'
};
const $ = id => document.getElementById(id);
const buttons = selector => Array.from(document.querySelectorAll(selector));
const visits = [0,0,0];
let sceneIndex, guest, selected, asked, attempts, openedOther;
const tabList = [$('trainingTab'), $('customTab')];
function setTab(tab) {
  for (const button of tabList) {
    const active = button === tab;
    button.setAttribute('aria-selected', String(active));
    button.tabIndex = active ? 0 : -1;
    $(button.getAttribute('aria-controls')).hidden = !active;
  }
}
for (const tab of tabList) {
  tab.onclick = () => setTab(tab);
  tab.onkeydown = event => {
    if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === 'Home' ? tabList[0] : event.key === 'End' ? tabList[1] : tabList.find(item => item !== tab);
    setTab(next);
    next.focus();
  };
}
function showScreen(id,focus=true) {
  for (const key of ['lookup','record','review']) $(key).hidden = key !== id;
  if (focus) $(id).querySelector('h2').focus();
}
function start(index,focus=true) {
  sceneIndex = index;
  const scene = scenes[index];
  guest = members[scene.guests[visits[index]++ % scene.guests.length]];
  selected = null;
  asked = new Set();
  attempts = new Set();
  openedOther = false;
  $('arrival').textContent = scene.time + ' 来館';
  $('opening').textContent = '「' + scene.opening.replace(/。(?=.)/, '。\n') + '」';
  $('talk').replaceChildren();
  $('questions').hidden = false;
  for (const button of buttons('[data-ask]')) button.disabled = false;
  $('scene').value = String(index);
  $('query').value = '';
  $('notice').hidden = true;
  document.querySelector('.guide').open = false;
  renderMembers();
  showScreen('lookup',false);
  resume.hidden = true;
  if (focus) opening.focus();
}
function normalize(value) {
  return value.normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0)-96)).replace(/[\s・-]/g,'');
}
function renderMembers() {
  const query = normalize($('query').value);
  const matches = members.filter(m => [m.name,m.kana,m.id].some(s => normalize(s).includes(query)));
  $('listLabel').textContent = query ? '検索結果' : '会員一覧';
  $('count').textContent = matches.length + '件';
  const list = $('members');
  list.replaceChildren();
  for (const m of matches) {
    const row = document.createElement('button');
    row.className = 'member';
    row.innerHTML = '<span><small></small><strong></strong></span><span class="id"></span>';
    row.querySelector('small').textContent = m.kana;
    row.querySelector('strong').textContent = m.name;
    row.querySelector('.id').textContent = m.id;
    row.onclick = () => openRecord(m);
    list.append(row);
  }
  if (!matches.length) list.textContent = '該当する会員がいません。名字や会員番号の一部でも検索できます。';
}
function ask(button) {
  const key = button.dataset.ask;
  if (asked.has(key)) return;
  asked.add(key);
  const answers = {name:guest.call+'です。', birth:guest.birth+'です。', card:scenes[sceneIndex].card ? 'はい、こちらです。会員番号は '+guest.id+' です。' : 'すみません、今日は持っていません。'};
  const entry = document.createElement('p');
  const question = document.createElement('small');
  const response = document.createElement('span');
  question.textContent = button.textContent;
  response.textContent = '「'+answers[key]+'」';
  entry.append(question,response);
  $('talk').append(entry);
  button.disabled = true;
  resume.hidden = false;
  $('notice').hidden = true;
}
function statusOf(person) {
  return {
    plan:person === guest && sceneIndex === 2 ? '休会中' : '利用中',
    checkTime:person === guest && sceneIndex === 1 ? '07:18' : null
  };
}
function fields(element, pairs) {
  element.replaceChildren();
  for (const [label,value] of pairs) {
    const row = document.createElement('div'), term = document.createElement('dt'), detail = document.createElement('dd');
    term.textContent = label;
    detail.textContent = value;
    row.append(term,detail);
    element.append(row);
  }
}
function openRecord(person) {
  selected = person;
  if (person !== guest) openedOther = true;
  $('personName').textContent = person.name;
  $('personKana').textContent = person.kana;
  const status = statusOf(person);
  fields($('recordFields'),[['会員番号',person.id],['生年月日',person.birth],['会員の状態',status.plan],['本日の受付',status.checkTime ? status.checkTime+' 受付済み' : '未受付']]);
  $('notice').hidden = true;
  showScreen('record');
}
function coach(reason, message) {
  attempts.add(reason);
  $('notice').textContent = message;
  $('notice').hidden = false;
  $('notice').scrollIntoView({block:'nearest'});
}
function decide(action) {
  const scene = scenes[sceneIndex];
  const cardSeen = scene.card && asked.has('card');
  const birthSeen = (scene.named || asked.has('name')) && asked.has('birth');
  if (!cardSeen && !birthSeen) return coach('identity','まだこの会員の記録と照合できる情報がそろっていません。来館者に声をかけてみましょう。');
  if (selected !== guest) return coach('mismatch','伺った情報と、開いている会員情報が一致しません。会員一覧から別の候補を確認してください。');
  const expected = ['admit','existing','staff'][sceneIndex];
  if (action !== expected) {
    const advice = {
      admit: '会員は利用中で、今日の受付記録はまだありません。今の状態に合う対応を選んでください。',
      existing: '本日の受付欄に時刻が残っています。もう一度登録する必要があるか、確認してください。',
      staff: 'この会員は休会中です。手引きで、利用再開の相談を誰が受けるか確認できます。'
    };
    return coach('procedure',advice[expected]);
  }
  const identity = cardSeen ? '会員証の '+guest.id+' と会員情報が一致' : '伺ったお名前と '+guest.birth+' が一致';
  const observations = ['利用中・本日は未受付','07:18 に受付済み','休会中・本日は未受付'];
  const tips = [
    '同じ読みの会員が2人います。会員証がないときは、もう一つの情報を聞くことで取り違えを防げます。',
    'すでに受付時刻が記録されています。お客様には「7時18分に受付できています」と、その場で案内できます。',
    '本人を確認できても、休会中は入館の登録を保留します。「利用再開について、担当者がご案内します」とお伝えできます。'
  ];
  $('outcome').textContent = actions[action];
  $('reflection').textContent = tips[sceneIndex];
  const review = [['照合した会員',guest.name],['本人確認の根拠',identity],['対応を決めた記録',observations[sceneIndex]]];
  if (attempts.has('procedure')) review.push(['今回の見直し','会員の状態と受付記録をもとに対応を変更']);
  else if (openedOther) review.push(['今回の見直し','別の候補を開いたあと、本人の記録を選択']);
  else if (attempts.has('identity')) review.push(['今回の見直し','来館者に追加で伺ってから本人を確認']);
  fields($('reviewFields'),review);
  $('questions').hidden = true;
  $('next').textContent = sceneIndex === 2 ? '最初の場面へ' : '次の場面へ';
  showScreen('review');
}
$('query').oninput = renderMembers;
$('back').onclick = () => {
  showScreen('lookup',false);
  const row = buttons('.member').find(item => item.querySelector('.id').textContent === selected.id);
  (row || $('query')).focus();
};
for (const button of buttons('[data-ask]')) button.onclick = () => ask(button);
for (const button of buttons('[data-action]')) button.onclick = () => decide(button.dataset.action);
$('scene').onchange = event => start(Number(event.target.value),false);
$('retry').onclick = () => start(sceneIndex);
$('next').onclick = () => start((sceneIndex+1)%scenes.length);
$('speak').onclick = () => {
  const available = document.querySelector('#questions button:enabled');
  (available || $('opening')).focus();
  $('resume').hidden = false;
};
$('resume').onclick = () => {
  const screen = $('lookup').hidden ? 'record' : 'lookup';
  $(screen).querySelector('h2').focus();
};
start(0,false);