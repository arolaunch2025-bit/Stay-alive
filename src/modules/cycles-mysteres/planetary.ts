export type Planet = 'Saturne'|'Jupiter'|'Mars'|'Soleil'|'Vénus'|'Mercure'|'Lune'
export type PlanetaryHour = { index:number; planet:Planet; start:Date; end:Date; durationMinutes:number; night:boolean }
export type SolarDay = { sunrise:Date; sunset:Date; nextSunrise:Date; hours:PlanetaryHour[]; current:PlanetaryHour|null; ruler:Planet; daylightMinutes:number; nightMinutes:number }
export const CHALDEAN:Planet[]=['Saturne','Jupiter','Mars','Soleil','Vénus','Mercure','Lune']
export const DAY_RULERS:Planet[]=['Soleil','Lune','Mars','Mercure','Jupiter','Vénus','Saturne']
export const PLANET_META:Record<Planet,{symbol:string;color:string;element:string;metal:string;day:string;keywords:string}> = {
  Saturne:{symbol:'♄',color:'#65717c',element:'Terre',metal:'Plomb',day:'Samedi',keywords:'Structure, limites, patience, responsabilité'},
  Jupiter:{symbol:'♃',color:'#8063a8',element:'Feu',metal:'Étain',day:'Jeudi',keywords:'Expansion, sagesse, prospérité, justice'},
  Mars:{symbol:'♂',color:'#c65d50',element:'Feu',metal:'Fer',day:'Mardi',keywords:'Action, courage, énergie, protection'},
  Soleil:{symbol:'☉',color:'#c49a37',element:'Feu',metal:'Or',day:'Dimanche',keywords:'Vitalité, clarté, rayonnement, volonté'},
  Vénus:{symbol:'♀',color:'#b77b91',element:'Eau',metal:'Cuivre',day:'Vendredi',keywords:'Harmonie, beauté, affection, créativité'},
  Mercure:{symbol:'☿',color:'#3979b8',element:'Air',metal:'Mercure',day:'Mercredi',keywords:'Communication, étude, commerce, mobilité'},
  Lune:{symbol:'☽',color:'#7189b5',element:'Eau',metal:'Argent',day:'Lundi',keywords:'Intuition, mémoire, rêves, réceptivité'}
}
export const DEFAULT_TRADITIONS=[
 {id:'chaldeen',name:'Ordre chaldéen',description:'Ordre traditionnel des sept astres errants et heures planétaires.',source:'Tradition astrologique antique',verified:'Tradition documentée'},
 {id:'lecompte',name:'Lise-Marie Lecompte',description:'Calcul des heures diurnes et nocturnes proportionnelles au jour solaire.',source:'Les Quatre Éléments de la Magie Naturelle, p. 117–121',verified:'Source fournie par l’utilisateur'},
 {id:'hermetique',name:'Hermétique',description:'Profil de correspondances hermétiques à compléter et personnaliser.',source:'Profil de travail — correspondances à documenter',verified:'Non vérifié'},
 {id:'occidental',name:'Astrologie occidentale',description:'Correspondances planétaires occidentales, distinctes des autres profils.',source:'Profil de travail — à sourcer entrée par entrée',verified:'À vérifier'},
 {id:'personnel',name:'Mon système personnel',description:'Espace libre pour vos propres correspondances et conventions.',source:'Personnalisé par l’utilisateur',verified:'Personnalisé'}
]
const rad=(n:number)=>n*Math.PI/180
const deg=(n:number)=>n*180/Math.PI
function solarEvent(date:Date,lat:number,lon:number,rise:boolean):Date{
 const day=new Date(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate()))
 const n=Math.floor((day.getTime()-Date.UTC(day.getUTCFullYear(),0,0))/86400000)
 const lngHour=lon/15, t=n+((rise?6:18)-lngHour)/24
 const M=.9856*t-3.289
 let L=M+1.916*Math.sin(rad(M))+.020*Math.sin(2*rad(M))+282.634
 L=(L%360+360)%360
 let RA=deg(Math.atan(.91764*Math.tan(rad(L))));RA=(RA%360+360)%360
 RA+=Math.floor(L/90)*90-Math.floor(RA/90)*90;RA/=15
 const sinDec=.39782*Math.sin(rad(L)),cosDec=Math.cos(Math.asin(sinDec))
 const cosH=(Math.cos(rad(90.833))-sinDec*Math.sin(rad(lat)))/(cosDec*Math.cos(rad(lat)))
 if(cosH>1||cosH< -1) return new Date(NaN)
 const H=(rise?360-deg(Math.acos(cosH)):deg(Math.acos(cosH)))/15
 const T=H+RA-.06571*t-6.622
 let utc=T-lngHour;utc=((utc%24)+24)%24
 return new Date(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())+utc*3600000)
}
export function calculateSolarDay(date:Date,lat:number,lon:number):SolarDay{
 // Une journée planétaire commence au lever du Soleil, pas à minuit.
 // Avant le lever du jour civil, on reste dans la journée solaire précédente.
 const civilDay=new Date(date.getFullYear(),date.getMonth(),date.getDate())
 const civilSunrise=solarEvent(civilDay,lat,lon,true)
 const solarDate=date.getTime()<civilSunrise.getTime()
  ? new Date(civilDay.getFullYear(),civilDay.getMonth(),civilDay.getDate()-1)
  : civilDay
 const sunrise=solarEvent(solarDate,lat,lon,true)
 const sunset=solarEvent(solarDate,lat,lon,false)
 const tomorrow=new Date(solarDate.getFullYear(),solarDate.getMonth(),solarDate.getDate()+1)
 const nextSunrise=solarEvent(tomorrow,lat,lon,true)
 const ruler=DAY_RULERS[solarDate.getDay()]
 const daylightMinutes=(sunset.getTime()-sunrise.getTime())/60000
 const dayHourMinutes=daylightMinutes/12
 // Méthode du livre : une heure nocturne = 120 min - une heure diurne.
 const nightHourMinutes=120-dayHourMinutes
 const nightMinutes=nightHourMinutes*12
 const hours:PlanetaryHour[]=[]
 const startIndex=CHALDEAN.indexOf(ruler)
 for(let i=0;i<24;i++){
  const night=i>=12
  const base=night?sunset:sunrise
  const duration=night?nightHourMinutes:dayHourMinutes
  const offset=night?i-12:i
  const start=new Date(base.getTime()+offset*duration*60000)
  const finish=new Date(base.getTime()+(offset+1)*duration*60000)
  hours.push({index:i+1,planet:CHALDEAN[(startIndex+i)%7],start,end:finish,durationMinutes:duration,night})
 }
 const current=hours.find(h=>date>=h.start&&date<h.end)||null
 return {sunrise,sunset,nextSunrise,hours,current,ruler,daylightMinutes,nightMinutes}
}
export function moonPhase(date=new Date()){
 const synodic=29.530588853,epoch=Date.UTC(2000,0,6,18,14)
 const age=((date.getTime()-epoch)/86400000%synodic+synodic)%synodic
 const fraction=age/synodic
 const names=['Nouvelle lune','Premier croissant','Premier quartier','Gibbeuse croissante','Pleine lune','Gibbeuse décroissante','Dernier quartier','Dernier croissant']
 const index=Math.round(fraction*8)%8
 return {age,illumination:(1-Math.cos(2*Math.PI*fraction))/2*100,name:names[index]}
}
export const fmtTime=(date:Date)=>Number.isNaN(date.getTime())?'Indisponible':new Intl.DateTimeFormat('fr-FR',{hour:'2-digit',minute:'2-digit'}).format(date)
export const fmtDate=(date:Date)=>new Intl.DateTimeFormat('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(date)
