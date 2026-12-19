import { NextRequest, NextResponse } from "next/server";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

export const runtime = "nodejs";
export const maxDuration = 15;
type Finding = { category:string; severity:"high"|"medium"|"low"|"good"; title:string; detail:string; recommendation:string };

function isPrivateAddress(address:string) {
  if (isIP(address)===4) {
    const p=address.split(".").map(Number);
    return p[0]===10 || p[0]===127 || p[0]===0 || (p[0]===169&&p[1]===254) || (p[0]===172&&p[1]>=16&&p[1]<=31) || (p[0]===192&&p[1]===168) || p[0]>=224;
  }
  const value=address.toLowerCase();
  return value==="::1" || value==="::" || value.startsWith("fc") || value.startsWith("fd") || value.startsWith("fe80:") || value.startsWith("::ffff:127.");
}
function has(html:string,pattern:RegExp){return pattern.test(html);}

export async function POST(request:NextRequest) {
  try {
    const body=await request.json();
    if(typeof body.url!=="string"||body.url.length>2048) return NextResponse.json({error:"Please enter a valid website URL."},{status:400});
    let target:URL;
    try{target=new URL(body.url);}catch{return NextResponse.json({error:"That URL doesn't look right. Include https:// or http://."},{status:400});}
    if(!["http:","https:"].includes(target.protocol)||target.username||target.password) return NextResponse.json({error:"Only public HTTP and HTTPS websites can be checked."},{status:400});
    const host=target.hostname.toLowerCase();
    if(host==="localhost"||host.endsWith(".localhost")||host.endsWith(".local")||host.endsWith(".internal")) return NextResponse.json({error:"Private or local network addresses cannot be analysed."},{status:400});
    try{
      const addresses=isIP(host)?[{address:host}]:await lookup(host,{all:true});
      if(!addresses.length||addresses.some(entry=>isPrivateAddress(entry.address))) return NextResponse.json({error:"This address does not appear to be a public website."},{status:400});
    }catch{return NextResponse.json({error:"We couldn't find that website. Check the URL and try again."},{status:400});}
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),10000);
    let response:Response;
    try{response=await fetch(target.toString(),{method:"GET",redirect:"error",signal:controller.signal,headers:{"User-Agent":"PixelPilotBot/0.1 (+https://github.com/irshadangillath/pixelpilot)"}});}
    finally{clearTimeout(timeout);}
    if(!response.ok) return NextResponse.json({error:"The website responded with HTTP "+response.status+". It may block automated requests."},{status:422});
    if(!(response.headers.get("content-type")||"").includes("text/html")) return NextResponse.json({error:"That URL did not return an HTML page. Try a page on the website instead."},{status:422});
    const html=(await response.text()).slice(0,2000000);
    const findings:Finding[]=[];
    const title=html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.replace(/<[^>]+>/g,"").trim()||"";
    const lang=html.match(/<html[^>]*\blang\s*=\s*["']?([^"' >]+)/i)?.[1]||"";
    const description=html.match(/<meta[^>]+name\s*=\s*["']description["'][^>]+content\s*=\s*["']([^"']*)/i)||html.match(/<meta[^>]+content\s*=\s*["']([^"']*)["'][^>]+name\s*=\s*["']description["']/i);
    const images=[...html.matchAll(/<img\b([^>]*)>/gi)].map(m=>m[1]);
    const missingAlt=images.filter(a=>!/\balt\s*=/i.test(a));
    const emptyAlt=images.filter(a=>/\balt\s*=\s*["']\s*["']/i.test(a));
    const buttons=[...html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/gi)];
    const unnamedButtons=buttons.filter(m=>!/\baria-label\s*=/.test(m[1])&&!m[2].replace(/<[^>]+>/g,"").trim());
    const links=[...html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)];
    const unnamedLinks=links.filter(m=>!/\baria-label\s*=/.test(m[1])&&!m[2].replace(/<[^>]+>/g,"").trim()&&!/<img[^>]+alt\s*=\s*["'][^"']+["']/i.test(m[2]));
    const h1Count=(html.match(/<h1\b/gi)||[]).length;
    const viewport=has(html,/<meta[^>]+name\s*=\s*["']viewport["']/i);
    const hasMain=has(html,/<main\b/i);
    const hasLandmark=has(html,/<header\b|<nav\b|<footer\b/i);
    const controls=[...html.matchAll(/<(input|select|textarea)\b([^>]*)>/gi)];
    const unlabeled=controls.filter(m=>{
      const attrs=m[2]; if(/type\s*=\s*["']hidden/i.test(attrs)||/aria-label\s*=|aria-labelledby\s*=/i.test(attrs)) return false;
      const id=attrs.match(/\bid\s*=\s*["']([^"']+)/i)?.[1];
      if(!id)return true;
      const escaped=id.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
      return !new RegExp("<label[^>]+for\\s*=\\s*['\"]"+escaped+"['\"]","i").test(html);
    });
    findings.push(title?{category:"CONTENT",severity:"good",title:"Page title is present",detail:"The page has a document title: “"+title.slice(0,90)+"”.",recommendation:"Keep it unique and descriptive for each important page."}:{category:"CONTENT",severity:"high",title:"Page title is missing",detail:"Search results and browser tabs may not communicate what this page is about.",recommendation:"Add a concise, unique title inside the document head."});
    findings.push(lang?{category:"ACCESSIBILITY",severity:"good",title:"Document language is declared",detail:"The page declares “"+lang+"” as its language.",recommendation:"Make sure the language matches the primary content."}:{category:"ACCESSIBILITY",severity:"high",title:"Document language is not declared",detail:"Screen readers may not know which pronunciation rules to use.",recommendation:"Add an appropriate lang attribute to the html element."});
    findings.push(viewport?{category:"RESPONSIVE",severity:"good",title:"Mobile viewport is configured",detail:"A viewport meta tag was found.",recommendation:"Test the layout at narrow widths and with text zoom."}:{category:"RESPONSIVE",severity:"high",title:"Mobile viewport is missing",detail:"Mobile browsers may render the page at a desktop-sized layout.",recommendation:"Add a viewport meta tag with width=device-width and initial-scale=1."});
    findings.push(description?{category:"CONTENT",severity:"good",title:"Meta description is present",detail:"A meta description was found.",recommendation:"Keep it specific to the page and useful in search previews."}:{category:"CONTENT",severity:"low",title:"Meta description is missing",detail:"Search engines may choose unrelated page text for the search snippet.",recommendation:"Write a short, page-specific summary in a meta description tag."});
    findings.push(h1Count===1?{category:"STRUCTURE",severity:"good",title:"One primary heading found",detail:"The page contains one h1 element.",recommendation:"Use headings in a logical order to organise the rest of the page."}:{category:"STRUCTURE",severity:"medium",title:h1Count===0?"No primary heading found":"Multiple primary headings found",detail:"The page contains "+h1Count+" h1 elements. This simple check cannot determine whether the hierarchy is meaningful.",recommendation:"Give the page one clear main heading, then structure sections with h2 and h3 elements."});
    findings.push(images.length===0||missingAlt.length===0?{category:"ACCESSIBILITY",severity:"good",title:"Images include alternative text attributes",detail:images.length?"All "+images.length+" image elements have an alt attribute.":"No standard img elements were found in the returned HTML.",recommendation:"Use meaningful alt text for informative images and empty alt text for decorative ones."}:{category:"ACCESSIBILITY",severity:"high",title:missingAlt.length+" image(s) are missing alt attributes",detail:"Images without an alt attribute may be announced as filenames or not meaningfully described.",recommendation:"Add concise alternative text, or alt=\"\" when an image is purely decorative."});
    if(emptyAlt.length)findings.push({category:"ACCESSIBILITY",severity:"medium",title:emptyAlt.length+" image(s) have empty alt text",detail:"Empty alt text is appropriate for decorative images, but may hide informative content.",recommendation:"Review these images and add descriptions only where they convey information."});
    findings.push(unnamedButtons.length===0?{category:"ACCESSIBILITY",severity:"good",title:"Buttons have visible or programmatic names",detail:"No obviously unnamed button elements were detected.",recommendation:"Check icon-only buttons manually with a screen reader."}:{category:"ACCESSIBILITY",severity:"high",title:unnamedButtons.length+" button(s) may be unnamed",detail:"Some buttons have no detected text or aria-label.",recommendation:"Give every button a clear accessible name, including icon-only controls."});
    if(unnamedLinks.length)findings.push({category:"ACCESSIBILITY",severity:"medium",title:unnamedLinks.length+" link(s) may have no accessible name",detail:"Some links appear to have no text, aria-label or descriptive image alternative.",recommendation:"Use descriptive link text that makes sense out of context."});
    if(unlabeled.length)findings.push({category:"ACCESSIBILITY",severity:"high",title:unlabeled.length+" form control(s) may lack labels",detail:"Some input fields have no detected associated label or accessible name.",recommendation:"Associate a visible label with each control, or provide an appropriate accessible name."});
    findings.push(hasMain&&hasLandmark?{category:"STRUCTURE",severity:"good",title:"Semantic page landmarks detected",detail:"The page includes main content and at least one other landmark element.",recommendation:"Use landmarks consistently to make navigation predictable."}:{category:"STRUCTURE",severity:"medium",title:"Page landmarks could be clearer",detail:"A main element or common page landmark was not detected in the returned HTML.",recommendation:"Use semantic header, nav, main and footer elements where appropriate."});
    const weights={high:12,medium:6,low:3,good:0};
    const score=Math.max(0,Math.min(100,100-findings.reduce((sum,item)=>sum+weights[item.severity],0)));
    return NextResponse.json({url:target.toString(),title:title||target.hostname,status:response.status,score,findings,checkedAt:new Date().toISOString()});
  }catch(error){
    const message=error instanceof Error&&error.name==="AbortError"?"The website took too long to respond. Try again in a moment.":"We couldn't complete the audit. The website may block automated requests.";
    return NextResponse.json({error:message},{status:500});
  }
}