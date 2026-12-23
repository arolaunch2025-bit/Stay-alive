import { useEffect, useState } from 'react'
import type { SolarDay } from './planetary'
import type { Planet } from './planetary'

type LunarState = { age:number; illumination:number; name:string }
type Props = { now:Date; day:SolarDay; lunar:LunarState }

const TAU=Math.PI*2
const MONTHS=['MAR','AVR','MAI','JUN','JUL','AOÛ','SEP','OCT','NOV','DÉC','JAN','FÉV']
const ZODIAC=['♈','♉','♊','♋','♌','♍','♎','♏','♐','♑','♒','♓']
const MOON=['🌑','🌒','🌓','🌔','🌕','🌖','🌗','🌘']
const WEEK:[string,Planet][]=[['☉','Soleil'],['☽','Lune'],['♂','Mars'],['☿','Mercure'],['♃','Jupiter'],['♀','Vénus'],['♄','Saturne']]
const CHALDEAN:Planet[]=['Saturne','Jupiter','Mars','Soleil','Vénus','Mercure','Lune']

function point(cx:number,cy:number,r:number,angle:number){
  const a=angle*Math.PI/180
  return {x:cx+Math.cos(a)*r,y:cy+Math.sin(a)*r}
}
function labelAt(r:number,index:number,count:number,offset=0){
  const angle=-90+offset+(index/count)*360
  return point(210,210,r,angle)
}
function angleForDate(date:Date){
  const year=date.getFullYear()
  const start=new Date(year,2,20,12)
  const current=new Date(year,date.getMonth(),date.getDate(),12)
  if(current<start)start.setFullYear(year-1)
  const next=new Date(start);next.setFullYear(start.getFullYear()+1)
  return ((current.getTime()-start.getTime())/(next.getTime()-start.getTime()))*360
}
function hand(angle:number,r:number,color:string,width:number,tail=13){
  const tip=point(210,210,r,angle-90)
  const back=point(210,210,tail,angle+90)
  return <g className="astro-hand" style={{'--hand-color':color} as React.CSSProperties}>
    <line x1={back.x} y1={back.y} x2={tip.x} y2={tip.y} stroke={color} strokeWidth={width} strokeLinecap="round"/>
    <circle cx={tip.x} cy={tip.y} r={width+2} fill={color}/>
  </g>
}
export default function AstroClock({now,day,lunar}:Props){
  const [clockNow,setClockNow]=useState(now)
  useEffect(()=>{setClockNow(new Date());const id=window.setInterval(()=>setClockNow(new Date()),1000);return()=>window.clearInterval(id)},[])
  const solarAngle=angleForDate(clockNow)
  const liveAge=(lunar.age+(clockNow.getTime()-now.getTime())/86400000)%29.530588853
  const lunarAngle=(liveAge/29.530588853)*360
  const solarProgress=(now.getTime()-day.sunrise.getTime())/Math.max(1,day.nextSunrise.getTime()-day.sunrise.getTime())
  const weekdayIndex=Math.max(0,WEEK.findIndex(([,planet])=>planet===day.ruler))
  const weekdayAngle=(weekdayIndex+Math.max(0,Math.min(1,solarProgress)))*360/7
  const active=day.current
  const hourProgress=active?((now.getTime()-active.start.getTime())/Math.max(1,active.end.getTime()-active.start.getTime())):0
  const hourAngle=active?((active.index-1+Math.max(0,Math.min(1,hourProgress)))/24)*360:0
  const activePlanet=active?.planet
  const phaseIndex=Math.round(liveAge/29.530588853*8)%8
  const yearAngle=-solarAngle
  const moonNeedle=lunarAngle
  const weekNeedle=weekdayAngle
  const hourNeedle=hourAngle
  return <section className="astro-clock-card">
    <div className="astro-clock-heading"><span>HORLOGE ASTROLOGIQUE</span><small>{clockNow.toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'})}</small></div>
    <div className="astro-clock-wrap">
      <svg className="astro-clock-svg" viewBox="0 0 420 420" role="img" aria-label="Horloge astrologique concentrique : zodiaque, phases lunaires, jours et heures planétaires">
        <defs>
          <radialGradient id="astroFace"><stop offset="0" stopColor="#193653"/><stop offset="1" stopColor="#0c2037"/></radialGradient>
          <filter id="astroGlow"><feGaussianBlur stdDeviation="3" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
        </defs>
        <circle cx="210" cy="210" r="202" fill="url(#astroFace)" stroke="#35516d" strokeWidth="1.5"/>
        {[190,151,112,73].map(r=><circle key={r} cx="210" cy="210" r={r} fill="none" stroke="#49627a" strokeWidth="1" opacity=".65"/> )}
        {[183,144,105,66].map((r,ring)=>Array.from({length:ring===0?60:ring===1?48:ring===2?28:48},(_,i)=>{
          const count=ring===0?60:ring===1?48:ring===2?28:48
          const p1=point(210,210,r,i/count*360-90),p2=point(210,210,r-(i%(ring===0?5:ring===1?4:ring===2?4:4)===0?7:3),i/count*360-90)
          return <line key={ring+'-'+i} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#8ca3b8" strokeWidth={i%5===0?1.2:.55} opacity=".6"/>
        }))}
        {ZODIAC.map((symbol,i)=>{const p=labelAt(174,(12-i)%12,12,0);return <text key={symbol} x={p.x} y={p.y+5} textAnchor="middle" className="astro-zodiac">{symbol}</text>})}
        {MONTHS.map((month,i)=>{const p=labelAt(194,(12-i)%12,12,0);return <text key={month} x={p.x} y={p.y+3} textAnchor="middle" className="astro-month">{month}</text>})}
        {MOON.map((symbol,i)=>{const p=labelAt(132,i,8,22);return <text key={symbol} x={p.x} y={p.y+4} textAnchor="middle" className="astro-moon-symbol">{symbol}</text>})}
        {WEEK.map(([symbol,planet],i)=>{const p=labelAt(92,i,7,25);return <text key={planet} x={p.x} y={p.y+5} textAnchor="middle" className={'astro-week-symbol '+(planet===day.ruler?'is-active':'')}>{symbol}</text>})}
        {Array.from({length:24},(_,i)=>{const p=labelAt(53,i,24,7);const planet=CHALDEAN[(CHALDEAN.indexOf(day.ruler)+i)%7];return <text key={i} x={p.x} y={p.y+3} textAnchor="middle" className={'astro-hour-symbol '+(active?.index===i+1?'is-active':'')}>{CHALDEAN[(CHALDEAN.indexOf(day.ruler)+i)%7]==='Soleil'?'☉':planet==='Vénus'?'♀':planet==='Mercure'?'☿':planet==='Lune'?'☽':planet==='Saturne'?'♄':planet==='Jupiter'?'♃':'♂'}</text>})}
        <path d="M210 17 A193 193 0 0 1 403 210" fill="none" stroke="#d99a32" strokeWidth="1.5" opacity=".18"/>
        {hand(yearAngle,190,'#e6a33e',2.5,9)}
        {hand(moonNeedle,151,'#dbe7f5',2.1,8)}
        {hand(weekNeedle,112,'#79b8e7',2.1,7)}
        {hand(hourNeedle,73,'#f08b43',2.8,6)}
        <circle cx="210" cy="210" r="17" fill="#102b46" stroke="#d99a32" strokeWidth="1.5"/>
        <circle cx="210" cy="210" r="5" fill="#f0a14a" filter="url(#astroGlow)"/>
        <text x="210" y="242" textAnchor="middle" className="astro-center-time">{clockNow.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})}</text>
      </svg>
    </div>
    <div className="astro-legend">
      <span><i className="solar"/>Soleil</span><span><i className="lunar"/>Lune</span><span><i className="weekday"/>Jour</span><span><i className="hour"/>Heure</span>
    </div>
    <div className="astro-readings">
      <div><small>SOLEIL</small><b>{ZODIAC[Math.floor(solarAngle/30)%12]} · {['Bélier','Taureau','Gémeaux','Cancer','Lion','Vierge','Balance','Scorpion','Sagittaire','Capricorne','Verseau','Poissons'][Math.floor(solarAngle/30)%12]}</b></div>
      <div><small>LUNE</small><b>{MOON[phaseIndex]} · {lunar.name}</b></div>
      <div><small>JOUR</small><b>{day.ruler} · {WEEK.find(([,p])=>p===day.ruler)?.[0]}</b></div>
      <div><small>HEURE PLANÉTAIRE</small><b>{activePlanet||'—'} · {active?.index??'—'}e</b></div>
    </div>
  </section>
}
