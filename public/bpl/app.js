'use strict';
let D,B,Matrix,Routing,Jackets,JacketColors,Standings,Nameplates;const main=document.querySelector('main'),dialog=document.querySelector('#match-dialog'),matrixDialog=document.querySelector('#matrix-dialog');
const state={};
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>v===null||v===undefined?'—':Number(v).toLocaleString('ja-JP');
const seasonLabel=n=>Number(n)===0?'ZERO':`S${n}`;
const stages={regular:'レギュラー',quarter:'クォーターファイナル',semi:'セミファイナル',final:'ファイナル'};
const player=id=>D.players.find(p=>p.id===id);const team=id=>D.teams[id]||{name:id,short:id,color:'#9faec1'};
const viewIcons={
 s6:'<circle cx="12" cy="12" r="9"/><path d="m10 7 7 5-7 5Z"/>',
 seasons:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18M7 15h3M14 15h3M7 18h3"/>',
 teams:'<path d="M4 22V3m0 1c6-5 10 5 16 0v11c-6 5-10-5-16 0"/>',
 players:'<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
 versus:'<path d="m3 3 5 1 11 11-4 4L4 8 3 3Zm18 0-5 1-4 4M9 15l-4 4M14 20l6-6M4 14l6 6m7-3 4 4m-14-4-4 4"/>',
 about:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>',
 all:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>'
};
function viewIcon(key,cls=''){return `<svg class="view-icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${viewIcons[key]||viewIcons.all}</svg>`}
const viewConfig={s6:['S6','観戦ガイド'],seasons:['シーズン','大会ごとの記録'],teams:['チーム','所属からたどる'],players:['選手','個人の戦績'],versus:['直接対決','相手との成績'],about:['記録について','出典・集計方法']};
function setupNavigation(){document.querySelectorAll('nav a').forEach(a=>{const key=a.hash.slice(1),[label]=viewConfig[key];a.dataset.view=key;a.innerHTML=viewIcon(key)+`<span class="nav-copy"><b>${label}</b></span>`;});}
const teamVars=id=>{const t=team(id);return `--team:${t.color};--team-text:${t.textColor||t.color};--team-rgb:${t.rgb||'150,160,180'};--team-art:none`};
const teamName=(id,season)=>Number(season)===6?(team(id).currentName||team(id).name):team(id).name;
function logo(id,season,cls=''){return Nameplates.nameplateMarkup(teamName(id,season),cls,teamVars(id))}
function portrait(id,cls=''){
 const src=B.players[id]?.illustration;
 if(typeof src==='string'&&/^\/bpl\/portraits\/[a-z0-9-]+\.webp$/.test(src))return `<span class="portrait illustrated-portrait ${cls}" aria-hidden="true"><img src="${esc(src)}" alt="" width="512" height="512" loading="${cls.includes('hero-portrait')?'eager':'lazy'}" decoding="async"></span>`;
 return `<span class="portrait player-symbol ${cls}" aria-hidden="true">${viewIcon('players')}</span>`;
}
function playerIdentity(id){const p=player(id),h=p.history.at(-1),b=B.players[id]||{};return `<div class="vs-identity">${portrait(id)}<div class="name">${plink(id)}</div>${logo(h.team,h.season)}</div>`}
const phref=id=>'#player/'+encodeURIComponent(id);const plink=id=>`<a href="${phref(id)}">${esc(id)}</a>`;
const external=(url,text,cls='button')=>url?`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer" class="${cls}">${text}</a>`:'';
const opt=(v,t,sel)=>`<option value="${esc(v)}" ${String(v)===String(sel)?'selected':''}>${esc(t)}</option>`;
const seasonOpts=(v,include6=false)=>opt('all','全シーズン',v)+[0,2,4,5,...(include6?[6]:[])].map(n=>opt(n,seasonLabel(n),v)).join('');
const teamOpts=(v,season='all')=>opt('all','全チーム',v)+Standings.seasonTeamIds(D,season).map(id=>opt(id,teamName(id,season),v)).join('');
const selectedMatches=(season='all')=>D.matches.filter(m=>season==='all'||m.season===Number(season));
const involved=(m,id)=>m.battles.some(b=>b.players.some(ps=>ps.includes(id)));
function stats(id,season='all'){
 const ms=selectedMatches(season).filter(m=>involved(m,id));let wins=0,losses=0,draws=0,tagSongs=0,firsts=0,tagBattles=0,singleBattles=0,tagPoints=0,ownW=0,ownN=0,ownDecided=0,awayW=0,awayN=0,awayDecided=0;const outcomes=[];
 for(const m of ms)for(const b of m.battles){const side=b.players.findIndex(ps=>ps.includes(id));if(side<0)continue;if(b.type==='tag'){tagBattles++;for(const s of b.songs){const p=s.individual.find(v=>v.player===id);if(p){tagSongs++;if(p.rank===1)firsts++}tagPoints+=s.points[side]||0;}}else{singleBattles++;for(const s of b.songs){const x=s.scores[side],y=s.scores[1-side];if(x===null||y===null)continue;const result=x>y?'w':x<y?'l':'d';outcomes.push({result,m,s});if(result==='w')wins++;else if(result==='l')losses++;else draws++;if(s.pick===side){ownN++;if(result!=='d')ownDecided++;if(result==='w')ownW++;}else if(s.pick===1-side){awayN++;if(result!=='d')awayDecided++;if(result==='w')awayW++;}}}}
 const songs=wins+losses+draws;return{matches:ms.length,ms,wins,losses,draws,songs,rate:wins+losses?Math.round(wins/(wins+losses)*100):null,tagSongs,firsts,tagBattles,singleBattles,tagPoints,ownW,ownN,ownDecided,awayW,awayN,awayDecided,outcomes};
}
function bar(w,d,l){const n=w+d+l;return `<div class="bar" role="img" aria-label="${w}勝 ${d}分 ${l}敗"><i class="w" style="width:${n?w/n*100:0}%"></i><i class="d" style="width:${n?d/n*100:0}%"></i><i class="l" style="width:${n?l/n*100:0}%"></i></div>`;}

const categoryDescriptions={CLASSIC:'DDR(1st)〜DDR X3 VS 2ndMIXの追加楽曲',WHITE:'DDR(2013)〜DDR Aの追加楽曲',GOLD:'DDR A20以降の追加楽曲（収録範囲はシーズン別）',STANDARD:'同難易度帯で比較的平易な譜面',TRICKY:'BPM変化など強い特徴のある譜面',POPULAR:'SNSで話題の人気楽曲',指定曲:'KONAMI指定の楽曲'};
function categoryIcon(key){const paths={CLASSIC:'<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 10h16M10 4v16"/>',WHITE:'<path d="m12 3 9 9-9 9-9-9Z"/>',GOLD:'<path d="m12 3 9 9-9 9-9-9Z"/><path d="m12 7 5 5-5 5-5-5Z"/>',STANDARD:'<path d="M3 6h18M3 12h18M3 18h18"/>',TRICKY:'<path d="m3 17 5-10 5 10 5-10 3 5"/>',POPULAR:'<path d="m12 3 2.8 5.8 6.2.9-4.5 4.4 1 6.2-5.5-2.9-5.5 2.9 1-6.2L3 9.7l6.2-.9Z"/>',指定曲:'<circle cx="12" cy="12" r="8"/><path d="m8 12 3 3 5-6"/>'};return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[key]||paths['指定曲']}</svg>`;}
function categoryBadge(b,compact=false){const keys=(b.theme||'').replace('KONAMI指定','指定曲').split(/\s+/).filter(Boolean);return `<span class="category-badges ${compact?'compact':''}" aria-label="カテゴリー ${esc(b.theme||'未確認')}">${keys.length?keys.map(key=>`<span class="category-chip category-${key.toLowerCase()}" title="${esc(categoryDescriptions[key]||key)}">${categoryIcon(key)}<span>${esc(key)}</span></span>`).join(''):'<span class="category-chip">未確認</span>'}</span>`;}
function jacket(song,cls=''){return Jackets?.jacketMarkup(song.name,JacketColors,cls)||`<span class="music-jacket music-symbol ${cls}" aria-hidden="true">♪</span>`}
function songHeading(song){return `<div class="song-heading">${jacket(song)}<div class="song-heading-copy"><div class="song-title"><strong>${esc(song.name)}</strong><small>${esc(song.difficulty)}</small></div></div></div>`;}

// Round points are official match points, never EX SCORE or individual Duo ranks.
// ZERO supplies round totals directly; later seasons supply points per song.
function roundPoints(b){
 return [0,1].map(side=>{
  if(b.points!==undefined&&b.points!==null)return Number.isFinite(b.points[side])&&b.points[side]>=0?b.points[side]:null;
  if(!b.songs?.length||b.songs.some(s=>!Number.isFinite(s.points?.[side])||s.points[side]<0))return null;
  return b.songs.reduce((total,s)=>total+s.points[side],0);
 });
}
function matchRoundPoints(m,b){const points=roundPoints(b);return `<span class="round-points">${m.teams.map((id,side)=>`<span class="round-point" data-team="${esc(id)}" data-side="${side}" style="${teamVars(id)}" aria-label="第${b.number}ラウンド ${esc(teamName(id,m.season))} ${points[side]===null?'未確認':points[side]+' pt'}">${resultNumber(points[side])}</span>`).join('')}</span>`}
function roundPointSummary(m){return m.battles.map(b=>{const points=roundPoints(b);return `第${b.number}ラウンド：`+m.teams.map((id,side)=>`${teamName(id,m.season)} ${points[side]===null?'未確認':points[side]+' pt'}`).join('、')}).concat(m.teams.flatMap((id,side)=>m.adjustment?.[side]?[`総得点に含むアドバンテージ：${teamName(id,m.season)} +${m.adjustment[side]} pt`]:[])).join('。')}
function matchCard(m){const count=m.battles.reduce((n,b)=>n+b.songs.length,0);return `<article class="match-card" data-match="${m.id}" aria-describedby="round-summary-${m.id}"><button type="button" class="match-overview" data-match="${m.id}" aria-describedby="round-summary-${m.id}" aria-label="${esc(`${seasonLabel(m.season)} ${m.label} ${teamName(m.teams[0],m.season)} ${m.points[0]}対${m.points[1]} ${teamName(m.teams[1],m.season)} 試合詳細`)}"><span id="round-summary-${m.id}" hidden>${esc(roundPointSummary(m))}</span><div class="match-meta">${seasonLogo(m.season,'match-season-logo')}<b>${seasonLabel(m.season)} · ${stages[m.stage]} ${m.stage==='final'?'':esc(m.label)}</b><span>${(m.date||'').replaceAll('-','.')}</span></div>${m.teams.map((t,i)=>`<div class="team-row ${m.points[i]>m.points[1-i]?'win':''}" style="${teamVars(t)}">${logo(t,m.season,'match-logo')}<i class="team-dot" style="--team:${team(t).color}"></i><span class="team-name nameplate-sr-only">${esc(teamName(t,m.season))}</span><span class="result-symbol">${m.points[i]>m.points[1-i]?'W':m.points[i]===m.points[1-i]?'D':'L'}</span><strong class="score">${m.points[i]}</strong></div>`).join('')}</button><div class="match-battles"><div class="round-points-heading"><span>ラウンド獲得点 <small>（pt）</small></span><span class="round-points">${m.teams.map((id,side)=>`<span class="round-team-label" data-team="${esc(id)}" data-side="${side}" style="${teamVars(id)}">${esc(team(id).short)}</span>`).join('')}</span></div>${m.battles.map(b=>`<button type="button" class="match-battle-row" data-match="${m.id}" data-round="${b.number}" aria-label="第${b.number}ラウンド ${b.type==='tag'?'Duo':'Single'} ${esc(b.theme)}の詳細。${esc(roundPointSummary({...m,battles:[b],adjustment:null}))}"><span class="match-battle-content"><span class="battle-number">${b.number}<small>${b.type==='tag'?'Duo':'Single'}</small></span>${categoryBadge(b,true)}<span class="match-jackets">${b.songs.map(song=>jacket(song,'mini-jacket')).join('')}</span></span>${matchRoundPoints(m,b)}</button>`).join('')}</div>${m.adjustment?.some(x=>x)?`<div class="match-adjustment"><span>総得点にはアドバンテージを含む</span>${m.teams.map((id,side)=>m.adjustment[side]?`<span>${esc(team(id).short)} +${m.adjustment[side]} pt</span>`:'').join('')}</div>`:''}<button type="button" class="hint" data-match="${m.id}"><span>${m.battles.length}対戦${count?` / ${count}楽曲`:' / 対戦単位の記録'}</span><span>詳細を見る</span></button></article>`}

function seasonPage(){
 Object.assign(state,Standings.normalizeSeasonFilters(D,state));
 const ms=selectedMatches(state.season).filter(m=>(state.team==='all'||m.teams.includes(state.team))&&(state.stage==='all'||m.stage===state.stage));
 main.innerHTML=`<div class="intro"><div><h1 class="page-heading">${viewIcon('seasons')}シーズン</h1></div><div class="intro-stats"><div class="intro-stat"><strong>${D.matches.length}</strong><span>収録試合</span></div><div class="intro-stat"><strong>${D.players.filter(p=>p.history.some(h=>h.season<6)).length}</strong><span>過去出場・登録選手</span></div><div class="intro-stat"><strong>${D.matches.reduce((n,m)=>n+m.battles.reduce((v,b)=>v+b.songs.length,0),0)}</strong><span>楽曲別結果</span></div></div></div>${seasonRail(state.season)}
 ${seasonResults(state.season)}
 <section id="season-matches"><div class="section-head"><h2>${state.season==='all'?'全試合':seasonLabel(state.season)+'の対戦カード'}</h2><span class="muted" style="font-size:12px">新しい配信順</span></div>
 <div class="selector-heading team-selector-heading">${viewIcon('teams')}<h3>対戦カードをチームで絞る</h3><a href="#teams">チーム一覧</a></div>
 <p class="small-note filter-scope">この下の対戦カードだけを絞り込みます。上の順位・成績はシーズン全体です。</p>${seasonTeamFilters()}
 <div class="toolbar"><div><label for="team-filter">チーム</label><select id="team-filter" style="${state.team!=='all'?teamVars(state.team):''}">${teamOpts(state.team,state.season)}</select></div><div><label for="stage-filter">ステージ</label><select id="stage-filter">${opt('all','全ステージ',state.stage)+Object.entries(stages).map(([v,t])=>{const available=selectedMatches(state.season).some(m=>m.stage===v);return `<option value="${v}" ${v===state.stage?'selected':''} ${available?'':'disabled'}>${t}${available?'':'（開催なし）'}</option>`}).join('')}</select></div><span class="view-count" aria-live="polite">${ms.length} 試合</span></div><div class="match-list">${[...ms].reverse().map(matchCard).join('')||'<p class="empty">該当する試合はありません。条件を変更してください。</p>'}</div></section>
 <p class="season-note">DDRの本リーグ初開催はS2。S1・S3のDDR部門は未開催。ZEROはエキシビションとして別集計。 <a href="#about" style="color:var(--cyan)">集計方法</a></p>`;
 bindSeasonRail();
 const filterTeam=(value,focus)=>{state.team=value;seasonPage();commitRouteState();document.querySelector(focus)?.focus({preventScroll:true})};
 document.querySelectorAll('[data-team-filter]').forEach(button=>button.onclick=()=>{if(!button.disabled)filterTeam(button.dataset.teamFilter,`[data-team-filter="${button.dataset.teamFilter}"]`)});
 document.querySelector('#team-filter').onchange=e=>filterTeam(e.target.value,'#team-filter');document.querySelector('#stage-filter').onchange=e=>{state.stage=e.target.value;seasonPage();commitRouteState();document.querySelector('#stage-filter').focus({preventScroll:true})};bindMatches();
}
function playerCard(p){const last=p.history.at(-1),s=stats(p.id),b=B.players[p.id]||{};return `<a class="player-card branded-player" href="${phref(p.id)}" style="${teamVars(last.team)}"><div class="player-visual"><div class="player-visual-art"></div>${portrait(p.id)}${logo(last.team,last.season)}<span class="player-season">${seasonLogo(last.season)}<span>所属</span></span></div><div class="player-copy"><p class="player-catch">${esc(b.catchphrase||'')}</p><div class="player-top"><div><h2>${esc(p.name)}</h2><div class="reading">${esc(p.reading||b.reading||'')}</div></div></div><div class="affiliation">${esc(teamName(last.team,last.season))}</div>${bar(s.wins,s.draws,s.losses)}<div class="muted" style="font-size:12px">シングル ${s.wins}勝 ${s.draws}分 ${s.losses}敗${s.songs===0?' · 楽曲記録なし':''}</div><div class="card-metrics"><div><strong>${s.matches}</strong><small>出場試合</small></div><div><strong>${s.rate===null?'—':s.rate+'%'}</strong><small>シングル勝率</small></div><div><strong>${s.firsts}<span style="font-size:14px;color:var(--muted)">/${s.tagSongs}</span></strong><small>タッグ1位 / 楽曲</small></div></div></div></a>`}
function playersPage(){
 main.innerHTML=`<div class="intro"><div><h1 class="page-heading">${viewIcon('players')}選手</h1></div></div><div class="toolbar"><div><label for="player-search">選手名・読み方</label><input id="player-search" type="search" placeholder="O4MA.、かなめ…" value="${esc(state.query)}"></div><div><label for="player-season">登録シーズン</label><select id="player-season">${seasonOpts(state.playerSeason,true)}</select></div><div><label for="player-team">所属チーム</label><select id="player-team">${teamOpts(state.playerTeam)}</select></div><div><label for="player-sort">並び順</label><select id="player-sort">${opt('matches','出場試合数',state.sort)+opt('wins','シングル勝利数',state.sort)+opt('firsts','タッグ1位回数',state.sort)+opt('name','選手名',state.sort)}</select></div><span class="view-count" id="player-count" aria-live="polite"></span></div><p class="small-note" style="margin:0 0 20px">数値は通算成績。勝率はシングルの楽曲単位（勝ち ÷（勝ち＋負け）、引分は母数から除外）。ZEROは楽曲別集計の対象外です。</p><div class="players-grid" id="player-grid"></div>`;
 const update=()=>{let ps=D.players.filter(p=>(p.name+' '+(p.reading||'')).toLowerCase().includes(state.query.toLowerCase())&&p.history.some(h=>(state.playerSeason==='all'||h.season===Number(state.playerSeason))&&(state.playerTeam==='all'||h.team===state.playerTeam)));ps.sort((a,b)=>state.sort==='name'?a.name.localeCompare(b.name):stats(b.id)[state.sort]-stats(a.id)[state.sort]||a.name.localeCompare(b.name));document.querySelector('#player-count').textContent=ps.length+' 選手';document.querySelector('#player-grid').innerHTML=ps.map(playerCard).join('')||'<p class="empty">条件に合う選手がいません。</p>'};
 document.querySelector('#player-search').oninput=e=>{state.query=e.target.value;update();commitRouteState()};for(const [id,key] of [['player-season','playerSeason'],['player-team','playerTeam'],['player-sort','sort']])document.getElementById(id).onchange=e=>{state[key]=e.target.value;update();commitRouteState()};update();
}
function playerPage(id){const p=player(id);if(!p){main.innerHTML='<p class="empty">選手が見つかりません。<a href="#players">選手一覧へ</a></p>';return}const s=stats(id),last=p.history.at(-1);const opponents={};for(const other of D.players){if(other.id===id)continue;const rows=headToHead(id,other.id).rows;if(!rows.length)continue;const tally=duelTally(rows);opponents[other.id]={...tally,single:rows.filter(r=>r.b.type==='single').length,duo:rows.filter(r=>r.b.type==='tag').length};}
 main.innerHTML=`<a class="crumb" href="#players">選手一覧 / ${esc(p.name)}</a><section class="player-hero official-player-hero" style="${teamVars(last.team)}"><div class="hero-art"></div>${portrait(id,'hero-portrait')}<div class="hero-copy"><p class="hero-catch">${esc(B.players[id]?.catchphrase||'')}</p><h1>${esc(p.name)}</h1><p class="muted">${esc(p.reading||'')}</p><p class="affiliation">${seasonLabel(last.season)} · <a href="#team/${last.team}" class="team-name-link">${logo(last.team,last.season)}</a></p></div><div class="hero-links">${external(last.source,'公式プロフィール・所属')}${external(B.players[id]?.social,'選手公式X')}</div></section><div class="metric-grid"><div class="metric"><strong>${s.matches}</strong><span>通算出場試合（ZERO含む）</span></div><div class="metric"><strong>${s.wins}<small style="font-size:16px">勝</small> ${s.losses}<small style="font-size:16px">敗</small></strong><span>シングル ${s.draws}分 / ${s.songs}楽曲</span></div><div class="metric"><strong>${s.rate===null?'—':s.rate+'%'}</strong><span>シングル楽曲勝率</span></div><div class="metric"><strong>${s.firsts} / ${s.tagSongs}</strong><span>タッグ1位回数 / 楽曲数</span></div></div><div class="split"><section class="panel"><h2>シーズン別成績</h2>${p.history.map(h=>{const x=stats(id,h.season);return `<div class="timeline-row"><div class="season-id">${seasonLogo(h.season,'timeline-season-logo')}<span>${seasonLabel(h.season)}</span></div><div><a href="#team/${h.team}" class="history-team">${logo(h.team,h.season)}</a>${h.season===6?'<div class="details">ドラフト指名 · 開幕前</div>':`<div class="details">${x.matches}試合出場${h.season===0?' · 対戦単位の記録':` · シングル ${x.wins}勝 ${x.draws}分 ${x.losses}敗`}</div>${h.season===0?'':bar(x.wins,x.draws,x.losses)+`<div class="details">タッグ1位 ${x.firsts} / ${x.tagSongs}楽曲</div>`}`}</div></div>`}).join('')}<p class="small-note">S4レギュラーはタッグ戦のみ。出場機会と試合形式の違いを含むため、勝率だけでシーズン間の強さは比較できません。</p></section><section><div class="panel"><h3>自選と相手選曲</h3><div class="card-metrics"><div><strong>${s.ownDecided?Math.round(s.ownW/s.ownDecided*100)+'%':'—'}</strong><small>自選 ${s.ownW}勝 / ${s.ownN}曲</small></div><div><strong>${s.awayDecided?Math.round(s.awayW/s.awayDecided*100)+'%':'—'}</strong><small>相手選曲 ${s.awayW}勝 / ${s.awayN}曲</small></div></div><p class="small-note">シングルのみ。勝率は勝ち ÷（勝ち＋負け）。引分は母数から除外し、曲数には含みます。カード使用後の楽曲も元の選曲側に分類。KONAMI指定曲は含みません。</p></div><div class="panel"><h3>シングルの直近20楽曲</h3><div class="outcomes">${s.outcomes.slice(-20).map(x=>`<button class="outcome ${x.result}" data-match="${x.m.id}" title="${esc(x.s.name)}：${{w:'勝利',d:'引分',l:'敗北'}[x.result]}" aria-label="${esc(x.s.name)} ${x.result.toUpperCase()} 試合詳細" style="border:0">${x.result.toUpperCase()}</button>`).join('')||'<p class="muted">シングル楽曲記録なし</p>'}</div><p class="small-note">左から配信順。W 勝利 / D 引分 / L 敗北</p></div></section></div><p class="small-note">相手別成績はSingle・Duoで相手側に出場した選手とのEX SCORE比較。Duoのペア得点は直接対決ページで別表示します。</p><div class="section-head"><h2>相手別の直接対決（Single + Duo）</h2><a href="#versus/${encodeURIComponent(id)}">直接対決を比較</a></div><div class="table-wrap"><table><thead><tr><th>対戦相手</th><th>勝</th><th>分</th><th>敗</th><th>内訳</th><th>勝率</th></tr></thead><tbody>${Object.entries(opponents).sort((a,b)=>(b[1].w+b[1].d+b[1].l)-(a[1].w+a[1].d+a[1].l)).map(([other,o])=>`<tr><td><a href="#versus/${encodeURIComponent(id)}/${encodeURIComponent(other)}">${esc(other)}</a></td><td style="color:var(--accent)">${o.w}</td><td>${o.d}</td><td>${o.l}</td><td><small>Single ${o.single}曲<br>Duo ${o.duo}曲</small></td><td>${o.w+o.l?Math.round(o.w/(o.w+o.l)*100)+'%':'—'}</td></tr>`).join('')||'<tr><td colspan="6">楽曲単位の直接対決記録はありません。</td></tr>'}</tbody></table></div><div class="section-head"><h2>出場試合</h2><span class="muted">${s.matches}試合</span></div><div class="match-list">${[...s.ms].reverse().map(matchCard).join('')||'<p class="empty">過去のBPL出場記録はありません。</p>'}</div>`;bindMatches();
}
function headToHead(a,b,{season='all',format='all',partnerA='all',partnerB='all'}={}){
 const rows=[],zero=[];
 if(a===b)return {rows,zero};
 for(const m of selectedMatches(season))for(const battle of m.battles){
  if(format!=='all'&&battle.type!==format)continue;
  const side=battle.players.findIndex(ps=>ps.includes(a));
  if(side<0||!battle.players[1-side].includes(b))continue;
  if(format==='tag'&&((partnerA!=='all'&&!battle.players[side].includes(partnerA))||(partnerB!=='all'&&!battle.players[1-side].includes(partnerB))))continue;
  const record={m,b:battle,side};
  if(m.season===0){zero.push(record);continue;}
  for(const song of battle.songs){
   const scoreA=battle.type==='tag'?song.individual.find(p=>p.player===a)?.score:song.scores[side];
   const scoreB=battle.type==='tag'?song.individual.find(p=>p.player===b)?.score:song.scores[1-side];
   if(!Number.isFinite(scoreA)||!Number.isFinite(scoreB))continue;
   rows.push({...record,song,scoreA,scoreB,pointA:song.points[side],pointB:song.points[1-side]});
  }
 }
 return {rows,zero};
}
function duelTally(rows,pair=false){let w=0,d=0,l=0;for(const r of rows){const a=pair?r.pointA:r.scoreA,b=pair?r.pointB:r.scoreB;if(a>b)w++;else if(a<b)l++;else d++;}return{w,d,l,n:rows.length};}
function versusPage(){
 const opts=sel=>D.players.slice().sort((a,b)=>a.name.localeCompare(b.name)).map(p=>opt(p.id,p.name,sel)).join('');
 main.innerHTML=`<h1 class="page-heading">${viewIcon('versus')}直接対決</h1><div class="form-rows"><div class="field"><label for="vs-a">選手 A</label><select id="vs-a">${opts(state.a)}</select></div><span class="versus-label">VS</span><div class="field"><label for="vs-b">選手 B</label><select id="vs-b">${opts(state.b)}</select></div></div><div class="toolbar"><div><label for="vs-format">対戦形式</label><select id="vs-format">${opt('all','すべて（Single + Duo）',state.vsFormat)+opt('single','Single のみ',state.vsFormat)+opt('tag','Duo × Duo のみ',state.vsFormat)}</select></div><div><label for="vs-season">対象シーズン</label><select id="vs-season">${seasonOpts(state.vsSeason)}</select></div></div><div id="duo-partners" class="duo-partners" hidden><div class="field"><label for="vs-partner-a">選手 A のパートナー</label><select id="vs-partner-a"></select></div><div class="field"><label for="vs-partner-b">選手 B のパートナー</label><select id="vs-partner-b"></select></div><p class="small-note">両方を指定すると、そのペア同士の対戦だけに絞れます。</p></div><div id="vs-results" aria-live="polite"></div>`;
 function refreshPartners(){const available=headToHead(state.a,state.b,{season:state.vsSeason,format:'tag'});const records=[...available.rows,...available.zero];for(const [suffix,key,id] of [['a','partnerA',state.a],['b','partnerB',state.b]]){const ps=new Set();for(const r of records){const side=r.b.players.findIndex(p=>p.includes(id));for(const p of r.b.players[side])if(p!==id)ps.add(p);}if(!ps.has(state[key]))state[key]='all';document.getElementById('vs-partner-'+suffix).innerHTML=opt('all','指定なし（全パートナー）',state[key])+[...ps].sort().map(p=>opt(p,p,state[key])).join('');}document.getElementById('duo-partners').hidden=state.vsFormat!=='tag';}
 const update=()=>{
  refreshPartners();const host=document.querySelector('#vs-results');
  if(state.a===state.b){host.innerHTML='<p class="empty">異なる2選手を選んでください。</p>';return;}
  const {rows,zero}=headToHead(state.a,state.b,{season:state.vsSeason,format:state.vsFormat,partnerA:state.partnerA,partnerB:state.partnerB});
  const all=duelTally(rows),singles=rows.filter(r=>r.b.type==='single'),duos=rows.filter(r=>r.b.type==='tag'),single=duelTally(singles),duo=duelTally(duos),pairs=duelTally(duos,true);
  const label=state.vsFormat==='single'?'SINGLE':state.vsFormat==='tag'?'DUO':'SINGLE + DUO';
  host.innerHTML=`<div class="versus-board"><div>${playerIdentity(state.a)}<strong style="color:var(--accent)">${all.w}</strong><small>個人スコアで上回った曲</small></div><div class="middle">${label}<br>${rows.length}楽曲<br>${all.d}同点</div><div>${playerIdentity(state.b)}<strong>${all.l}</strong><small>個人スコアで上回った曲</small></div></div><p class="small-note">上の数字は選択した2人のEX SCORE比較です。Duoのペア勝敗は下に別集計。チームメイトとして同じ側で出場した記録は含みません。</p>${rows.length?bar(all.w,all.d,all.l):'<p class="empty">この条件の楽曲別直接対決はありません。ZEROの得点記録がある場合は下に別掲します。</p>'}<div class="duel-breakdown"><div class="panel"><h3>Single · 個人比較</h3><strong>${single.w}勝 ${single.d}分 ${single.l}敗</strong><small>${single.n}楽曲 / ${esc(state.a)}から見た成績</small></div><div class="panel"><h3>Duo · 個人比較</h3><strong>${duo.w}勝 ${duo.d}分 ${duo.l}敗</strong><small>${duo.n}楽曲 / ${esc(state.a)}から見た成績</small></div><div class="panel"><h3>Duo · ペア得点比較</h3><strong>${pairs.w}勝 ${pairs.d}分 ${pairs.l}敗</strong><small>${pairs.n}楽曲 / 選手A側のペア成績</small></div></div><div class="section-head"><h2>対戦した楽曲</h2><span class="muted" style="font-size:12px">EX SCORE / 新しい配信順</span></div>${rows.length?`<div class="table-wrap"><table class="duel-table"><thead><tr><th>シーズン・形式 / 楽曲</th><th>${esc(state.a)}</th><th>${esc(state.b)}</th><th>詳細</th></tr></thead><tbody>${[...rows].reverse().map(r=>`<tr data-duel-type="${r.b.type}"><td><span class="badge ${r.b.type==='tag'?'duo-badge':''}">${r.b.type==='tag'?'DUO × DUO':'SINGLE'}</span><small class="muted"> ${seasonLabel(r.m.season)} · ${esc(r.song.difficulty)}</small><div class="duel-song-heading">${jacket(r.song,'duel-jacket')}<div><div class="duel-song-name">${esc(r.song.name)}</div>${categoryBadge(r.b,true)}</div></div>${r.b.type==='tag'?`<div class="duel-lineups"><span>${r.b.players[r.side].map(plink).join(' ＋ ')}</span><small>vs</small><span>${r.b.players[1-r.side].map(plink).join(' ＋ ')}</span></div>`:''}</td>${duelScoreCell(r,0)}${duelScoreCell(r,1)}<td><button class="button" data-match="${r.m.id}">試合</button></td></tr>`).join('')}</tbody></table></div>`:''}${zero.length?`<div class="section-head"><h2>ZEROの対戦得点（別集計）</h2></div><div class="zero-duels">${zero.map(r=>`<div class="panel"><span class="badge">${r.b.type==='tag'?'DUO × DUO':'SINGLE'}</span> ${esc(r.m.label)} ${categoryBadge(r.b,true)}<div class="zero-duel-pairs"><span>${r.b.players[r.side].map(plink).join(' ＋ ')} <b>${r.b.points[r.side]} pt</b></span><small>vs</small><span>${r.b.players[1-r.side].map(plink).join(' ＋ ')} <b>${r.b.points[1-r.side]} pt</b></span></div><button class="button" data-match="${r.m.id}">詳細</button></div>`).join('')}</div>`:''}<p class="small-note">Duo個人比較は公式の4人分のEX SCOREから再集計した参考指標です。Duoペア比較は公式の楽曲別チーム得点で判定し、単純なEX SCOREの合計では判定しません。ZEROは対戦単位の得点のみのため、楽曲別集計に含めません。</p>`;
  bindMatches();
 };
 for(const [id,key] of [['vs-a','a'],['vs-b','b'],['vs-season','vsSeason'],['vs-format','vsFormat'],['vs-partner-a','partnerA'],['vs-partner-b','partnerB']])document.getElementById(id).onchange=e=>{state[key]=e.target.value;update();commitRouteState()};update();
}
function aboutPage(){main.innerHTML=`<div class="prose"><h1 class="page-heading">${viewIcon('about')}記録について</h1><p>このサイトは、KONAMIの公開記録を再整理した非公式のBPL DDR戦績アーカイブです。公式サイトとは関係ありません。戦績の収録範囲は以下のとおりです。</p><div class="coverage">${[[0,4],[2,19],[4,24],[5,17]].map(([s,n])=>`<div>${seasonLogo(s,'coverage-logo','art')}<small>${seasonLabel(s)}</small><strong>${n} / ${n}</strong><small>試合結果を収録</small></div>`).join('')}</div><h2>収録範囲</h2><p>ZEROの4試合と、S2・S4・S5のレギュラーからファイナルまで全60試合。S6はドラフト指名28選手の所属と、確認済みの試合結果を収録しています。S1・S3ではDDR部門が開催されていないため、試合データはありません。</p><p>ZEROは公式に掲載された12対戦の得点と出場者を収録。楽曲名・EX SCOREは当該公式ページに掲載されていないため、楽曲別成績に混ぜていません。S2・S4・S5は308件の楽曲結果と、タッグ戦の各選手の順位・スコアを収録しています。</p><h2>集計のルール</h2><ul><li><b>出場試合数：</b>1試合で何対戦に出場しても1試合。ZEROを含み、登録のみで未出場の選手は0です。</li><li><b>シングル勝敗：</b>各楽曲のEX SCOREを比較。勝率は勝利数 ÷（勝利数＋敗北数）。引分は母数から除外し、勝敗がつかない場合は「—」です。</li><li><b>直接対決：</b>初期表示はSingleとDuoを含む、選択2選手のEX SCORE比較です。Duoは相手側に出場した場合のみ集計し、同じペアの2人は比較対象にしません。Duoペア成績は公式の楽曲別チーム得点で別集計。パートナーを指定してペア同士にも絞れます。ZEROは対戦得点を別掲します。</li><li><b>タッグ1位：</b>公式の4人順位が1位の回数。同率1位も含みます。チーム得点を個人の獲得点として加算しません。</li><li><b>自選・相手選曲：</b>公式の選曲側に基づくシングル成績。ストラテジーカード使用時も元の選曲側として扱い、指定曲は除外します。</li><li><b>シーズン間比較：</b>S4のレギュラーはタッグ中心など、開催形式・対戦数が異なります。楽曲数と出場数を併記しています。</li><li><b>日付：</b>各公式試合ページに表示された配信日または開催日。収録した実際の日とは異なる場合があります。S4決勝のページは2025年1月29日の配信日です。</li><li><b>チーム得点：</b>S2クォーターファイナルのアドバンテージは楽曲得点と分離して表示しています。</li><li><b>表記：</b>LEISURELANDは過去の「レジャーランド」と同一チームとして集約。選手名の異表記は根拠なく統合しません。</li></ul><h2>楽曲カテゴリー</h2><p>カテゴリーは対戦ごとの公式指定です。POPULARは他カテゴリーの課題曲と重複するため、楽曲名から推測せず、その対戦の指定を表示しています。</p><div class="category-legend">${Object.entries(categoryDescriptions).map(([key,description])=>`<div>${categoryBadge({theme:key})}<span>${esc(description)}</span></div>`).join('')}</div><p>GOLDの範囲はZERO・S2がDDR A20〜A3、S4・S5がDDR A20〜WORLDです。カテゴリーのバッジ・アイコンは当サイト独自のデザインです。</p><ul class="source-list">${[2,4,5].map(n=>`<li>${external(`https://p.eagate.573.jp/game/bpl/season${n}/ddr/about/regulation.html`,seasonLabel(n)+' 大会ルール','')}</li>`).join('')}<li>${external('https://p.eagate.573.jp/game/bpl/season2/ddr/zero/index.html','ZERO 大会ルール・対戦カテゴリー','')}</li></ul><h2>表示と出典</h2><p>個人制作の非公式戦績アーカイブです。KONAMI・大会運営・各チームとの提携や公認はありません。</p><p>公式のロゴ・選手写真・楽曲ジャケット・背景画像は掲載していません。チーム名・選手名・楽曲名は記録の対象を示すために表示しています。チームの色は識別のための当サイトの表示色です。ラベル・アイコン・グラフは当サイトの独自表示です。</p><p>楽曲の四角いグラデーションは、楽曲ジャケットを4分割した領域の代表色を参照した非公式の抽象表現です。画像自体・文字・絵柄は掲載していません。全213曲に4色の配色を用いています。S6の新規楽曲で配色未確認の場合は音符を表示します。206曲は公式公開画像、7曲は第三者サイト「三倍 Ice Cream」の画像を採色の参考にしています。色だけでは曲を区別しきれない場合があるため、曲名も併記しています。配色の参照は、許諾や公認を示すものではありません。</p><p>選手イラストは、顔の特徴を参考にAIで制作した非公式のデフォルメ表現です。本人・チームによる監修や公認を示すものではありません。</p><p>試合結果の出典は各試合の「公式試合結果」、映像は「公式配信を見る」から確認できます。</p><h2>公式チーム紹介</h2><ul class="source-list">${Object.entries(B.teams).map(([id,t])=>`<li>${external(t.source,esc(team(id).name)+' 公式チーム紹介','')}</li>`).join('')}</ul><h2>大会公式サイト</h2><ul class="source-list">${Object.entries(B.seasons||{}).map(([n,a])=>`<li>${external(a.source,seasonLabel(n)+' 公式サイト','')}</li>`).join('')}</ul><h2>戦績の公式出典</h2><ul class="source-list">${[['https://p.eagate.573.jp/game/bpl/season2/ddr/zero/index.html','BPL ZERO DDR · 対戦結果'],['https://p.eagate.573.jp/game/bpl/season2/ddr/game/regular/index.html','SEASON 2 · 試合・結果'],['https://p.eagate.573.jp/game/bpl/season4/ddr/game/regular/index.html','SEASON 4 · 試合・結果'],['https://p.eagate.573.jp/game/bpl/season5/game/regular/index.html','SEASON 5 · 試合・結果'],['https://p.eagate.573.jp/game/bpl/season6/draft/index.html','SEASON 6 · ドラフト結果']].map(([u,t])=>`<li>${external(u,t,'')}</li>`).join('')}</ul><p>各試合の詳細にも、該当する公式ページ・スコア詳細・配信のリンクを付けています。自動更新は行っていません。</p></div>`}
function teamSummary(id,season='all'){const ms=selectedMatches(season).filter(m=>m.teams.includes(id));let w=0,d=0,l=0;for(const m of ms){let i=m.teams.indexOf(id);if(m.points[i]>m.points[1-i])w++;else if(m.points[i]<m.points[1-i])l++;else d++}return{ms,w,d,l}}
function teamsPage(){const ids=Object.keys(D.teams).filter(id=>B.teams[id]?.season!==0);main.innerHTML=`<div class="intro"><div><h1 class="page-heading">${viewIcon('teams')}チーム</h1></div></div><div class="teams-grid">${ids.map(id=>{const t=team(id),x=teamSummary(id),active=D.players.some(p=>p.history.some(h=>h.team===id&&h.season===6));return `<a class="team-card" href="#team/${id}" style="${teamVars(id)}"><div class="team-card-art"></div><div class="team-card-heading">${logo(id,active?6:2,'team-card-logo')}<span class="badge">${active?'S6参戦':'S2参戦'}</span></div><div class="team-card-copy"><p class="team-slogan">${esc(t.slogan)}</p><h2>${esc(teamName(id,active?6:2))}</h2><div class="chips">${[2,4,5,6].filter(n=>D.players.some(p=>p.history.some(h=>h.team===id&&h.season===n))).map(n=>`<span class="chip">S${n}</span>`).join('')}</div><div class="team-card-record"><strong>${x.w}<small>勝</small> ${x.d}<small>分</small> ${x.l}<small>敗</small></strong><span>${x.ms.length}試合</span></div>${bar(x.w,x.d,x.l)}</div></a>`}).join('')}</div><div class="section-head"><h2>BPL ZERO DDR</h2></div><div class="zero-teams">${['BLUE','WHITE','RED'].map(id=>`<a class="zero-team" href="#team/${id}">${logo(id,0)}<span>${teamSummary(id).ms.length}試合</span></a>`).join('')}</div><p class="small-note">チームの勝敗はチーム対抗試合単位。レギュラー・決勝トーナメントを合わせた通算です。</p>`;}
function teamPage(id){if(!B.teams[id]){teamsPage();return}const t=team(id),x=teamSummary(id),seasons=[0,2,4,5,6].filter(n=>D.players.some(p=>p.history.some(h=>h.team===id&&h.season===n))),latest=seasons.at(-1);if(!seasons.some(n=>String(n)===state.rosterSeason))state.rosterSeason=String(latest);const titles=x.ms.filter(m=>m.stage==='final'&&m.points[m.teams.indexOf(id)]>m.points[1-m.teams.indexOf(id)]);
 main.innerHTML=`<a class="crumb" href="#teams">チーム一覧 / ${esc(teamName(id,latest))}</a><section class="team-hero" style="${teamVars(id)}"><div class="hero-art"></div>${logo(id,latest,'team-hero-logo')}<div class="team-hero-copy"><div class="eyebrow">${seasonLabel(latest)}</div><h1>${esc(teamName(id,latest))}</h1><p class="team-slogan">${esc(t.slogan)}</p><div class="hero-links">${external(t.source,'公式チーム紹介')}${external(t.social,'チーム公式X')}</div></div></section><div class="metric-grid"><div class="metric"><strong>${x.ms.length}</strong><span>通算試合数</span></div><div class="metric"><strong>${x.w}勝 ${x.l}敗</strong><span>チーム対抗 / ${x.d}引分</span></div><div class="metric"><strong>${titles.length}</strong><span>優勝回数${id==='WHITE'?'（ZERO）':''}</span></div><div class="metric"><strong>${D.players.filter(p=>p.history.some(h=>h.team===id)).length}</strong><span>歴代登録選手</span></div></div><div class="split"><section class="panel"><h2>シーズン別成績</h2>${seasons.map(n=>{const s=teamSummary(id,n),title=titles.some(m=>m.season===n);return `<div class="timeline-row"><div class="season-id">${seasonLogo(n,'timeline-season-logo')}<span>${seasonLabel(n)}</span></div><div><strong>${n===6?'開幕前':`${s.w}勝 ${s.d}分 ${s.l}敗`}${title?' · CHAMPION':''}</strong>${n===6?'':bar(s.w,s.d,s.l)}<span class="muted" style="font-size:14px">${n===6?'ドラフト指名選手を掲載':s.ms.length+'試合 · 全ステージ合算'}</span></div></div>`}).join('')}</section><section class="panel"><h2>優勝記録</h2>${titles.length?titles.map(m=>`<button class="title-result" data-match="${m.id}"><span class="eyebrow">${seasonLabel(m.season)} CHAMPION</span><strong>${m.points[m.teams.indexOf(id)]} — ${m.points[1-m.teams.indexOf(id)]}</strong><span>FINAL vs ${esc(team(m.teams[1-m.teams.indexOf(id)]).name)}</span></button>`).join(''):'<p class="muted" style="margin-top:18px">収録範囲に優勝記録はありません。</p>'}<p class="small-note">チーム成績は公式試合結果から集計。順位表とは集計範囲が異なります。</p></section></div><div class="section-head"><h2>所属選手</h2><select id="team-roster-season" aria-label="所属シーズン">${[...seasons].reverse().map(n=>opt(n,seasonLabel(n),state.rosterSeason)).join('')}</select></div><div class="players-grid" id="team-roster"></div><div class="section-head"><h2>全試合</h2><span class="muted">${x.ms.length}試合</span></div><div class="match-list">${[...x.ms].reverse().map(matchCard).join('')}</div>`;
 const update=()=>{const n=Number(document.querySelector('#team-roster-season').value);document.querySelector('#team-roster').innerHTML=D.players.filter(p=>p.history.some(h=>h.team===id&&h.season===n)).map(p=>`<div class="roster-member">${playerCard(p)}${p.history.at(-1).team!==id?`<p class="small-note">${seasonLabel(n)}では${esc(teamName(id,n))}に所属。カードは最新の所属と非公式イラストです。</p>`:''}</div>`).join('')};document.querySelector('#team-roster-season').onchange=e=>{state.rosterSeason=e.target.value;update();commitRouteState()};update();bindMatches();
}

function bindMatches(){document.querySelectorAll('[data-match]').forEach(b=>b.onclick=event=>{if(event.target.closest('[data-match]')===b)openMatch(b.dataset.match,b.dataset.round)})}
// The same result keys and palette are used by player history and score panels.
// Missing results stay neutral; zero is a valid recorded score, not missing data.
function scoreOutcome(a,b){return Number.isFinite(a)&&a>=0&&Number.isFinite(b)&&b>=0?(a>b?'w':a<b?'l':'d'):'u'}
const resultNumber=value=>Number.isFinite(value)&&value>=0?num(value):'—';
function scoreDifference(a,b){return scoreOutcome(a,b)==='u'?'—':(a>b?'+':'')+num(a-b)}
function outcomeBadge(a,b,label=''){const result=scoreOutcome(a,b);return `<span class="outcome result-badge ${result}"${label?` aria-label="${esc(label)}：${{w:'勝利',l:'敗北',d:'引分',u:'未確定'}[result]}"`:''}>${{w:'WIN',l:'LOSE',d:'DRAW',u:'—'}[result]}</span>`}
function matchLineup(m,b){return `<div class="lineup">${b.players.map((ps,side)=>`<div class="lineup-side" data-team="${esc(m.teams[side])}" style="${teamVars(m.teams[side])}"><span class="lineup-team">${esc(teamName(m.teams[side],m.season))}</span>${ps.map(p=>`<a class="lineup-player" href="${phref(p)}">${portrait(p,'tiny-portrait')}<span>${esc(p)}</span></a>`).join('')}</div>`).join('')}</div>`}
function matchSongScore(b,s){const values=b.type==='tag'?s.points:s.scores,label=b.type==='tag'?'ペア結果':'楽曲結果';return `<div class="song-score">${[0,1].map(side=>`${side===1?`<span class="score-unit">${b.type==='tag'?'ペア得点':'EX SCORE'}</span>`:''}<div class="score-result ${scoreOutcome(values?.[side],values?.[1-side])}" data-side="${side}">${outcomeBadge(values?.[side],values?.[1-side],label)}<b>${resultNumber(values?.[side])}${b.type==='tag'?' pt':''}</b><small>${b.type==='tag'?'ペア結果':resultNumber(s.points?.[side])+' pt'}</small></div>`).join('')}</div>`}
function duelScoreCell(r,side){const own=side===0?r.scoreA:r.scoreB,other=side===0?r.scoreB:r.scoreA,points=side===0?r.pointA:r.pointB,opponentPoints=side===0?r.pointB:r.pointA,isDuo=r.b.type==='tag';return `<td class="duel-score-cell" data-duel-side="${side}"><div class="score-result ${scoreOutcome(own,other)}">${isDuo?'<small class="comparison-label">個人EX</small>':outcomeBadge(own,other,'個人EX SCORE比較')}<b>${resultNumber(own)}</b>${isDuo?`<small class="score-difference">差 ${scoreDifference(own,other)}</small>`:''}</div>${isDuo?`<div class="duel-pair-result"><small>ペア結果</small><span>${resultNumber(points)} pt</span>${outcomeBadge(points,opponentPoints,'ペア結果')}</div>`:''}</td>`}
function renderMatch(id,round=null){const hidden=allArchiveMatches.find(x=>x.id===id);if(hidden?.season===6&&s6SessionPrefs.hideResults){s6HiddenMatch(hidden);return}const m=D.matches.find(x=>x.id===id);if(!m)return;document.querySelector('#dialog-content').innerHTML=`<div class="dialog-season">${seasonLogo(m.season,'','art')}</div><p class="dialog-meta">${seasonLabel(m.season)} · ${stages[m.stage]} ${esc(m.label)}<br>公式表記日 ${m.date}</p><div class="dialog-score"><div>${logo(m.teams[0],m.season,'detail-logo')}<h2 class="nameplate-sr-only">${esc(teamName(m.teams[0],m.season))}</h2></div><strong>${m.points[0]} : ${m.points[1]}</strong><div>${logo(m.teams[1],m.season,'detail-logo')}<h2 class="nameplate-sr-only">${esc(teamName(m.teams[1],m.season))}</h2></div></div><div class="link-row">${external(m.source,'公式試合結果')}${external(m.video,'公式配信を見る')}</div>${m.adjustment.some(x=>x)?`<p class="small-note">アドバンテージ：${esc(team(m.teams[0]).short)} +${m.adjustment[0]} pt / ${esc(team(m.teams[1]).short)} +${m.adjustment[1]} pt（総得点に含む）</p>`:''}${m.season===0?'<p class="small-note">ZEROは公式ページにある対戦単位の得点を掲載。楽曲名・EX SCOREは未収録です。</p>':m.season===6?'<p class="small-note">S6は確認済みの記録を掲載。未確認の譜面難易度・選曲元・カード使用・Duo個人EX SCOREは集計していません。</p>':''}${m.battles.map(b=>`<section class="battle-detail" data-round="${b.number}" tabindex="-1"><div class="battle-heading"><b>${b.number} / ${b.type==='tag'?'TAG BATTLE':'SINGLE BATTLE'}</b>${categoryBadge(b)}</div>${matchLineup(m,b)}${b.points?`<div class="song-score"><b>${b.points[0]} pt</b><span>対戦得点</span><b>${b.points[1]} pt</b></div>`:''}${b.songs.map(s=>`<article class="song">${songHeading(s)}<div class="song-meta">${s.pick!==null?esc(team(m.teams[s.pick]).short)+' 選曲':m.season===6?'選曲元未確認':'KONAMI指定'}${s.strategy?' · カード使用'+(s.before?'（変更前：'+esc(s.before)+'）':''):''}</div>${matchSongScore(b,s)}${s.individual.length?`<div class="tag-scores">${[...s.individual].sort((a,b)=>a.rank-b.rank).map(p=>`<div class="tag-score" style="${teamVars(m.teams[p.team])}"><small>${p.rank}位</small>${plink(p.player)}<b>${num(p.score)}</b></div>`).join('')}</div>`:''}</article>`).join('')}${external(b.source,'公式の選曲・スコア詳細','button detail-source')}</section>`).join('')}`;activeShareMatch=id;if(!dialog.open)dialog.showModal();document.querySelector('#dialog-content').scrollTop=0;installMatchShare();scrollMatchRound(round);document.body.style.overflow='hidden';}
// Move only the detail body after its controls are installed. Instant positioning
// avoids animating past unrelated rounds, including with reduced motion enabled.
function scrollMatchRound(round){
 if(round===null||round===undefined)return;
 const body=document.querySelector('#dialog-content');
 const target=[...body.querySelectorAll('.battle-detail[data-round]')].find(node=>node.dataset.round===String(round));
 if(target){body.scrollTo({top:body.scrollTop+target.getBoundingClientRect().top-body.getBoundingClientRect().top,behavior:'instant'});target.focus({preventScroll:true})}
}
// All navigation, including browser history, passes through the same URL renderer.
let currentRoute=null,lastRenderedUrl='',renderedPagePath='',closingMatch=false;
function snapshotRoute(){return {...currentRoute,filters:{...state},hideResults:s6SessionPrefs.hideResults}}
function commitRouteState(){
 if(!currentRoute)return;
 currentRoute=snapshotRoute();const path=Routing.routePath(currentRoute);
 if(location.pathname+location.search+location.hash!==path)history.replaceState(history.state,'',path);
 if(currentRoute.view!=='match')renderedPagePath=Routing.pagePath(currentRoute);
 lastRenderedUrl=location.href;syncShare();
}
function navigate(next,{replace=false,background=null,modalEntry=false,matrixEntry=false,scroll=true}={}){
 commitRouteState();const target={...next,filters:{...next.filters},hideResults:s6SessionPrefs.hideResults};
 const path=Routing.routePath(target),same=location.pathname+location.search+location.hash===path;
 if(!same)history[replace?'replaceState':'pushState']({bpl:true,background,modalEntry,matrixEntry},'',path);
 route(null,{force:true,scroll});
}
function openMatch(id,round=null){
 const match=allArchiveMatches.find(m=>m.id===id);if(!match)return;
 const selectedRound=match.battles.find(b=>String(b.number)===String(round))?.number;
 const background=currentRoute.view==='match'?history.state?.background||matchFallback(id):snapshotRoute();
 navigate({view:'match',id,round:selectedRound,filters:{...state}},{background,modalEntry:true,scroll:false});
}
function matchFallback(id){const m=allArchiveMatches.find(m=>m.id===id);return {view:m?.season===6?'s6':'seasons',id:null,filters:{...Routing.defaultFilters,season:m?String(m.season):'all'},hideResults:s6SessionPrefs.hideResults}}
function closeMatch(){
 if(currentRoute?.view!=='match'||closingMatch)return;
 if(history.state?.bpl&&history.state.modalEntry){closingMatch=true;history.back()}
 else navigate(history.state?.background||matchFallback(currentRoute.id),{replace:true,scroll:false});
}
document.querySelector('#close-dialog').onclick=closeMatch;
dialog.addEventListener('cancel',e=>{e.preventDefault();closeMatch()});
dialog.addEventListener('close',()=>{if(!dialog.open){syncDialogScrollLock();if(currentRoute?.view==='match')closeMatch()}});
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeMatch()}});
// A pair stays in the existing page URL. A match can stack above it, retaining
// its expanded songs, scroll position and native focus return target on Back.
let renderedMatrixPath='',closingMatrix=false,matrixReturnFocus=null;
function syncDialogScrollLock(){document.body.style.overflow=dialog.open||matrixDialog.open?'hidden':''}
function validMatrixPair(a,b){return state.previewA!==state.previewB&&s6Roster(state.previewA).some(p=>p.id===a)&&s6Roster(state.previewB).some(p=>p.id===b)}
function openMatrixDetail(a,b){
 if(!['s6','preview','matrix'].includes(currentRoute?.view)||!validMatrixPair(a,b))return;
 if(state.matrixA===a&&state.matrixB===b&&matrixDialog.open)return;
 const replacing=matrixDialog.open;
 navigate({...snapshotRoute(),filters:{...state,matrixA:a,matrixB:b}},{replace:replacing,matrixEntry:replacing?!!history.state?.matrixEntry:true,scroll:false});
}
function closeMatrixDetail(){
 if(closingMatrix||currentRoute?.view==='match'||!state.matrixA||!state.matrixB)return;
 if(history.state?.bpl&&history.state.matrixEntry){closingMatrix=true;history.back()}
 else navigate({...snapshotRoute(),filters:{...state,matrixA:'',matrixB:''}},{replace:true,scroll:false});
}
function resetMatrixDetail(){
 state.matrixA='';state.matrixB='';renderedMatrixPath='';
 if(matrixDialog.open){matrixDialog.close();if(matrixReturnFocus?.isConnected)matrixReturnFocus.focus({preventScroll:true})}matrixReturnFocus=null;syncDialogScrollLock();
}
function syncMatrixDetail(page){
 if(!['s6','preview','matrix'].includes(page.view)||!validMatrixPair(state.matrixA,state.matrixB)){resetMatrixDetail();return}
 const path=Routing.routePath({...page,filters:{...state}});
 if(path!==renderedMatrixPath){renderMatrixDetail(state.matrixA,state.matrixB);renderedMatrixPath=path;matrixReturnFocus=[...document.querySelectorAll('[data-matrix-a]')].find(button=>button.dataset.matrixA===state.matrixA&&button.dataset.matrixB===state.matrixB)||null}
 if(!matrixDialog.open){matrixDialog.showModal();document.querySelector('#matrix-dialog-content').scrollTop=0}syncDialogScrollLock();
}
// Keep Tab wrapping inside the top detail dialog rather than browser chrome.
for(const modal of [dialog,matrixDialog])modal.addEventListener('keydown',event=>{
 if(event.key!=='Tab')return;
 const stops=[...modal.querySelectorAll('a[href],button,input,select,textarea,summary,[tabindex]')].filter(node=>!node.disabled&&node.tabIndex>=0&&node.getClientRects().length);
 const first=stops[0],last=stops.at(-1);
 if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus()}
 else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus()}
});
document.querySelector('#close-matrix-dialog').onclick=closeMatrixDetail;
matrixDialog.addEventListener('cancel',e=>{e.preventDefault();closeMatrixDetail()});
matrixDialog.addEventListener('close',()=>{if(!matrixDialog.open){syncDialogScrollLock();closeMatrixDetail()}});
matrixDialog.addEventListener('click',e=>{if(e.target===matrixDialog){const r=matrixDialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeMatrixDetail()}});
function route(event,{force=false,scroll=true}={}){
 if(!D||!Routing||(!force&&location.href===lastRenderedUrl))return;
 closingMatch=false;closingMatrix=false;
 const next=Routing.parseRoute(new URL(location.href),s6SessionPrefs.hideResults,event?.type==='hashchange');
 currentRoute=next;s6SessionPrefs.hideResults=next.hideResults;applyS6Visibility();
 activeShareMatch=null;if(dialog.open)dialog.close();
 const preview=document.querySelector('#share-preview');if(preview?.open)preview.close();
 const page=next.view==='match'?(history.state?.background||matchFallback(next.id)):next;
 Object.assign(state,Routing.defaultFilters,page.filters);
 if(!player(state.a))state.a=Routing.defaultFilters.a;if(!player(state.b))state.b=Routing.defaultFilters.b;
 const view=page.view,id=page.id,samePage=renderedPagePath===Routing.pagePath({...page,hideResults:next.hideResults});
 document.querySelectorAll('nav a').forEach(a=>{const active=a.dataset.view===(view==='player'?'players':view==='team'?'teams':['preview','matrix'].includes(view)?'s6':view);a.classList.toggle('active',active);if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 document.title=(view==='player'?id+' — ':view==='team'?team(id).name+' — ':view==='versus'?'直接対決 — ':'')+'BPL DDR RECORDS';
 if(!samePage)({s6:s6Page,preview:s6Page,matrix:s6Page,seasons:seasonPage,teams:teamsPage,team:()=>teamPage(id),players:playersPage,player:()=>playerPage(id),versus:versusPage,about:aboutPage}[view]||seasonPage)();
 renderedPagePath=Routing.pagePath({...page,filters:{...state},hideResults:next.hideResults});
 syncMatrixDetail(page);
 if(next.view==='match')renderMatch(next.id,next.round);
 syncDialogScrollLock();
 commitRouteState();
 if(scroll&&!samePage){if(view==='matrix')document.querySelector('#s6-matrix-section')?.scrollIntoView();else window.scrollTo(0,0)}
}
window.addEventListener('popstate',route);window.addEventListener('hashchange',route);
document.addEventListener('click',e=>{
 const link=e.target.closest('a[href^="#"]');if(!link||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||link.target||!Routing)return;
 e.preventDefault();if(link.hash==='#main'){main.focus();main.scrollIntoView();return}const next=Routing.hashRoute(link.hash,state);if(next.view==='team'&&next.id!==currentRoute.id)next.filters.rosterSeason='';navigate(next);
});
Promise.all([...['data.json','brand.json','s6.json'].map(u=>fetch('/bpl/'+u).then(r=>{if(!r.ok)throw new Error('load');return r.json()})),import('/bpl/matrix.js'),import('/bpl/routing.js'),import('/bpl/standings.js'),import('/bpl/nameplates.js'),import('/bpl/jackets.js').catch(()=>null),fetch('/bpl/jacket-colors.json').then(r=>{if(!r.ok)throw new Error('palette');return r.json()}).catch(()=>null)]).then(([data,brand,s6,matrix,routing,standings,nameplates,jackets,colors])=>{D=data;B=brand;Matrix=matrix;Routing=routing;Standings=standings;Nameplates=nameplates;Jackets=jackets;JacketColors=colors;for(const [id,t] of Object.entries(B.teams))Object.assign(D.teams[id],t);initS6(s6);setupNavigation();initSharing();route()}).catch(()=>{main.innerHTML='<p class="empty">記録を読み込めませんでした。接続を確認してページを再読み込みしてください。</p>'});

// Share URLs carry server-readable metadata and restore the exact UI filters.
let activeShareMatch=null;
function shareContext(matrixOnly=false){
 const view=matrixOnly?'matrix':currentRoute?.view||'s6',args=[currentRoute?.id];
 const p=new URLSearchParams({view});if(view==='match'&&currentRoute.round)p.set('round',currentRoute.round);if(view==='matrix')p.set('matrixVersion','3');if(['team','player'].includes(view))p.set('summaryVersion','1');p.set('hideResults',s6SessionPrefs.hideResults?'1':'0');let title='BPL DDR 戦績';
 if(view==='match'){p.set('id',currentRoute.id);const m=allArchiveMatches.find(m=>m.id===currentRoute.id);title=m?m.teams.map(t=>team(t).short).join(' vs ')+(m.season===6&&s6SessionPrefs.hideResults?' · 結果非表示':' · '+m.points.join(' : ')):'試合が見つかりません'}
 else if(view==='s6'||view==='preview'||view==='matrix'){for(const k of Object.keys(Matrix.matrixOptions))p.set(k,state[k]);p.set('previewA',state.previewA);p.set('previewB',state.previewB);title=view==='s6'?'S6 観戦ガイド':teamName(state.previewA,6)+' vs '+teamName(state.previewB,6)}
 else if(view==='team'){p.set('id',args[0]);p.set('rosterSeason',state.rosterSeason);title=teamName(args[0],D.players.flatMap(p=>p.history.filter(h=>h.team===args[0]).map(h=>h.season)).sort((a,b)=>a-b).at(-1))}
 else if(view==='player'){p.set('id',args[0]);title=player(args[0])?.name||args[0]}
 else if(view==='seasons'){for(const k of ['season','team','stage'])p.set(k,state[k]);title=state.season==='all'?'全シーズン':seasonLabel(state.season)}
 else if(view==='players'){for(const k of ['playerSeason','playerTeam','query','sort'])p.set(k,state[k]);title='選手一覧'}
 else if(view==='versus'){for(const k of ['a','b','vsSeason','vsFormat','partnerA','partnerB'])p.set(k,state[k]);title=state.a+' vs '+state.b}
 else if(view==='teams')title='チーム一覧';else if(view==='about')title='記録について';
 const imageParams=new URLSearchParams(p);if(['team','player'].includes(view)){const revision=document.querySelector('meta[name="bpl:summary-revision"]')?.content||D.updated;if(revision)imageParams.set('v',revision)}
 return {title,url:location.origin+'/bpl/s?'+Routing.shareQuery(p),image:location.origin+'/bpl/og?'+Routing.shareQuery(imageParams),params:p};
}
function syncShare(){
 if(!D||!document.querySelector('#share-context'))return;
 const c=shareContext();document.title=c.title+' — BPL DDR RECORDS';document.querySelector('#share-context').textContent=c.title;document.querySelector('#s6-visibility-status').textContent=s6SessionPrefs.hideResults?'S6結果：非表示':'S6結果：表示中';
}
function installMatchShare(){const row=document.createElement('div');row.className='match-share-actions';row.innerHTML='<button type="button" data-share-action="share">この試合を共有</button><button type="button" data-share-action="copy">リンクをコピー</button><button type="button" data-share-action="preview">共有画像</button><span class="match-share-status" role="status"></span>';document.querySelector('#dialog-content .link-row').after(row)}
function shareStatus(text){const ms=document.querySelector('.matrix-share-status');if(ms)ms.textContent=text;document.querySelector('#share-status').textContent=text;const s=document.querySelector('.match-share-status');if(s)s.textContent=text}
async function copyShare(url){
 try{await navigator.clipboard.writeText(url);shareStatus('リンクをコピーしました')}catch{
  let field=document.querySelector('#share-copy-fallback');if(!field){field=document.createElement('input');field.id='share-copy-fallback';field.readOnly=true;field.setAttribute('aria-label','共有URL（長押ししてコピー）');(dialog.open?document.querySelector('.match-share-actions'):document.querySelector('.share-toolbar')).append(field)}field.value=url;field.focus();field.select();shareStatus('URLを選択してコピーしてください');
 }
}
function initSharing(){
 const preview=document.querySelector('#share-preview');
 let preparedImage=null,imageRequest=0;
 const imageShare=document.querySelector('#share-image-file');
 imageShare.onclick=async()=>{if(!preparedImage)return;try{await navigator.share({files:[preparedImage],title:'BPL DDR 選手同士の過去対戦'})}catch(error){if(error.name!=='AbortError')document.querySelector('#share-preview-status').textContent='画像を開く・保存から保存して共有してください。'}};

 document.querySelector('#share-preview-close').onclick=()=>preview.close();
 document.addEventListener('click',async e=>{const button=e.target.closest('[data-share-action]');if(!button)return;const c=shareContext(button.hasAttribute('data-matrix-share'));shareStatus('');
  if(['s6','preview'].includes(c.params.get('view'))&&state.previewA===state.previewB){shareStatus('異なる2チームを選んでください');return}
  if(c.params.get('view')==='versus'&&state.a===state.b){shareStatus('異なる2選手を選んでください');return}
  const action=button.dataset.shareAction;
  if(action==='preview'){
   const img=document.querySelector('#share-preview-image'),status=document.querySelector('#share-preview-status');status.textContent='画像を生成しています…';img.onload=()=>status.textContent='';img.onerror=()=>status.textContent='画像を取得できませんでした。もう一度お試しください。';img.src=c.image;
   preparedImage=null;imageShare.hidden=true;const requestId=++imageRequest;
   if(navigator.canShare&&c.params.get('view')==='matrix')fetch(c.image).then(r=>{if(!r.ok)throw new Error('image');return r.blob()}).then(blob=>{if(requestId!==imageRequest)return;const file=new File([blob],'stepwire-bpl-matrix.png',{type:'image/png'});if(navigator.canShare({files:[file]})){preparedImage=file;imageShare.hidden=false}}).catch(()=>{});
   document.querySelector('#share-image-link').href=c.image;preview.showModal();
  }else if(action==='share'&&navigator.share){try{await navigator.share({title:c.title+' — BPL DDR / STEPWIRE',url:c.url})}catch(err){if(err.name!=='AbortError')await copyShare(c.url)}}else await copyShare(c.url);
 });
}
