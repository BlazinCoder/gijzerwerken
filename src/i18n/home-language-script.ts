import { LANG_STORAGE_KEY } from "./config";

// Automatische taalkeuze, alleen op de Nederlandse homepage (/). Staat als inline script vooraan
// in <body> van de Nederlandse layout, zodat het draait vóór er iets getekend is (geen flits) en
// vóór de intro doorstuurt naar /portfolio. Regels, in deze volgorde:
//  1. Alleen op het adres "/". Elke andere pagina blijft in de taal van zijn adres.
//  2. Koos de bezoeker zelf een taal met de taalknop (localStorage "gz-lang"), dan wint die altijd.
//  3. Bots en automatische browsers blijven op de Nederlandse pagina (hreflang wijst ze de weg).
//     "bot" in de user-agent telt, behalve in het telefoonmerk Cubot; de controle van Search
//     Console (Google-InspectionTool) en GoogleOther hebben geen "bot" in hun naam en staan er apart in.
//  4. Komt de bezoeker van een pagina van de site zelf, dan is het geen eerste bezoek: niets doen.
//  5. Staat er ergens Nederlands in navigator.languages, dan Nederlands. Anders Engels (/en).
//     Zonder taalinformatie: Nederlands. Nooit op basis van IP.
// /en stuurt nooit terug naar /, dus er kan geen lus ontstaan. Het script draait alleen bij een
// volledige paginalading; een klik op het logo binnen de site (client-navigatie) voert het niet uit.
// Alles staat in try/catch: mislukt er iets, dan blijft de Nederlandse pagina gewoon staan. Tijdens
// het doorsturen is de pagina onzichtbaar; lukt het doorsturen niet, dan komt hij na 4 s terug.
export const HOME_LANGUAGE_SCRIPT = `(function(){try{
if(location.pathname!=="/")return;
var c=null;try{c=localStorage.getItem(${JSON.stringify(LANG_STORAGE_KEY)})}catch(e){}
var en=false;
if(c==="en"){en=true}
else if(c!=="nl"){
var u=(navigator.userAgent||"").replace(/cubot/ig,"");
if(navigator.webdriver||/bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|lighthouse|headless|pingdom|uptime|monitor|google-inspectiontool|googleother/i.test(u))return;
if(document.referrer&&document.referrer.indexOf(location.origin+"/")===0)return;
var l=navigator.languages&&navigator.languages.length?navigator.languages:(navigator.language?[navigator.language]:[]);
if(!l.length)return;
en=true;
for(var i=0;i<l.length;i++){if(/^nl(-|$)/i.test(l[i])){en=false;break}}
}
if(en){var d=document.documentElement;d.style.visibility="hidden";setTimeout(function(){d.style.visibility=""},4000);location.replace("/en"+location.search+location.hash)}
}catch(e){}})();`;
