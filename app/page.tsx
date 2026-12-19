"use client";

import { FormEvent, useState } from "react";

type Finding = { category:string; severity:"high"|"medium"|"low"|"good"; title:string; detail:string; recommendation:string };
type Audit = { url:string; title:string; status:number; score:number; findings:Finding[]; checkedAt:string };
const examples = [
  { label:"Missing image descriptions", count:"ALT", tone:"amber", copy:"Can assistive technology understand your images?" },
  { label:"Page structure", count:"H1", tone:"blue", copy:"Is the page organised and easy to navigate?" },
  { label:"Mobile viewport", count:"VIEW", tone:"green", copy:"Does the page tell mobile browsers how to scale?" }
];

export default function Home() {
  const [url,setUrl] = useState("");
  const [audit,setAudit] = useState<Audit|null>(null);
  const [loading,setLoading] = useState(false);
  const [error,setError] = useState("");
  async function runAudit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setAudit(null); setLoading(true);
    try {
      const response = await fetch("/api/analyze",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({url})});
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "We couldn't inspect that website.");
      setAudit(data);
    } catch(err) { setError(err instanceof Error ? err.message : "Something went wrong. Please try again."); }
    finally { setLoading(false); }
  }
  const high = audit?.findings.filter(x=>x.severity==="high").length ?? 0;
  const medium = audit?.findings.filter(x=>x.severity==="medium").length ?? 0;
  const good = audit?.findings.filter(x=>x.severity==="good").length ?? 0;
  return <main className="shell">
    <aside className="sidebar">
      <a className="brand" href="#" aria-label="PixelPilot home"><span className="brand-mark">p.</span><span>pixelpilot</span></a>
      <div className="workspace-label">WORKSPACE</div>
      <a className="nav-item active" href="#overview"><span className="nav-icon">◫</span> Overview</a>
      <a className="nav-item" href="#audit"><span className="nav-icon">◎</span> Website audit</a>
      <div className="sidebar-bottom">
        <div className="sidebar-note"><span className="note-spark">✳</span><strong>Good design is clear design.</strong><p>Small details make a better web.</p></div>
        <div className="profile"><div className="avatar">I</div><div><strong>Your workspace</strong><span>Free plan · Early access</span></div><span className="more">···</span></div>
      </div>
    </aside>
    <section className="main-panel" id="overview">
      <header className="topbar"><div className="crumb">Workspace <span>/</span> Overview</div><div className="topbar-right"><span className="status-dot" /> All systems operational <span className="top-avatar">I</span></div></header>
      <div className="content">
        <div className="eyebrow"><span className="eyebrow-line" /> YOUR WEBSITE, WITH FRESH EYES</div>
        <div className="hero-row"><div><h1>Make every pixel<br/><em>pull its weight.</em></h1><p className="hero-copy">A clearer view of your website’s experience.<br/>Start with a quick, thoughtful audit.</p></div>
          <div className="hero-art" aria-hidden="true"><div className="art-orbit orbit-one"/><div className="art-orbit orbit-two"/><div className="art-sun">✳</div><div className="art-card"><span>PX</span><i/><i/><i/></div><div className="art-caption">DETAILS<br/>MATTER.</div></div>
        </div>
        <section className="audit-card" id="audit">
          <div className="card-heading"><div><span className="section-kicker">01 / START HERE</span><h2>Run your first audit</h2></div><span className="beta-pill">BETA</span></div>
          <p className="card-copy">Enter a public website URL. PixelPilot will check its page structure, basic accessibility signals and mobile setup.</p>
          <form className="url-form" onSubmit={runAudit}><label className="sr-only" htmlFor="website-url">Website URL</label><span className="url-icon">↗</span><input id="website-url" type="url" required placeholder="https://yourwebsite.com" value={url} onChange={e=>setUrl(e.target.value)}/><button type="submit" disabled={loading}>{loading?<><span className="spinner"/> Checking…</>:<>Analyse website <span>→</span></>}</button></form>
          {error && <p className="error-message" role="alert">{error}</p>}
          <div className="privacy-line"><span>⌁</span> Public pages only · No account or tracking required</div>
        </section>
        {audit ? <section className="results-section">
          <div className="results-heading"><div><span className="section-kicker">02 / YOUR REPORT</span><h2>Here’s what we found.</h2><p className="result-url">{audit.url} · HTTP {audit.status}</p></div><div className="score-wrap"><div className="score">{audit.score}<small>/100</small></div><span>FIRST-PASS SCORE</span></div></div>
          <div className="metric-grid"><div className="metric"><span className="metric-label">Needs attention</span><strong>{high}</strong><span className="metric-foot">High priority</span></div><div className="metric"><span className="metric-label">Worth improving</span><strong>{medium}</strong><span className="metric-foot">Medium priority</span></div><div className="metric"><span className="metric-label">Looking good</span><strong>{good}</strong><span className="metric-foot">Positive signals</span></div></div>
          <div className="findings-head"><h3>Audit findings <span>{audit.findings.length}</span></h3><span>Sorted by priority</span></div>
          <div className="finding-list">{audit.findings.map((item,index)=><article className="finding" key={item.title+index}><div className={"finding-indicator "+item.severity}>{item.severity==="good"?"✓":item.severity==="high"?"!":"·"}</div><div className="finding-body"><div className="finding-meta"><span>{item.category}</span><span className={"severity "+item.severity}>{item.severity==="good"?"PASS":item.severity.toUpperCase()}</span></div><h4>{item.title}</h4><p>{item.detail}</p><div className="recommendation"><strong>Try this</strong> {item.recommendation}</div></div></article>)}</div>
          <p className="disclaimer">This is an automated first-pass check of the page HTML, not a full WCAG conformance audit or a visual review. Always verify important findings manually.</p>
        </section> : <section className="what-section"><div className="what-heading"><div><span className="section-kicker">A GOOD PLACE TO BEGIN</span><h2>Three things we look for.</h2></div><span className="subtle-count">01 — 03</span></div>
          <div className="example-grid">{examples.map((item,index)=><div className="example" key={item.count}><div className={"example-icon "+item.tone}>{item.count}</div><div><span>0{index+1}</span><h3>{item.label}</h3><p>{item.copy}</p></div><span className="example-arrow">↗</span></div>)}</div>
        </section>}
        <footer><span>PIXELPILOT © 2026</span><span>Made for a more thoughtful web <b>✳</b></span></footer>
      </div>
    </section>
  </main>;
}