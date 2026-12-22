const buttons=[...document.querySelectorAll('.choices button')];
const items=[
['後輪の空気が抜ける','後ろのタイヤの空気がすぐ抜けます。','4,500'],
['チェーンが外れた','チェーンが外れました。'],
['前輪の空気が抜ける','前のタイヤの空気がすぐ抜けます。','3,800'],
['原因がわからない','どこが悪いかわかりません。一度見てもらえますか。']
];
function select(i){
 buttons.forEach((el,n)=>el.setAttribute('aria-pressed',String(n===i)));
 document.querySelectorAll('.mark').forEach((el,n)=>el.classList.toggle('on',i===n));
 const [sym,memo,cost]=items[i];
 document.querySelector('#sym').textContent=sym;
 document.querySelector('#memo').textContent=memo;
 document.querySelector('#quote').innerHTML=cost?'<div>パンク1か所 <b>2,200円</b></div><div>チューブ交換 <b>'+cost+'円</b></div>':i===1?'<div>交換なしの調整 <b>1,800円</b></div>':'現地でお見積もり';
 document.querySelector('#terms').textContent=cost?'交換の場合は部品代込み。パンク修理代は重ねていただきません。穴が複数あれば現地でお見積もりします。':i===1?'交換が必要な場合は、作業前にご相談します。':'気づいたことだけお伝えください。お見積もりだけなら出張費も含めて無料です。';
}
buttons.forEach((el,i)=>el.onclick=()=>select(i));
select(0);
document.querySelectorAll('.mark').forEach((el,i)=>{el.style.cursor='pointer';el.onclick=()=>select(i)});
