FUZZ='''<filter id="fz" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="3.2" xChannelSelector="R" yChannelSelector="G" result="d"/>
<feTurbulence type="fractalNoise" baseFrequency="2.2" numOctaves="2" seed="8" result="t"/><feColorMatrix in="t" type="matrix" values="0 0 0 0 .35  0 0 0 0 .25  0 0 0 0 .2  0 0 0 -1.1 .62" result="ta"/><feComposite in="ta" in2="d" operator="in" result="tx"/><feMerge><feMergeNode in="d"/><feMergeNode in="tx"/></feMerge></filter>
<filter id="sh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="1.2" stdDeviation="1" flood-color="#5a3c28" flood-opacity=".25"/></filter>'''
def eyes(y,dx=9,cx=50):
  return f'''<ellipse cx="{cx-dx}" cy="{y}" rx="3.1" ry="3.6" fill="#2b2128"/><ellipse cx="{cx+dx}" cy="{y}" rx="3.1" ry="3.6" fill="#2b2128"/><circle cx="{cx-dx-1}" cy="{y-1.4}" r="1.1" fill="#fff"/><circle cx="{cx+dx-1}" cy="{y-1.4}" r="1.1" fill="#fff"/>
<ellipse cx="{cx-dx-5}" cy="{y+6}" rx="5" ry="3" fill="#f4a6b4" opacity=".7"/><ellipse cx="{cx+dx+5}" cy="{y+6}" rx="5" ry="3" fill="#f4a6b4" opacity=".7"/>'''
RING='''<circle cx="50" cy="7" r="6" fill="none" stroke="#c9a75e" stroke-width="2"/><circle cx="50" cy="7" r="6" fill="none" stroke="#f3e2ae" stroke-width=".7" stroke-dasharray="3 4"/>
<g fill="none" stroke="#c9a75e" stroke-width="1.6"><ellipse cx="50" cy="16" rx="1.6" ry="2.6"/><ellipse cx="50" cy="21" rx="1.6" ry="2.6"/></g>'''
bunny=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 150"><defs>{FUZZ}<radialGradient id="c" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#fffaf3"/><stop offset=".6" stop-color="#f6ece0"/><stop offset="1" stop-color="#dccbb8"/></radialGradient>
<radialGradient id="p" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#f8c9d2"/><stop offset="1" stop-color="#e9a9b8"/></radialGradient><linearGradient id="bw" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#cdb6e6"/><stop offset="1" stop-color="#a98ccc"/></linearGradient></defs>
{RING}<g filter="url(#sh)"><g filter="url(#fz)">
<ellipse cx="36" cy="44" rx="9" ry="22" transform="rotate(-16 36 44)" fill="url(#c)"/><ellipse cx="66" cy="46" rx="9" ry="21" transform="rotate(24 66 46)" fill="url(#c)"/>
<ellipse cx="50" cy="120" rx="25" ry="23" fill="url(#c)"/><ellipse cx="27" cy="113" rx="7" ry="9" transform="rotate(30 27 113)" fill="url(#c)"/><ellipse cx="73" cy="113" rx="7" ry="9" transform="rotate(-30 73 113)" fill="url(#c)"/>
<ellipse cx="38" cy="140" rx="9" ry="6" fill="url(#c)"/><ellipse cx="62" cy="140" rx="9" ry="6" fill="url(#c)"/>
<ellipse cx="50" cy="80" rx="31" ry="27" fill="url(#c)"/></g>
<ellipse cx="36" cy="44" rx="4" ry="14" transform="rotate(-16 36 44)" fill="url(#p)" opacity=".85"/><ellipse cx="66" cy="46" rx="4" ry="13" transform="rotate(24 66 46)" fill="url(#p)" opacity=".85"/>
<ellipse cx="38" cy="141" rx="4" ry="2.6" fill="#f2b8c4"/><ellipse cx="62" cy="141" rx="4" ry="2.6" fill="#f2b8c4"/>
{eyes(80)}<path d="M47.5 86.5 l2.5 2 2.5-2" fill="none" stroke="#6b4a52" stroke-width="1.2" stroke-linecap="round"/><ellipse cx="50" cy="85.5" rx="1.8" ry="1.3" fill="#e58a9c"/>
<g transform="translate(57 57) rotate(8) scale(.85)"><path d="M0 0 L-12 -7 Q-14 0 -12 7 Z M0 0 L12 -7 Q14 0 12 7 Z" fill="url(#bw)"/><circle r="3.2" fill="#b39ad6"/><path d="M-1 2 L-5 12 M1 2 L5 11" stroke="#a98ccc" stroke-width="2.4" stroke-linecap="round"/></g>
<path d="M44 108 q6 5 12 0" fill="none" stroke="#e3d2c0" stroke-width="1.2"/></g></svg>'''
bear=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 140"><defs>{FUZZ}<radialGradient id="c" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#e6c19b"/><stop offset=".6" stop-color="#cf9f74"/><stop offset="1" stop-color="#a87650"/></radialGradient>
<radialGradient id="m" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#fbeedd"/><stop offset="1" stop-color="#e7cfb2"/></radialGradient></defs>
{RING}<g filter="url(#sh)"><g filter="url(#fz)">
<circle cx="27" cy="42" r="11" fill="url(#c)"/><circle cx="73" cy="42" r="11" fill="url(#c)"/>
<ellipse cx="50" cy="108" rx="26" ry="25" fill="url(#c)"/><ellipse cx="25" cy="100" rx="8" ry="11" transform="rotate(28 25 100)" fill="url(#c)"/><ellipse cx="75" cy="100" rx="8" ry="11" transform="rotate(-28 75 100)" fill="url(#c)"/>
<ellipse cx="36" cy="130" rx="10" ry="8" fill="url(#c)"/><ellipse cx="64" cy="130" rx="10" ry="8" fill="url(#c)"/>
<ellipse cx="50" cy="64" rx="30" ry="26" fill="url(#c)"/><ellipse cx="50" cy="73" rx="12" ry="9" fill="url(#m)"/></g>
<circle cx="27" cy="42" r="5.5" fill="#f0c3c9" opacity=".8"/><circle cx="73" cy="42" r="5.5" fill="#f0c3c9" opacity=".8"/>
{eyes(62,11)}<ellipse cx="50" cy="69.5" rx="3.6" ry="2.6" fill="#4a3028"/><path d="M50 72 v2.5 M46.5 75 q3.5 3 7 0" fill="none" stroke="#4a3028" stroke-width="1.1" stroke-linecap="round"/>
<path d="M50 118 c-7-6-12-1-7 4 l7 6 7-6 c5-5 0-10-7-4z" fill="#f3a3b5" stroke="#fff" stroke-width=".8" stroke-dasharray="1.6 1.4"/>
<path d="M26 86 q24 12 48 0 l-2 7 q-22 9 -44 0z" fill="#b8a2dc"/><path d="M62 90 l7 14 l5-3 l-6-12z" fill="#a98ccc"/></g></svg>'''
# sheep: fluffy cloud body
import random
random.seed(4)
puffs=''.join(f'<circle cx="{50+math_x:.1f}" cy="{96+math_y:.1f}" r="{r:.1f}" fill="url(#w)"/>' for math_x,math_y,r in [(x,y,r) for x,y,r in [(-22,-4,12),(-12,-14,13),(2,-17,13),(16,-12,13),(24,0,12),(18,14,12),(4,18,13),(-12,16,12),(-22,8,11),(0,0,18)]])
hpuff=''.join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="url(#w)"/>' for x,y,r in [(40,46,8),(50,42,9),(60,46,8),(45,52,6),(55,52,6)])
sheep=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 135"><defs>{FUZZ.replace('scale="3.2"','scale="4.2"')}<radialGradient id="w" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset=".7" stop-color="#f6f0ea"/><stop offset="1" stop-color="#ddd2c8"/></radialGradient>
<radialGradient id="f" cx=".45" cy=".4" r=".75"><stop offset="0" stop-color="#f7e9dc"/><stop offset="1" stop-color="#e2cbb8"/></radialGradient></defs>
{RING}<g filter="url(#sh)"><rect x="36" y="112" width="7" height="16" rx="3" fill="#cdb7a6"/><rect x="57" y="112" width="7" height="16" rx="3" fill="#cdb7a6"/>
<g filter="url(#fz)">{puffs}</g>
<ellipse cx="30" cy="63" rx="9" ry="5" transform="rotate(-25 30 63)" fill="url(#f)"/><ellipse cx="70" cy="63" rx="9" ry="5" transform="rotate(25 70 63)" fill="url(#f)"/>
<ellipse cx="50" cy="66" rx="17" ry="18" fill="url(#f)"/><g filter="url(#fz)">{hpuff}</g>
{eyes(66,7)}<path d="M47.5 74 q2.5 2.2 5 0" fill="none" stroke="#7a5a52" stroke-width="1.1" stroke-linecap="round"/>
<path d="M36 82 q14 7 28 0" fill="none" stroke="#c9b3e4" stroke-width="3.2" stroke-linecap="round"/><circle cx="50" cy="88" r="4.4" fill="#e8c56a" stroke="#b8923e" stroke-width=".8"/><path d="M48 88 h4" stroke="#8a6a2a" stroke-width=".8"/></g></svg>'''
fig=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 150"><defs><radialGradient id="hd" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="#efe3fb"/><stop offset=".55" stop-color="#c9b1e8"/><stop offset="1" stop-color="#9a7fc4"/></radialGradient>
<radialGradient id="sk" cx=".42" cy=".38" r=".7"><stop offset="0" stop-color="#fff3ea"/><stop offset="1" stop-color="#f3d6c6"/></radialGradient><linearGradient id="dr" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fbf6ef"/><stop offset="1" stop-color="#e4d8cb"/></linearGradient>
<linearGradient id="bs" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#d9cfe6"/><stop offset="1" stop-color="#b3a5c8"/></linearGradient>
<filter id="sh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="1.5" stdDeviation="1.3" flood-color="#3c2a40" flood-opacity=".3"/></filter></defs>
<g filter="url(#sh)"><ellipse cx="50" cy="141" rx="26" ry="6" fill="url(#bs)"/><rect x="24" y="136" width="52" height="5" fill="#c4b8d6"/><ellipse cx="50" cy="136" rx="26" ry="6" fill="#e6def0"/>
<path d="M36 96 Q50 88 64 96 L70 128 Q50 136 30 128 Z" fill="url(#dr)"/><path d="M33 120 q17 7 34 0" fill="none" stroke="#c9b1e8" stroke-width="2"/>
<ellipse cx="42" cy="132" rx="6" ry="4" fill="#9a7fc4"/><ellipse cx="58" cy="132" rx="6" ry="4" fill="#9a7fc4"/>
<ellipse cx="29" cy="104" rx="5" ry="8" transform="rotate(25 29 104)" fill="url(#hd)"/><ellipse cx="71" cy="104" rx="5" ry="8" transform="rotate(-25 71 104)" fill="url(#hd)"/>
<path d="M22 30 Q22 8 32 6 Q38 8 36 30 Z" fill="url(#hd)"/><path d="M64 30 Q62 8 68 6 Q78 8 78 30 Z" fill="url(#hd)"/>
<ellipse cx="50" cy="58" rx="34" ry="34" fill="url(#hd)"/><ellipse cx="50" cy="64" rx="24" ry="22" fill="url(#sk)"/>
<path d="M28 50 Q50 34 72 50 Q66 42 50 40 Q34 42 28 50Z" fill="#b59ad9"/>
<path d="M38 64 q4-5 8 0 M54 64 q4-5 8 0" fill="none" stroke="#4a3550" stroke-width="2" stroke-linecap="round"/>
<ellipse cx="36" cy="72" rx="5" ry="3" fill="#f4a6b4" opacity=".75"/><ellipse cx="64" cy="72" rx="5" ry="3" fill="#f4a6b4" opacity=".75"/><path d="M47 75 q3 2.5 6 0" fill="none" stroke="#a0606e" stroke-width="1.4" stroke-linecap="round"/>
<ellipse cx="34" cy="36" rx="8" ry="4" transform="rotate(-30 34 36)" fill="#fff" opacity=".55"/><circle cx="68" cy="44" r="2" fill="#fff" opacity=".6"/>
<g transform="translate(70 34)"><circle r="4" fill="#f3a3b5"/><circle cx="-5" cy="2" r="3" fill="#f7c0cc"/><circle cx="2" cy="5" r="2.6" fill="#fbe0e6"/></g></g></svg>'''
for n,v in [('bunny',bunny),('bear',bear),('sheep',sheep),('figure',fig)]:open(n+'.svg','w').write(v)
