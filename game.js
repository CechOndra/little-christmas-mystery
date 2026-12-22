'use strict';
const $=s=>document.querySelector(s), game=$('#game'), modal=$('#modal')
const icons={
 note:'<path d="M9 18V5l12-3v13M9 9l12-3"/><ellipse cx="5.5" cy="18" rx="3.5" ry="3" fill="currentColor"/><ellipse cx="17.5" cy="15" rx="3.5" ry="3" fill="currentColor"/>',
 help:'<path stroke-width="3" d="M7 8a5 5 0 1 1 8 4c-2 1-3 2-3 3"/><circle cx="12" cy="20" r=".7"/>',
 mail:'<rect x="2" y="5" width="20" height="15" rx="2"/><path d="m3 6 9 7 9-7"/><path fill="#f35a4b" stroke-width="1.5" d="M12 17C0 10 10 7 12 11c2-4 12-1 0 6Z"/>',
 home:'<path d="m2 11 10-9 10 9m-17-2v12h5v-6h4v6h5V9"/>',
 paw:'<g fill="currentColor" stroke="none"><ellipse cx="4" cy="10" rx="2.35" ry="3.5" transform="rotate(-22 4 10)"/><ellipse cx="9" cy="5.4" rx="2.45" ry="3.7"/><ellipse cx="15.3" cy="5.4" rx="2.5" ry="3.7"/><ellipse cx="20.4" cy="10" rx="2.35" ry="3.5" transform="rotate(22 20.4 10)"/><path d="M6 15Q12 6 18 15C24 23 16 22 12 21C8 22 0 23 6 15"/></g>',
 close:'<path d="m5 5 14 14m0-14L5 19"/>',
 hint:'<path d="M9 17c0-5-4-4-4-9a7 7 0 0 1 14 0c0 5-4 4-4 9ZM10 21h4"/>',
 undo:'<path d="M3 4v7h7m-7 0C8 0 25 7 19 17q-3 5-11 3"/>',
 erase:'<path d="M21 21H8l-6-6L15 2l7 7L10 21M7 10l8 6"/>',
 pencil:'<path d="m3 21 5-1L22 6l-4-4L4 16ZM14 6l4 4"/>',
 check:'<path d="m3 12 6 6L21 5"/>',
 lock:'<rect x="4" y="10" width="16" height="12" rx="2"/><path d="M7 10V7a5 5 0 1 1 10 0v3m-5 5v2"/>',
 zoom:'<circle cx="10" cy="10" r="7"/><path d="m15 15 7 7M7 10h6m-3-3v6"/>',
 book:'<path d="M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15"/>'
}
const icon=(k,extra='')=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">'+icons[k]+extra+'</svg>'
const btn=(a,t,c='',attributes='')=>'<button type="button" class="'+c+'" data-a="'+a+'" '+attributes+'>'+t+'</button>'
const round=(a,t,k=a)=>btn(a,icon(k),'round','aria-label="'+t+'" title="'+t+'"')
const digits='6245', storeName='spupi-mystery-v1'
const given='000000907000420180000705026100904000050000040000507009920108000034059000507000000'
const solution='462831957795426183381795426173984265659312748248567319926178534834259671517643892'
const names=['Matching pairs','Crossword','Sudoku','Christmas lights']
const missLimit=6
function newRound(previous){
 const cards=Array.from({length:12},(_,i)=>i%6)
 for(let i=11;i>0;i--){let j=Math.floor(Math.random()*(i+1));[cards[i],cards[j]]=[cards[j],cards[i]]}
 if(previous?.every((v,i)=>cards[i]===v))cards.push(cards.shift())
 return {order:cards,found:[],first:null,misses:0}
}
function newGame(){
 return {view:'home',started:false,level:0,...newRound(),letters:{},word:0,cell:0,board:given.split(''),notes:Array(81).fill(''),undo:[],pencil:false,pick:0,lightMoves:[],code:'',unlocked:false,page:1,furthest:1,music:true,themePlayed:false}
}
let s=newGame()
try{
 const saved=JSON.parse(localStorage.getItem(storeName))
 if(saved){
  Object.assign(s,saved)
  if(saved.themePlayed===undefined){
   s.themePlayed=s.started
   if(!s.started&&saved.introPlayed===undefined)s.music=true
   delete s.introPlayed
  }
 }
}catch{}
// Keep existing readers and their bookmarks. Old three-digit attempts are obsolete.
if(s.unlocked)s.level=names.length
else if(s.level<names.length)s.code=''
function save(){try{localStorage.setItem(storeName,JSON.stringify(s))}catch{$('#warning').hidden=false}}
let secret=''
try{secret=localStorage.getItem('gift-key')||''}catch{}
if(/^#[\w-]{43}$/.test(location.hash)){
 secret=location.hash.slice(1)
 try{localStorage.setItem('gift-key',secret)}catch{}
}
window.addEventListener('hashchange',()=>{if(/^#[\w-]{43}(?:\.|$)/.test(location.hash))location.reload()})
let timer,wrong=false,busy=false,renderId=0
function toast(t){$('#toast').textContent=t;clearTimeout(timer);timer=setTimeout(()=>$('#toast').textContent='',2500)}
function go(v){modal.close();toast('');s.view=v;save();draw();window.scrollTo(0,0)}
function popup(title,body,action='close',caption='Got it',footer=''){
 if(modal.open)modal.close()
 modal.setAttribute('aria-label',title||'A note for you')
 const intro=action==='discover'||action==='story'
 modal.oncancel=intro?event=>event.preventDefault():null
 const corners=intro?'':round('close','Close')+(!s.started&&title?soundButton():'')
 modal.innerHTML=corners+(title?'<h2 tabindex="-1" autofocus>'+title+'</h2>':'')+body+btn(action,caption,'main')+footer
 modal.showModal()
}
let audio
const player=new Audio()
player.preload='auto'
function setTrack(jazz){
 player.loop=jazz
 player.src=jazz?'assets/winter-swing.mp3':'assets/peanuts-theme.mp3'
}
player.addEventListener('playing',()=>{
 if(!player.loop&&!s.themePlayed){s.themePlayed=true;save()}
})
player.addEventListener('ended',()=>{
 if(!player.loop){setTrack(true);music()}
})
function tone(m,length=.2,vol=.065,delay=0){
 if(!audio||!s.music)return
 const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+delay
 o.type='triangle';o.frequency.value=440*2**((m-69)/12)
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+length)
 o.connect(g).connect(audio.destination);o.start(t);o.stop(t+length+.02)
}
function music(gesture=false){
 if(!s.music||document.hidden){player.pause();return}
 if(gesture){
  const Engine=window.AudioContext||window.webkitAudioContext
  if(Engine){
   audio??=new Engine()
   if(audio.state==='suspended')audio.resume().catch(()=>{})
  }
 }
 // Safari can refuse the initial request. Retry from a real tap on the same player.
 if(player.paused)player.play().catch(err=>{
  if(err.name==='NotAllowedError'||err.name==='AbortError')return
  if(!player.loop){setTrack(true);music()}
  else if(gesture)toast('Music isn’t available in this browser.')
 })
}
function soundButton(){return btn('music',icon('note',s.music?'':'<path d="m3 2 19 20" stroke="#fff9e8" stroke-width="5"/><path d="m3 2 19 20"/>'),'round','aria-label="Toggle music" aria-pressed="'+s.music+'"')}
function header(title=''){
 const library=s.unlocked?'':btn('library',icon('book')+icon('lock'),'round library','aria-label="Locked book" title="Locked book"')
 const left=s.view==='home'?round('mail','A note for you'):round('home','Title screen')
 return '<header><div class="left">'+left+library+'</div><strong>'+title+'</strong><aside>'+soundButton()+round('help','Help')+'</aside></header>'
}
const heart='<svg class="heart" viewBox="0 0 64 64"><path d="M32 57C-26 20 17 -11 31 16C44 -14 93 13 32 57Z" stroke="#211918" stroke-width="4" fill="#ff5246"/><path d="M13 21q1-5 6-5" fill="none" stroke="white" stroke-width="4" stroke-linecap="round"/></svg>'
function searchFriend(){
 return `<svg class="charlie" style="position:absolute;height:auto" viewBox="12 -2 392 512" role="img" aria-label="Charlie Brown looking for clues">
 <defs>
 <filter id="sunshirt" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="1 0 0 0 0 .315 1 -.39 0 0 0 0 1 0 0 0 0 0 1 0"/></filter>
 <clipPath id="upper"><path d="M0 0H267V303H260V418L90 426V300H0Z"/></clipPath>
 </defs>
 <ellipse cx="187" cy="488" rx="136" ry="13" fill="#263e17" opacity=".27"/>
 <g stroke="#150f0a" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">
 <path fill="#fee4cd" d="M130 411l-6 55h40l7-55m20-5 5 54h38l-6-53"/>
 <path fill="#ffdb31" d="M127 444l39-3-3 24h-39Zm68-4 37-1 2 21h-38Z"/>
 <path fill="#a65a12" d="M165 455q-25-8-46 1c-16 0-47 8-47 25q0 12 16 12l83-3q10-2 5-18Zm30-3q18-6 40 0c22 1 57 8 57 25q0 10-13 11l-80 1q-12-2-9-18Z"/>
 <path fill="none" stroke-width="4" d="M75 484q22 5 100-2m18-2q75 3 97-1m-180-17 8 9m5-12 8 10m119-13-8 10m-5-11-8 9"/>
 </g>
 <g clip-path="url(#upper)">
 <image href="assets/charlie-source.png" width="344" height="500"/>
 <svg x="0" y="226" width="344" height="166" viewBox="0 226 344 166" overflow="hidden"><image href="assets/charlie-source.png" width="344" height="500" filter="url(#sunshirt)"/></svg>
 </g>
 <path fill="#fee4cd" d="M87 148l143-5-3 31-31 20H120l-32-21Z"/>
 <g fill="none" stroke="#150e08" stroke-linecap="round" stroke-linejoin="round">
 <path stroke-width="5.6" d="M119 179q32-34 83-5m-85 0 4 8"/>
 <path stroke-width="4.3" d="M116 81q10-2 16-9m53 0 14 9"/>
 <path stroke-width="19" d="M280 309l39-112"/>
 <circle cx="341" cy="146" r="56" fill="#bdeaff" fill-opacity=".72" stroke-width="10"/>
 <path stroke="white" stroke-width="8" d="M308 141q3-18 25-27m-25 43 2 5"/>
 <path fill="#fee4cd" stroke-width="5" d="M259 251L277 252l12-10q6-4 15 1l14 7q9 7 0 14 5 10-4 14 0 11-11 11l-18-6-23 3"/>
 <path stroke-width="4" d="M318 264l-19-9m15 23-19-9"/>
 </g></svg>`
}



function cover(){
 const word='SNOOPY'.split('').map(l=>'<span>'+l+'</span>').join('')
 return header()+'<section class="title"><div class="over">The Search for</div><h1 aria-label="Snoopy">'+word+'</h1>'+heart+'</section>'+
 '<img class="house" src="assets/house.svg" alt="An empty red doghouse">' + searchFriend() + '<img class="bird" alt="Woodstock" src="assets/bird.svg">'+
 '<div class="trail">'+icon('paw').repeat(5)+'</div>'+(!s.started?'<p class="opening">It was Christmas Eve, and Snoopy was missing.</p>':'')+'<div class="launch">'+btn('start',icon(s.unlocked?'book':'paw')+(s.unlocked?'Open the book':s.started?'Continue':'Start the search'),'main')+'</div>'
}
function stamps(){
 return '<div class="stamps">'+names.map((n,i)=>'<div><b class="'+(s.level>i?'won':'')+'">'+(s.level>i?digits[i]:icon('lock'))+'</b>'+n+'</div>').join('')+'</div>'
}
function lockedCover(){
 return '<div class="bound">'+icon('paw')+'<span>The secret book</span>'+icon('lock')+'</div>'
}
function opening(){
 if(s.started||s.view!=='home')return
 const yard='<div class="empty-house" aria-hidden="true"><img src="assets/house.svg" alt=""><img src="assets/bird.svg" alt=""></div>'
 popup('Snoopy is missing!',yard+'<p>It’s Christmas Eve. Snoopy went out to find a star for his doghouse, but he never came home for supper.</p>','discover','Find out more')
}
function discover(){
 if(!matchMedia('(max-width:600px), (max-height:500px) and (orientation:landscape)').matches)return story()
 popup('A little tip','<div class="tip-bird"><img src="assets/tip-woodstock.jpg" alt=""></div><p>You can play on your phone. An iPad is preferred because it gives you more room for puzzles.</p><p class="small">To switch devices later, tap <b>?</b> and choose “Transfer game”.</p>','story','Continue')
}
function story(){
 const text='<p>Charlie Brown and Woodstock followed Snoopy’s paw prints to the Christmas tree. Underneath it lay his little red book.</p><p>“I bet it tells us how to bring him home!” said Charlie Brown. “Good grief… it’s locked!”</p><p class="small">We believe you’re the one who can unlock the book. There are four puzzles to be solved, each will give you one digit of the code.</p>'
 popup('Snoopy’s secret book',lockedCover()+text,'close',s.started?'Back to the game':'Let’s do it')
}
function letter(){
 const complete=s.level===names.length
 const [title,story,action]=[
  ['The first clue','Twelve little cards fell out of Snoopy’s book. Match the pairs to find the first digit.','Match the pairs'],
  ['A clue on the last card','Woodstock flipped over the last pair. A number! Then a folded crossword slipped out from under the book’s ribbon.','Solve the crossword'],
  ['A number in the margin','Charlie Brown circled the second digit. On the back of the crossword was a Sudoku with a tiny paw print in the corner.','Solve the Sudoku'],
  ['One last light','Three digits down! Woodstock tugged on a wire under the tree. Nine little bulbs dangled from it. Can you light them all to guide Snoopy home?','Light the bulbs'],
  ['The secret book','All four digits! Read them from left to right and enter the code to open the book.']
 ][s.level]
 return header()+'<article class="letter chapter"><img class="perch" src="assets/bird.svg" alt=""><h2>'+title+'</h2><p>'+story+'</p>'+stamps()+(complete?keypad():btn('play',action,'main'))+'</article>'
}
function keypad(){
 return '<div class="entry">'+names.map((_,i)=>'<b>'+(s.code[i]||'·')+'</b>').join('')+'</div><div class="pin">'+[1,2,3,4,5,6,7,8,9,0].map(n=>btn('pin'+n,n)).join('')+btn('back',icon('erase'),'','aria-label="Delete digit"')+'</div>'+btn('open',icon('lock')+'Unlock the book','main')
}
function playTop(){return header('Puzzle '+(s.level+1)+' of '+names.length)}
// The supplied sketch sheet is used intact, with six CSS viewports.
const crops=[[43,84,133,91],[227,80,85,136],[104,207,118,116],[20,293,78,111],[218,279,103,116],[119,369,106,110]]
function pairs(second=null){
 const left=missLimit-s.misses
 const lives='<span class="lives'+(left===1?' last':'')+'">'+heart.repeat(left)+'<span>'+left+' '+(left===1?'life':'lives')+' left</span></span>'
 return playTop()+'<div class="pairs"><h2>Find the pairs</h2><div class="score" role="status"><span>'+s.found.length+' / 6 pairs</span>'+lives+'</div><div class="cards">'+s.order.map((v,i)=>{
 const done=s.found.includes(v),open=done||s.first===i||second===i
 return btn('card'+i,open?'<svg viewBox="'+crops[v].join(' ')+'"><image width="335" height="597" href="assets/spupi.jpg"/></svg>':icon('paw'),(open?'face ':'')+(done?'matched':''),'aria-label="Card '+(i+1)+(open?' '+['Sweepi','Snubi','Snorpi','Sbubi','Swobi','Spupi'][v]:'')+'" '+(done?'disabled':''))
 }).join('')+'</div></div>'
}
function pair(i){
 if(busy||s.first===i||s.found.includes(s.order[i]))return
 if(s.first===null){s.first=i;save();draw();return}
 const match=s.order[i]===s.order[s.first]
 if(!match)s.misses++
 busy=true;game.innerHTML=pairs(i)
 s.first=null
 if(match){
  s.found.push(s.order[i])
  tone(81)
  if(s.found.length===6)return win(390)
 }
 const lost=s.misses>=missLimit
 if(lost)Object.assign(s,newRound(s.order))
 // Save before the reveal ends so reloading cannot undo the second flip.
 save()
 const gameAtTap=s
 setTimeout(()=>{
  if(s!==gameAtTap)return
  busy=false
  draw()
  if(lost)popup('Good grief!','<img class="shuffle-bird" src="assets/bird.svg" alt=""><p>Woodstock shuffled the cards. You’ve got '+missLimit+' fresh lives to find all six pairs!</p>','close','Try again')
  else if(s.misses===missLimit-1&&!match)toast('One more miss and the cards reshuffle!')
 },match?390:850)
}
function win(delay=0){
 const completed=s
 s.inPuzzle=false;s.level++;wrong=false;s.code='';s.view='letter'
 const reveal=()=>{
  if(completed!==s)return
  busy=false
  ;[72,76,79,84].forEach((n,i)=>tone(n,.55,.09,i*.14))
  go('letter')
 }
 if(!delay)return reveal()
 // Save immediately, but leave the last puzzle visible for a moment.
 save();busy=true;setTimeout(reveal,delay)
}
const words=[
 ['NAP',1,0,1,'A short snooze on a doghouse roof'],
 ['LUCY',3,4,1,'She always pulls the football away'],
 ['WOODSTOCK',7,36,1,'Snoopy’s little yellow friend'],
 ['BEAGLE',8,55,1,'Snoopy’s breed'],
 ['HEART',10,74,1,'What beats faster when you hear sleigh bells on the roof?'],
 ['PIANO',2,2,9,'The instrument Schroeder plays'],
 ['LINUS',3,4,9,'Lucy’s little brother with a blanket'],
 ['COOKIE',4,17,9,'A chocolate chip treat'],
 ['PAWS',5,18,9,'Feet that leave prints on the floor'],
 ['LOVE',6,33,9,'The missing word in “Made with ___” on a handmade gift'],
 ['ACE',9,57,9,'The World War I Flying ___']
].map(([word,no,start,step,clue])=>({word,no,start,clue,dir:step===1?'Across':'Down',cells:[...word].map((_,i)=>start+step*i)}))
const answers={}
words.forEach(w=>w.cells.forEach((v,i)=>answers[v]=w.word[i]))
function cross(){
 const w=words[s.word]
 let html=''
 for(let i=0;i<81;i++){
  const no=words.find(q=>q.start===i)?.no
  html+=answers[i]?btn('cell'+i,(no?'<small>'+no+'</small>':'')+(s.letters[i]||''),((s.cell===i?'sel':w.cells.includes(i)?'peer':'')+(wrong&&s.letters[i]&&s.letters[i]!==answers[i]?' bad':'')),'aria-label="Square '+(i+1)+'"'):'<div></div>'
 }
 return playTop()+'<section class="split"><div class="grid cross">'+html+'</div><article class="controls"><h2>Crossword</h2><div class="clue">'+btn('prev','‹','','aria-label="Previous clue"')+'<div><b>'+w.no+' '+w.dir+' · '+w.word.length+' letters</b><p>'+w.clue+'</p></div>'+btn('next','›','','aria-label="Next clue"')+'</div><div class="keys">'+['QWERTYUIOP','ASDFGHJKL','ZXCVBNM'].map((r,i)=>'<div>'+[...r].map(c=>btn('key'+c,c)).join('')+(i===2?btn('del',icon('erase'),'','aria-label="Backspace"'):'')+'</div>').join('')+'</div>'+actions()+'</article></section>'
}
function actions(){return '<div class="actions">'+btn('check',icon('check')+'Check')+btn('hint',icon('hint')+'Hint')+'</div>'}
function wordSelect(n){
 s.word=(n+words.length)%words.length
 const w=words[s.word];s.cell=w.cells.find(i=>!s.letters[i])??w.start
}
function typeLetter(c){
 let w=words[s.word],idx=w.cells.indexOf(s.cell)
 if(!c){
  if(!s.letters[s.cell]&&idx>0)s.cell=w.cells[idx-1]
  delete s.letters[s.cell]
 }else{
  s.letters[s.cell]=c
  if(Object.keys(answers).every(i=>answers[i]===s.letters[i]))return win()
  if(idx<w.cells.length-1)s.cell=w.cells[idx+1]
  else for(let j=1;j<=words.length;j++){
   let n=(s.word+j)%words.length
   if(words[n].cells.some(i=>!s.letters[i])){wordSelect(n);break}
  }
 }
}
const peer=(a,b)=>a%9===b%9||Math.floor(a/9)===Math.floor(b/9)||(Math.floor(a/27)===Math.floor(b/27)&&Math.floor(a%9/3)===Math.floor(b%9/3))
function sudoku(){
 let html=s.board.map((v,i)=>{
  const fixed=given[i]!=='0',cl=(i===s.pick?'sel':v!=='0'&&v===s.board[s.pick]?'same':peer(i,s.pick)?'peer':'')+(fixed?' fixed':'')+(wrong&&v!=='0'&&v!==solution[i]?' bad':'')
  return btn('pick'+i,v==='0'?'<span>'+[...'123456789'].map(n=>'<i>'+(s.notes[i].includes(n)?n:'')+'</i>').join('')+'</span>':v,cl,'aria-label="Row '+(1+Math.floor(i/9))+', column '+(1+i%9)+', '+(v==='0'?'blank':v)+'"')
 }).join('')
 return playTop()+'<section class="split"><div class="grid sudoku">'+html+'</div><article class="controls"><h2>Sudoku</h2><p>Medium–hard &nbsp; · &nbsp; '+s.board.filter(x=>x==='0').length+' squares left</p><div class="numbers">'+[...'123456789'].map(n=>btn('num'+n,n)).join('')+'</div><div class="actions">'+btn('undo',icon('undo')+'Undo','',s.undo.length?'':'disabled')+btn('num0',icon('erase')+'Erase')+btn('pencil',icon('pencil')+'Notes',s.pencil?'active':'','aria-pressed="'+s.pencil+'"')+'</div>'+actions()+'</article></section>'
}
function number(n,hint=false){
 let i=s.pick
 if(given[i]!=='0')return toast('Choose a square without a printed number.')
 s.undo.push([s.board.slice(),s.notes.slice(),i])
 if(s.undo.length>100)s.undo.shift()
 if(s.pencil&&n!=='0'&&!hint){
  s.board[i]='0'
  s.notes[i]=s.notes[i].includes(n)?s.notes[i].replace(n,''):s.notes[i]+n
 }else{
  s.board[i]=n;s.notes[i]=''
  if(n!=='0')s.notes=s.notes.map((v,j)=>peer(i,j)?v.replace(n,''):v)
 }
 if(s.board.join('')===solution)win()
}

const bulbs=Array.from({length:9},(_,i)=>i)
function isLit(i){
 return s.lightMoves.reduce((lit,j)=>{
  const distance=Math.abs(i%3-j%3)+Math.abs(Math.floor(i/3)-Math.floor(j/3))
  return distance<=1?!lit:lit
 },false)
}
function lights(){
 const colors=['#ff735f','#ffda42','#73efd4','#89ceff','#ffdb51','#ff7783','#7ff7c5','#ffa864','#98bdff']
 const board=bulbs.map(i=>{
  const on=isLit(i)
  const lamp='<svg viewBox="0 0 100 110" aria-hidden="true"><path d="M50 0v26" stroke="#1b2122" stroke-width="5"/><rect x="36" y="12" width="28" height="22" rx="6" fill="#6a9981" stroke="#162b36" stroke-width="4"/><path d="M39 21h22" stroke="#162b36" stroke-width="3"/><path class="glass" d="M38 31Q18 45 21 67Q23 88 50 99Q78 88 79 66Q82 46 62 31Z" stroke="#152232" stroke-width="4"/><path d="M33 59q1-10 9-16" fill="none" stroke="#fff" opacity=".8" stroke-linecap="round" stroke-width="6"/>'+(on?'<path d="m50 50 5 10 11 2-8 8 2 11-10-6-10 6 2-11-8-8 11-2Z" fill="#fffdf3"/>':'')+'</svg>'
  return btn('lamp'+i,lamp,on?'lit':'','style="--glow:'+colors[i]+'" aria-label="Bulb '+(i+1)+'" aria-pressed="'+on+'"')
 }).join('')
 return playTop()+'<section class="split"><div class="bulbs">'+board+'</div><article class="controls"><h2>Christmas lights</h2><p>Light all nine bulbs. Tap one to switch it and its neighbors above, below, left and right.</p><p class="small">'+bulbs.filter(isLit).length+' of 9 lit</p><div class="actions">'+btn('unlight',icon('undo')+'Undo','',s.lightMoves.length?'':'disabled')+btn('relight','Try again')+btn('lightHint',icon('hint')+'Hint')+'</div></article></section>'
}
function lightHint(){
 // Each tap cancels a previous tap on that bulb. The corners and center light the whole board.
 const next=bulbs.find(i=>s.lightMoves.filter(n=>n===i).length%2!==Number(i%2===0))
 document.querySelectorAll('.suggest').forEach(el=>el.classList.remove('suggest'))
 $('[data-a="lamp'+next+'"]').classList.add('suggest')
 toast('Try the bulb with the yellow ring.')
}
function finish(){
 return header()+'<div class="greeting"><h2>Merry Christmas!</h2><p>You brought Snoopy home just in time.</p></div>'+
 '<div class="reunion"><img class="cabin" src="assets/christmas-house.svg" alt="The doghouse with its Christmas star"><svg class="friend" viewBox="225 195 530 590" role="img" aria-label="Charlie Brown smiling and waving" style="position:absolute;height:auto;overflow:hidden"><defs><filter id="paperWhite" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 -7 0 6.85"/></filter></defs><image href="assets/happy.jpg" width="980" height="980" filter="url(#paperWhite)"/></svg><img class="beagle" src="assets/snoopy.png" alt="Snoopy, safe at home"><img class="buddy" src="assets/bird.svg" alt="Woodstock perched on Snoopy’s head">'+heart+'</div>'+
 '<div class="snowfall" aria-hidden="true"></div>'+round('read','Back to the book','book')
}
let currentURL,zoom=false,swipe
function book(){
 const count=s.page<=69?'Page '+s.page+' / 69':'Parts '+(s.page-69)+' / 3'
 return header(s.page<=69?'The secret book':'Parts list')+'<section class="reader"><div id="frame"><div id="paper">Opening…</div></div><div class="bar">'+btn('previous','Previous','',s.page===1?'disabled':'')+btn('zoom',icon('zoom'),'','aria-label="Zoom"')+'<span>'+count+'</span>'+btn('bookmark',icon('book'),'','aria-label="Bookmark and inventory"')+btn('forward',s.page===69?'Finish':s.page===72?'Back to build':'Next','active')+'</div></section>'
}
async function loadBook(request,old,dir){
 const frame=$('#frame')
 if(old&&dir)$('#paper').replaceChildren(old)
 try{
  if(!secret)throw Error('key')
  const bytes=Uint8Array.from(atob(secret.replaceAll('-','+').replaceAll('_','/')+'='),c=>c.charCodeAt(0))
  const key=await crypto.subtle.importKey('raw',bytes,'AES-GCM',false,['decrypt'])
  let res=await fetch('pages/'+s.page+'.bin?v=9')
  if(!res.ok)throw Error('fetch')
  let data=await res.arrayBuffer()
  let plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:data.slice(0,12)},key,data.slice(12))
  let img=new Image()
  img.src=URL.createObjectURL(new Blob([plain],{type:'image/jpeg'}))
  img.alt='Building instructions, page '+s.page;img.draggable=false
  await img.decode()
  if(request!==renderId){URL.revokeObjectURL(img.src);return}
  if(currentURL){const used=currentURL;setTimeout(()=>URL.revokeObjectURL(used),800)}
  currentURL=img.src
  const paper=$('#paper')
  paper.replaceChildren(img)
  if(old&&dir&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   paper.append(old);old.className=dir>0?'out':'out reverse'
   setTimeout(()=>old.remove(),540)
  }
  frame.ontouchstart=e=>{swipe=!zoom&&e.touches.length===1?[e.touches[0].clientX,e.touches[0].clientY]:null}
  frame.ontouchmove=e=>{if(e.touches.length>1)swipe=null}
  frame.ontouchend=e=>{
   if(!swipe||zoom)return
   const x=e.changedTouches[0].clientX-swipe[0],y=e.changedTouches[0].clientY-swipe[1];swipe=null
   if(Math.abs(x)>55&&Math.abs(x)>Math.abs(y)*1.5)act(x<0?'forward':'previous')
  }
 }catch(e){
  if(request!==renderId)return
  const keyIssue=e.message==='key'||e.name==='OperationError'
  $('#paper').innerHTML='<div class="retry">'+(keyIssue?'Scan the original gift QR code on this device to open your book.':'This page didn’t load. Check your connection.')+'<br>'+btn('retry','Try again')+'</div>'
 }finally{if(request===renderId)busy=false}
}
function turn(n){
 if(n<1||n>72||n===s.page)return
 const dir=n-s.page
 if(s.page<=69)s.returnPage=s.page
 s.page=n;if(n<=69)s.furthest=Math.max(n,s.furthest)
 modal.close();save();draw(dir)
}
function draw(dir=0){
 renderId++
 const old=$('#paper img')
 if(s.view==='book'&&!s.unlocked)s.view='letter'
 if(s.view==='play'&&s.level>=names.length)s.view='letter'
 game.className=s.view
 game.innerHTML=({home:cover,letter,play:[pairs,cross,sudoku,lights][s.level],book,finish})[s.view]()
 if(s.view==='book'){busy=true;zoom=false;loadBook(renderId,old,dir)}
}
// A snapshot is kept in the URL fragment. Only the current puzzle needs its board.
const portableViews=['home','letter','play','book','finish']
function snapshot(){
 const common=[s.level,portableViews.indexOf(s.view),+!!s.inPuzzle]
 let board
 switch(s.level){
  case 0:board=[s.order.join(''),s.found.join(''),s.first,s.misses];break
  case 1:board=[Object.keys(answers).map(i=>s.letters[i]||'-').join(''),s.cell,s.word];break
  case 2:{
   const notes=s.notes.map(str=>[...str].reduce((mask,n)=>mask|(1<<(+n-1)),0).toString(36)).join('.')
   board=[s.board.join(''),notes,s.pick,+s.pencil];break
  }
  case 3:{
   const moves=s.lightMoves
   board=[(moves.length<=64?moves:bulbs.filter(i=>moves.filter(x=>x===i).length%2)).join('')];break
  }
  case 4:board=[s.code,+s.unlocked,s.page,s.furthest,s.returnPage||s.furthest];break
 }
 return btoa(JSON.stringify([...common,...board])).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
}
function restoreSnapshot(value){
 function check(test){if(!test)throw Error('Invalid snapshot')}
 const index=(n,count)=>Number.isInteger(n)&&n>=0&&n<count
 const matches=(s,re)=>typeof s==='string'&&re.test(s)
 check(matches(value,/^[\w-]{1,640}$/))
 const [level,v,inPuzzle,a,b,c,d,e]=JSON.parse(atob(value.replaceAll('-','+').replaceAll('_','/')))
 check(index(level,5)&&index(v,5)&&index(inPuzzle,2))
 const view=portableViews[v]
 const next={...newGame(),level,view,started:true,inPuzzle:!!inPuzzle,themePlayed:true,music:s.music,resetAt:s.resetAt}
 check(v<3||level===4&&b===1)
 check(view!=='play'||level<4)
 switch(level){
  case 0:
   check(matches(a,/^[0-5]{12}$/)&&[...a].sort().join('')==='001122334455')
   check(matches(b,/^[0-5]{0,5}$/)&&new Set(b).size===b.length&&index(d,missLimit))
   check(c===null||index(c,12)&&!b.includes(a[c]))
   Object.assign(next,{order:[...a].map(Number),found:[...b].map(Number),first:c,misses:d});break
  case 1:{
   const cells=Object.keys(answers)
   check(matches(a,/^[A-Z-]+$/)&&a.length===cells.length&&index(c,words.length)&&words[c].cells.includes(b))
   cells.forEach((cell,j)=>{if(a[j]!=='-')next.letters[cell]=a[j]})
   next.cell=b;next.word=c;break
  }
  case 2:{
   check(matches(a,/^[0-9]{81}$/)&&[...given].every((n,i)=>n==='0'||n===a[i])&&index(c,81)&&index(d,2))
   const masks=b.split('.')
   check(masks.length===81)
   next.notes=masks.map(m=>{
    const bits=parseInt(m,36)
    check(index(bits,512)&&bits.toString(36)===m)
    return [...'123456789'].filter((_,i)=>bits&(1<<i)).join('')
   })
   next.board=[...a];next.pick=c;next.pencil=!!d;break
  }
  case 3:
   check(matches(a,/^[0-8]{0,64}$/));next.lightMoves=[...a].map(Number);break
  case 4:
   check(matches(a,/^[0-9]{0,4}$/)&&index(b,2)&&index(c-1,72)&&index(d-1,69)&&index(e-1,69)&&[c,d,e].every(Number.isInteger))
   Object.assign(next,{code:a,unlocked:!!b,page:c,furthest:d,returnPage:e});break
 }
 return next
}
function showTransfer(){
 if(!secret)return popup('Gift link needed','<p>Scan the QR code on your gift card in this browser first. Your progress will stay here.</p>')
 const qr=qrcode(0,'M')
 qr.addData(location.origin+location.pathname+'#'+secret+'.'+snapshot())
 qr.make()
 popup('Play on another device','<div class="transfer"><div class="scan" role="img" aria-label="Private QR code for your saved game">'+qr.createSvgTag(4,16)+'</div><p>Scan with the camera on your other device, then tap <b>Continue here</b>.</p><p class="small">This copies your progress once. Keep this code private.</p></div>','close','Done')
}
let incoming
function offerTransfer(){
 const hash=location.hash
 if(!hash.includes('.'))return opening()
 history.replaceState(null,'',location.pathname+location.search+(secret?'#'+secret:''))
 try{
  const match=hash.match(/^#([\w-]{43})\.([\w-]+)$/)
  const next=restoreSnapshot(match[2])
  incoming={key:match[1],next}
  const place=next.view==='finish'?'Merry Christmas!':next.unlocked?(next.page>69?'Parts list':'Page '+next.page):names[next.level]||'The secret book'
  popup('Continue here?','<p>'+place+'</p><p class="small">Your other device keeps its copy.'+(s.started?' This will replace your saved game on this device.':'')+'</p>','accept-game','Continue here',btn('close','Cancel','quiet'))
 }catch{
  popup('Couldnâ€™t read this code','<p>Scan a fresh code from the other device. Your saved game is unchanged.</p>')
 }
}
function acceptTransfer(){
 if(!incoming)return
 const {key,next}=incoming
 incoming=null
 secret=key
 history.replaceState(null,'',location.pathname+location.search+'#'+secret)
 try{localStorage.setItem('gift-key',secret)}catch{$('#warning').hidden=false}
 s=next
 setTrack(true);music(true)
 go(s.view)
}

function help(){
 let text='Help Charlie Brown and Woodstock find Snoopy. Each puzzle gives you one digit for the lock on a mysterious book.'
 if(s.view==='play')text=[
 'Turn over two cards at a time. Each wrong pair costs one heart. Lose all '+missLimit+' hearts and the cards reshuffle for a new round. Find all six pairs to earn the first digit.',
 'Tap a square to choose a word. Tap again at a crossing to switch direction. Use the buttons beside the clue to move between words. Check marks mistakes in red. Hint fills one letter.',
 'Use 1 through 9 once in every row, column and outlined box. Tap a square, then a digit. Notes lets you pencil in possibilities. Check marks mistakes in red. Hint fills one square.',
 'Each tap flips a cross of lights. Diagonal neighbors stay the same. Tap a bulb twice to undo its effect. A star means the bulb is on. Try again resets just the lights.'
 ][s.level]
 if(s.view==='finish')text='Merry Christmas! The book in the bottom corner takes you back to your last page.'
 if(s.view==='book')text='Swipe left or right to turn a page. Tap the magnifier to zoom, then drag to look around. The book button opens your bookmark and parts list.'
 popup('A little help',(s.started?btn('transfer','Transfer game','transfer-button'):'')+'<p>'+text+'</p><p class="small">Progress saves in this browser. Private tabs and clearing site data can erase it.</p>','close','Got it','<div class="actions">'+btn('story','Read the story','quiet')+btn('reset','Start over','quiet')+'</div>')
}
function resetGame(fresh){
 s=fresh
 busy=wrong=zoom=false
 swipe=null
 setTrack(false)
 music()
 if(currentURL){URL.revokeObjectURL(currentURL);currentURL=null}
 modal.close()
 draw()
 window.scrollTo(0,0)
 toast('')
 opening()
}
// Prevent another open game tab from restoring an old bookmark after a reset.
window.addEventListener('storage',e=>{
 if(e.key!==storeName||!e.newValue)return
 const fresh=JSON.parse(e.newValue)
 if(fresh.resetAt && fresh.resetAt!==s.resetAt && !fresh.started)resetGame(fresh)
})
function act(a){
 if(a!=='music'&&s.music)music(true)
 if(a==='close'){incoming=null;modal.close();return}
 if(a==='accept-game')return acceptTransfer()
 if(a==='transfer')return showTransfer()
 if(a==='reset'){
  modal.close()
  return popup('Start from the beginning?','<p>This will clear your puzzles, code and bookmark in this browser. The gift link will still work.</p>','close','Keep playing',btn('confirm-reset','Erase progress and restart','quiet danger'))
 }
 if(a==='confirm-reset'){
  resetGame({...newGame(),resetAt:Date.now()})
  save()
  return
 }
 if(busy&&a!=='home'&&a!=='music'&&a!=='help')return
 if(busy&&game.classList.contains('play'))return
 if(a==='music'){
  s.music=!s.music;music(true);save()
  document.querySelectorAll('[data-a=music]').forEach(b=>b.outerHTML=soundButton())
  return
 }
 tone(68,.11,.027)
 if(a==='help')return help()
 if(a==='library'){
  if(s.level===names.length)return go('letter')
  return popup('The book is locked',lockedCover()+'<p>'+s.level+' of 4 digits found. Each puzzle reveals one digit of the code.</p>'+stamps(),'close',s.view==='play'?'Back to the puzzle':'Back to the search')
 }
 if(a==='mail')return popup('','<p lang="cs">Vím, jak máš ráda Snupiho. A tak když mi jeden malý žlutý ptáček pošeptal, že se Snupi ztratil, a poprosil mě o pomoc, hned jsem věděl, že budeš chtít přiložit ruku k dílu.</p><p lang="cs">Pomůžeš nám ho najít? ♥</p>','close','ANO!')
 if(a==='discover')return discover()
 if(a==='story')return story()
 if(a==='home'){busy=false;wrong=false;return go('home')}
 if(a==='start'){
  let target=s.unlocked?'book':s.started&&s.inPuzzle&&s.level<names.length?'play':'letter'
  s.started=true;return go(target)
 }
 if(a==='play'){s.started=true;s.inPuzzle=true;return go('play')}
 if(a==='open'){
  if(s.level!==names.length||s.code!==digits){s.code='';save();draw();return toast('Try the four digits from left to right.')}
  s.unlocked=true;return go('book')
 }
 if(a==='read'||a==='retry')return go('book')
 if(a==='zoom'){
  zoom=!zoom;$('#frame').classList.toggle('zoom',zoom)
  $('[data-a="zoom"]').classList.toggle('active',zoom)
  return
 }
 if(a==='previous')return turn(s.page===70?s.returnPage||s.furthest:s.page-1)
 if(a==='forward'){
  if(s.page===69)return go('finish')
  return turn(s.page===72?s.returnPage||s.furthest:s.page+1)
 }
 if(a==='bookmark')return popup('Your bookmark','<p class="small">Build designed by ZengogoBrick</p><p>You’ve reached page '+s.furthest+' of the build. Your place saves with every turn.</p><div class="actions">'+btn('latest','Page '+s.furthest)+btn('parts','Parts list')+'</div>','close','Keep reading')
 if(a==='parts')return s.page===70?modal.close():turn(70)
 if(a==='latest')return s.page===s.furthest?modal.close():turn(s.furthest)
 if(a.startsWith('lamp')){
  s.lightMoves.push(+a.slice(4))
  toast('')
  if(bulbs.every(isLit)){
   draw()
   return win(650)
  }
 }else if(a==='lightHint')return lightHint()
 else if(a==='unlight')s.lightMoves.pop()
 else if(a==='relight')s.lightMoves=[]
 else if(a.startsWith('pin')){if(s.code.length<digits.length)s.code+=a.slice(3)}
 else if(a==='back')s.code=s.code.slice(0,-1)
 else if(a.startsWith('card'))return pair(+a.slice(4))
 else if(a==='check'){
  wrong=true
  let errors=s.level===1?Object.keys(s.letters).filter(i=>s.letters[i]!==answers[i]):s.board.filter((v,i)=>v!=='0'&&v!==solution[i])
  toast(errors.length?'Take another look at the red squares.':'All good so far!')
 }else if(a==='hint'){
  let answersLeft=s.level===1?[...words[s.word].cells,...Object.keys(answers).map(Number)].filter(i=>answers[i]!==s.letters[i]):s.board.map((_,i)=>i).filter(i=>s.board[i]!==solution[i])
  let current=s.level===1?s.cell:s.pick,i=answersLeft.includes(current)?current:answersLeft[0]
  if(i===undefined)return
  if(s.level===1){
   if(!words[s.word].cells.includes(i))s.word=words.findIndex(w=>w.cells.includes(i))
   s.cell=i;typeLetter(answers[i])
  }else{s.pick=i;number(solution[i],true)}
 }else if(a.startsWith('pick'))s.pick=+a.slice(4)
 else if(a.startsWith('num'))number(a.slice(3))
 else if(a==='pencil')s.pencil=!s.pencil
 else if(a==='undo'&&s.undo.length)[s.board,s.notes,s.pick]=s.undo.pop()
 else if(a.startsWith('cell')){
  const i=+a.slice(4),list=words.map((_,j)=>j).filter(j=>words[j].cells.includes(i))
  if(i===s.cell||!list.includes(s.word))s.word=list.find(j=>j!==s.word)??list[0]
  s.cell=i
 }else if(a==='next'||a==='prev')wordSelect(s.word+(a==='next'?1:-1))
 else if(a.startsWith('key'))typeLetter(a.slice(3))
 else if(a==='del')typeLetter('')
 else return
 save();draw()
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-a]')
 if(b&&!b.disabled)act(b.dataset.a)
 else if(s.music&&player.paused)music(true)
})
document.addEventListener('keydown',e=>{
 if(modal.open||e.altKey||e.ctrlKey||e.metaKey||busy)return
 const k=e.key,back=k==='Backspace'||k==='Delete'
 let a=''
 if(s.view==='book')a=k==='ArrowRight'?'forward':k==='ArrowLeft'?'previous':''
 if(s.view==='letter'&&s.level===names.length)a=/^\d$/.test(k)?'pin'+k:back?'back':k==='Enter'?'open':''
 if(s.view==='play'&&s.level===1)a=/^[a-z]$/i.test(k)?'key'+k.toUpperCase():back?'del':''
 if(s.view==='play'&&s.level===2){
  a=/^\d$/.test(k)?'num'+k:back?'num0':''
  const shift={ArrowLeft:-1,ArrowRight:1,ArrowUp:-9,ArrowDown:9}[k]
  if(shift)a='pick'+((s.pick+shift+81)%81)
 }
 if(a){e.preventDefault();act(a)}
})
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)audio?.suspend()
 else if(s.music)audio?.resume()
 music()
})
setTrack(s.themePlayed)
music()
save();draw()
offerTransfer()
