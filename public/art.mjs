export function art(i){
const feature=[
`<circle cx="99" cy="54" r="19" fill="#ffd68a"/>
<path d="M0 83H152V136H0" fill="#83d9d1"/><path d="M0 91Q45 84 134 96L160 130H0" fill="#4bbfb4"/>
<path d="M0 91Q111 92 85 106T132 130H0" fill="#ffdf9f" stroke="#fff6dd" stroke-width="4"/>
<g fill="#087f73"><path d="M30 100Q56 65 48 38Q65 66 40 101" fill="#a76a3d"/>
<path d="M50 46Q15 42 17 72Q28 52 50 46Q27 59 39 78Q39 60 50 46Q65 51 73 73Q78 54 50 46Q78 40 89 55Q76 29 50 46Q66 19 85 24Q62 13 50 46Q49 14 23 17Q42 26 50 46Q21 23 7 46Q28 36 50 46"/>
<path d="M0 116V74Q14 81 13 99Q20 84 30 85L20 104Q33 96 48 104L29 116" /></g>
<path d="M84 28q5 -3 9 2q1 -6 7 -6m10 12q4 -2 7 2q1 -5 6 -4" fill="none" stroke="#30887d" stroke-width="2"/>
<path d="M82 87h24m-30 4h12m10 7h17m-21 7h10" stroke="white" stroke-linecap="round" stroke-width="2"/>`,
`<g transform="rotate(-9 67 72)">
<rect x="47" y="27" width="36" height="26" rx="8" fill="none" stroke="#8057cf" stroke-width="7"/>
<rect x="17" y="43" width="99" height="69" rx="14" fill="#8054d9"/>
<rect x="26" y="43" width="91" height="65" rx="13" fill="url(#kit)"/>
<path d="M71 62v27m-14 -14h28" stroke="white" stroke-width="12" stroke-linecap="round"/></g>
<g transform="rotate(28 117 98)"><rect x="107" y="76" width="19" height="42" rx="10" fill="white"/><path d="M107 98v-12a9.5 9.5 0 0 1 19 0v12" fill="#f7a5b8"/></g>
<path d="M26 25v14m-7 -7h14m72 0v10m-5 -5h10" stroke="#ba9af4" stroke-width="4" stroke-linecap="round"/>`,
`<circle cx="65" cy="72" r="47" fill="#467fe1"/><circle cx="70" cy="69" r="45" fill="url(#clock)"/><circle cx="70" cy="69" r="36" fill="#f9fdff"/>
<g stroke="#3267be" stroke-width="4" stroke-linecap="round"><path d="M70 46v23L86 80" fill="none"/><circle cx="70" cy="69" r="2"/></g>
<path d="M70 37v4m-32 28h4m56 0h4M70 97v4" stroke="#90b6fc" stroke-width="3"/>
<path d="M15 36l6 -8m4 -4l8 -6m73 4l9 9" stroke="#7fadf6" stroke-width="4" stroke-linecap="round"/>`]
return `<svg class="art" viewBox="0 0 165 135" aria-hidden="true"><defs><linearGradient id="kit" x2="0" y2="1"><stop stop-color="#c9adff"/><stop offset="1" stop-color="#9667ec"/></linearGradient><linearGradient id="clock" x2="0" y2="1"><stop stop-color="#9bcdff"/><stop offset="1" stop-color="#568ef0"/></linearGradient></defs>
<circle cx="59" cy="82" r="67" fill="currentColor" opacity=".07"/>
<path d="M0 79Q26 44 88 80T166 70V135H0" fill="currentColor" opacity=".12"/>
<path d="M0 117Q28 81 71 104T165 85V135H0" fill="currentColor" opacity=".16"/>
${i?'<path d="M13 110Q-3 82 4 69Q19 77 18 100Q21 82 36 78L22 109M107 107Q106 76 126 67L120 92Q132 78 151 84L126 110" fill="currentColor" opacity=".38"/>':''}
${feature[i]}</svg>`
}
