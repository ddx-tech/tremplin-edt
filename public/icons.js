const icons={
case:'M5 7h14q2 0 2 2v10q0 2-2 2H5q-2 0-2-2V9q0-2 2-2ZM8 7V5q0-2 2-2h4q2 0 2 2v2M3 12q9 4 18 0M12 13v3',
cal:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM7 3v4m10-4v4M3 10h18M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01',
people:'M4 8a4 4 0 1 0 8 0 4 4 0 1 0-8 0M2 20v-1q0-5 6-5t6 5v1M16 4a4 4 0 0 1 0 8m1 3q5 0 5 5',
help:'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M9 9a3 3 0 1 1 4.6 2.5Q12 12.5 12 14M12 17h.01',
down:'m7 10 5 5 5-5',left:'m14 6-6 6 6 6',right:'m10 6 6 6-6 6',plus:'M12 5v14M5 12h14',
download:'M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4',
search:'M3 10a7.5 7.5 0 1 0 15 0 7.5 7.5 0 1 0-15 0M16 16l5 5',
list:'M8 5h13M8 12h13M8 19h13M3 5h.3M3 12h.3M3 19h.3',
board:'M3 4h4v16H3zM10 4h4v11h-4zM17 4h4v14h-4z',more:'M5 12h.1M12 12h.1M19 12h.1',
sort:'M8 4v16m-4-4 4 4 4-4M16 20V4m-4 4 4-4 4 4',x:'M6 6l12 12M6 18 18 6',check:'m4 12 5 5L20 6',
edit:'M15 5l4 4M4 16 17 3q1-1 2 0l2 2q1 1 0 2L8 20l-5 1z',
trash:'M3 6h18M6 6l1 15h10l1-15M9 6V3h6v3M10 10v7m4-7v7',
clock:'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M12 6v6l4 2',
user:'M7 8a5 5 0 1 0 10 0A5 5 0 1 0 7 8M3 21q0-6 9-6t9 6',
file:'M5 3h9l5 5v13H5zM14 3v6h5M9 13h6m-6 4h4',print:'M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6z',
settings:'M3 7h5m4 0h9M3 17h10m4 0h4M8 5h4v4H8zM13 15h4v4h-4z',
backup:'M12 15V3m-5 5 5-5 5 5M4 15v4q0 2 2 2h12q2 0 2-2v-4',
note:'M4 4h16v12l-4 4H4zM8 9h8m-8 4h5'
}
function icon(n,s=19){return '<svg aria-hidden="true" width="'+s+'" height="'+s+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(n==='more'?3.8:1.85)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[n]+'"/></svg>'}
function art(k){
const shapes=[
'<g transform="rotate(-9 57 44)"><path fill="#6489ff" d="M22 27q0-5 5-5h17l7 7h32q5 0 5 6v33H22Z"/><rect x="30" y="16" width="45" height="45" rx="5" fill="#fff" transform="rotate(17 52 38)"/><path stroke="#9cb6ff" stroke-width="3" d="M42 25l25 8M41 31l15 5"/><path fill="url(#g0)" d="M22 68l-5-29q-1-5 5-5h58q4 0 5 5l4 25q1 7-6 7H28q-5 0-6-3"/><path stroke="white" stroke-width="3" stroke-linecap="round" d="M29 43h15"/></g>',
'<path d="M2 61c23 18 39-12 25-13S10 73 52 64" stroke="#9980ed" stroke-width="1.8" stroke-dasharray="4 4" fill="none"/><g transform="rotate(5 55 45)"><path d="M16 40 91 9 71 70 49 52l-10 9-1-15Z" fill="#af96ff"/><path d="M38 46 91 9 49 52 39 61Z" fill="#7351d8"/><path d="M47 51 91 9 71 70Z" fill="url(#g1)"/><path d="M16 40 91 9 38 46Z" fill="#a990ff"/></g>',
'<g transform="rotate(8 60 50)"><path fill="#ffc485" d="M62 32q26 0 26 18 0 9-7 14l3 10-13-6Q41 72 41 50q0-18 21-18"/></g><g transform="rotate(-9 44 34)"><path fill="url(#g2)" d="M44 13Q16 13 16 35q0 10 9 16l-4 12 15-7q36 5 36-21 0-22-28-22"/><path d="M32 35h.1M44 35h.1M56 35h.1" stroke="white" stroke-width="6" stroke-linecap="round"/></g>',
'<g transform="rotate(10 49 45)"><path fill="#83debd" d="M33 54 25 80l15-5 8 8 6-22 9 21 7-10 13 2-15-25Z"/><path fill="url(#g3)" d="M51 8l8 4 10 1 5 8 6 7-1 10v9l-8 6-6 8-10 1-9 3-8-5-10-3-3-9-5-8 3-10 1-9 9-5 7-6Z"/><path d="m37 36 9 9 17-19" stroke="white" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>']
let [a,b]=[['#7da6ff','#315aec'],['#a38aff','#7245e0'],['#ffb357','#fa7e31'],['#52d6ac','#0ca67b']][k]
return '<svg aria-hidden="true" viewBox="0 0 104 90" class="art"><defs><linearGradient id="g'+k+'" x1="0" x2=".5" y2="1"><stop stop-color="'+a+'"/><stop offset="1" stop-color="'+b+'"/></linearGradient></defs><g fill="'+a+'"><circle cx="94" cy="54" r="2.5"/><circle cx="9" cy="31" r="2"/><path d="m13 10 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z M88 19l2 6 6 2-6 2-2 6-2-6-6-2 6-2Z"/></g>'+shapes[k]+'</svg>'}
const brands=[
['#2258d9','<path d="M4 23 14 5h5L9 23Zm9 0 7-12 7 12Z"/>'],
['#0b9475','<path d="M12 5h6v7h7v6h-7v7h-6v-7H5v-6h7z"/>'],
['#f16a30','<circle cx="15" cy="15" r="9" stroke="white" stroke-width="4" fill="none"/><circle cx="15" cy="15" r="3"/>'],
['#783ee6','<path d="M4 10 15 4l11 6-11 6Zm0 5 3-2 8 5 8-5 3 2-11 7Zm0 5 3-2 8 5 8-5 3 2-11 7Z"/>'],
['#102847','<path d="m3 22 9-16 6 10 3-5 7 11h-5l-2-4-3 5-6-10-5 9Z"/>'],
['#d94467','<path d="M15 15Q-2 14 8 5q7-2 7 10Q16-1 25 8q2 7-10 7 17 1 7 10-7 2-7-10Q14 31 5 22q-2-7 10-7"/>'],
['#227995','<path d="M5 7h20v5H5zm0 7h14v4H5zm0 6h9v4H5z"/>'],
['#ab5632','<path d="M5 24V13L15 4l10 9v11h-7v-9h-6v9z"/>']]
function logo(r){let b=brands[r.brand];return b?'<span class="logo" style="background:'+b[0]+'"><svg viewBox="0 0 30 30" width="29" fill="white" aria-hidden="true">'+b[1]+'</svg></span>':'<span class="logo">'+esc(initials(r.company))+'</span>'}
