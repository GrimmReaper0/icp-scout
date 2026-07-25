/** @param {string} nonce */
export function dashboardHtml(nonce) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>ICP Scout</title>
  <style nonce="${nonce}">
    :root{--ink:#141414;--paper:#f4f0e8;--panel:#fffdf8;--muted:#6c6a64;--line:#d9d2c5;--acid:#c8ff32;--blue:#3157ff;--red:#e6462f;--shadow:6px 6px 0 #141414}
    *{box-sizing:border-box} body{margin:0;background:var(--paper);color:var(--ink);font-family:Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
    button,input,textarea,select{font:inherit} a{color:inherit}.shell{max-width:1400px;margin:0 auto;padding:28px}
    header{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid var(--ink);padding-bottom:20px;margin-bottom:24px}.brand{display:flex;gap:14px;align-items:center}.mark{width:48px;height:48px;border:2px solid var(--ink);border-radius:50%;display:grid;place-items:center;background:var(--acid);font:900 20px ui-monospace,monospace;box-shadow:3px 3px 0 var(--ink)}
    h1{font-size:26px;line-height:1;margin:0 0 7px;letter-spacing:-.04em}.tagline{color:var(--muted);font-size:14px}.local{border:1.5px solid var(--ink);padding:7px 10px;background:var(--panel);font:700 12px ui-monospace,monospace;text-transform:uppercase;letter-spacing:.06em}
    .layout{display:grid;grid-template-columns:minmax(320px,390px) 1fr;gap:24px}.panel{background:var(--panel);border:2px solid var(--ink);box-shadow:var(--shadow)}.builder{padding:20px;position:sticky;top:18px;align-self:start}.panel-title{display:flex;justify-content:space-between;align-items:center;margin-bottom:18px}.panel-title h2{font-size:15px;text-transform:uppercase;letter-spacing:.08em;margin:0}.step{font:700 11px ui-monospace,monospace;color:var(--muted)}
    .tabs{display:grid;grid-template-columns:1fr 1fr;border:1.5px solid var(--ink);margin-bottom:18px}.tab{border:0;background:transparent;padding:10px;cursor:pointer;font-weight:800}.tab.active{background:var(--ink);color:white}.field{margin-bottom:15px}.field label{display:block;font:750 12px ui-monospace,monospace;text-transform:uppercase;letter-spacing:.04em;margin-bottom:7px}.hint{font:12px/1.45 ui-monospace,monospace;color:var(--muted);margin-top:6px}
    textarea,input,select{width:100%;border:1.5px solid var(--ink);background:white;padding:11px 12px;outline:none}textarea{min-height:95px;resize:vertical}textarea:focus,input:focus,select:focus{box-shadow:0 0 0 3px var(--acid)}.row{display:grid;grid-template-columns:1fr 1fr;gap:11px}.advanced{border-top:1px solid var(--line);margin-top:17px;padding-top:17px}.advanced summary{cursor:pointer;font:750 12px ui-monospace,monospace;text-transform:uppercase;margin-bottom:14px}
    .run{width:100%;border:2px solid var(--ink);background:var(--acid);padding:13px 15px;font-weight:900;cursor:pointer;box-shadow:4px 4px 0 var(--ink);transition:.12s transform,.12s box-shadow}.run:hover{transform:translate(2px,2px);box-shadow:2px 2px 0 var(--ink)}.run:disabled{background:#ddd8cc;color:#777;cursor:wait}.privacy{font:11px/1.45 ui-monospace,monospace;color:var(--muted);margin:16px 0 0}
    .main{min-width:0}.hero{border:2px solid var(--ink);background:var(--blue);color:white;padding:24px;display:grid;grid-template-columns:1fr auto;gap:20px;align-items:end;margin-bottom:18px}.hero h2{font-size:29px;line-height:1.04;letter-spacing:-.045em;margin:0 0 9px;max-width:620px}.hero p{margin:0;color:#dfe4ff;max-width:700px}.radar{width:86px;height:86px;border:2px solid white;border-radius:50%;position:relative;background:radial-gradient(circle,transparent 22%,rgba(255,255,255,.4) 23% 24%,transparent 25% 48%,rgba(255,255,255,.4) 49% 50%,transparent 51%),linear-gradient(45deg,transparent 49%,white 50% 51%,transparent 52%)}.radar:after{content:"";position:absolute;width:11px;height:11px;border-radius:50%;background:var(--acid);right:15px;top:20px;border:2px solid var(--ink)}
    .status{border:1.5px dashed var(--ink);padding:12px 14px;background:#fff;display:flex;gap:10px;align-items:center;margin-bottom:18px;font:13px ui-monospace,monospace}.pulse{width:10px;height:10px;border-radius:50%;background:var(--muted)}.status.busy .pulse{background:var(--blue);animation:pulse 1s infinite}.status.ok .pulse{background:#30a24a}.status.error .pulse{background:var(--red)}@keyframes pulse{50%{transform:scale(1.7);opacity:.4}}
    .summary{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:14px}.metric{border:1.5px solid var(--ink);background:var(--panel);padding:13px}.metric b{font:900 24px ui-monospace,monospace;display:block}.metric span{font:11px ui-monospace,monospace;text-transform:uppercase;color:var(--muted)}
    .lead{border:2px solid var(--ink);background:var(--panel);margin-bottom:14px;overflow:hidden}.lead-head{display:grid;grid-template-columns:74px 1fr auto;gap:15px;align-items:center;padding:17px;border-bottom:1px solid var(--line)}.score{height:58px;width:58px;border:2px solid var(--ink);border-radius:50%;display:grid;place-items:center;background:var(--acid);font:900 20px ui-monospace,monospace}.lead h3{margin:0 0 4px;font-size:19px}.domain{font:12px ui-monospace,monospace;color:var(--muted)}.visit{border:1.5px solid var(--ink);padding:8px 10px;text-decoration:none;font-size:12px;font-weight:800;background:white}.lead-body{padding:16px}.description{margin:0 0 13px;color:#393833;line-height:1.5}.chips{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.chip{border:1px solid var(--ink);padding:5px 7px;font:11px ui-monospace,monospace;background:white}.chip.tech{background:#e7ebff}.chip.location{background:#ecffd2}.contacts{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}.contact{font:12px ui-monospace,monospace;background:#f0ece3;padding:6px 8px}.why{margin:14px 0 0;padding-left:20px;color:#45443f;font-size:13px}.why li{margin:4px 0}.evidence{margin-top:12px;border-top:1px solid var(--line);padding-top:10px}.evidence summary{cursor:pointer;font:700 12px ui-monospace,monospace}.evidence-list{margin-top:10px;display:grid;gap:8px}.evidence-item{font:11px/1.45 ui-monospace,monospace;border-left:3px solid var(--blue);padding-left:9px}.evidence-item a{color:var(--blue)}
    .empty{border:2px dashed var(--line);padding:60px 24px;text-align:center;color:var(--muted);background:rgba(255,255,255,.35)}.empty strong{display:block;color:var(--ink);font-size:18px;margin-bottom:6px}.history{margin-top:25px}.history h2{font-size:13px;text-transform:uppercase;letter-spacing:.08em}.history-list{display:flex;gap:8px;flex-wrap:wrap}.history button{border:1px solid var(--ink);background:white;padding:8px 10px;cursor:pointer;font:11px ui-monospace,monospace}.hidden{display:none!important}
    @media(max-width:900px){.layout{grid-template-columns:1fr}.builder{position:static}.hero{grid-template-columns:1fr}.radar{display:none}.summary{grid-template-columns:repeat(2,1fr)}}@media(max-width:520px){.shell{padding:14px}.row{grid-template-columns:1fr}.lead-head{grid-template-columns:58px 1fr}.visit{display:none}.summary{grid-template-columns:1fr 1fr}}
  </style>
</head>
<body>
<div class="shell">
  <header><div class="brand"><div class="mark">I/S</div><div><h1>ICP Scout</h1><div class="tagline">Search the public web. Find companies that fit. Keep the evidence.</div></div></div><div class="local">local-first · no database</div></header>
  <div class="layout">
    <aside class="panel builder">
      <div class="panel-title"><h2>Build a scout</h2><span class="step">01 / DEFINE</span></div>
      <div class="tabs"><button class="tab active" data-mode="discover">Discover</button><button class="tab" data-mode="scan">Scan URLs</button></div>
      <form id="form">
        <div id="discover-fields">
          <div class="field"><label for="query">Who are you looking for?</label><textarea id="query" required>independent skincare and beauty brands based in Singapore using Shopify</textarea><div class="hint">Write an ICP in normal language. Specific beats broad.</div></div>
          <div class="field"><label for="provider">Search provider</label><select id="provider"><option value="searxng">SearXNG (self-hosted)</option><option value="brave">Brave Search API</option></select></div>
          <div class="field" id="searx-field"><label for="searxngUrl">SearXNG URL</label><input id="searxngUrl" value="http://localhost:8080"></div>
        </div>
        <div id="scan-fields" class="hidden"><div class="field"><label for="urls">Websites, one per line</label><textarea id="urls" placeholder="example.com&#10;another-company.com"></textarea></div><div class="field"><label for="scanQuery">ICP description</label><textarea id="scanQuery">independent skincare and beauty brands based in Singapore using Shopify</textarea></div></div>
        <div class="row"><div class="field"><label for="limit">Candidates</label><input id="limit" type="number" min="1" max="100" value="20"></div><div class="field"><label for="minScore">Minimum fit</label><input id="minScore" type="number" min="0" max="100" value="35"></div></div>
        <details class="advanced"><summary>Structured criteria</summary>
          <div class="field"><label for="include">Preferred signals</label><input id="include" value="skincare, beauty, direct-to-consumer"></div>
          <div class="field"><label for="mustHave">Must contain</label><input id="mustHave" value="shopify"></div>
          <div class="field"><label for="exclude">Exclude</label><input id="exclude" value="agency, marketplace, directory"></div>
          <div class="row"><div class="field"><label for="locations">Locations</label><input id="locations" value="Singapore"></div><div class="field"><label for="technologies">Technologies</label><input id="technologies" value="Shopify"></div></div>
        </details>
        <button class="run" id="run" type="submit">Run the scout →</button>
        <p class="privacy">Robots-aware. Public pages only. No LinkedIn scraping, guessed emails, SMTP probing, or hidden contact database.</p>
      </form>
    </aside>
    <main class="main">
      <section class="hero"><div><h2>Leads you can verify, not rows you have to trust.</h2><p>Each result carries the page, quote, and signal behind its score. Bring a search provider or scan a list you already have.</p></div><div class="radar" aria-hidden="true"></div></section>
      <div id="status" class="status"><span class="pulse"></span><span>Ready. SearXNG can be started with <b>docker compose up -d searxng</b>.</span></div>
      <div id="summary" class="summary hidden"></div>
      <section id="results"><div class="empty"><strong>No scout run yet.</strong>Define an ICP, then run discovery—or try <code>npm run demo</code> in the terminal.</div></section>
      <section class="history"><h2>Recent runs</h2><div id="history" class="history-list"></div></section>
    </main>
  </div>
</div>
<script nonce="${nonce}">
(function(){
  var mode='discover';
  var form=document.getElementById('form');
  var runButton=document.getElementById('run');
  var status=document.getElementById('status');
  var results=document.getElementById('results');
  var summary=document.getElementById('summary');
  var provider=document.getElementById('provider');
  function value(id){return document.getElementById(id).value.trim()}
  function list(id){return value(id).split(',').map(function(x){return x.trim()}).filter(Boolean)}
  function esc(value){return String(value==null?'':value).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  function setStatus(text,kind){status.className='status '+(kind||'');status.querySelector('span:last-child').innerHTML=text}
  function metric(number,label){return '<div class="metric"><b>'+esc(number)+'</b><span>'+esc(label)+'</span></div>'}
  function renderRun(run){
    summary.classList.remove('hidden');
    summary.innerHTML=metric(run.stats.discovered,'discovered')+metric(run.stats.scanned,'scanned')+metric(run.stats.qualified,'qualified')+metric((run.stats.durationMs/1000).toFixed(1)+'s','duration');
    if(!run.leads.length){results.innerHTML='<div class="empty"><strong>No leads cleared the score.</strong>Lower the minimum fit or make the ICP less restrictive.</div>';return}
    results.innerHTML=run.leads.map(function(lead){
      var tech=(lead.technologies||[]).map(function(x){return '<span class="chip tech">'+esc(x.name||x)+'</span>'}).join('');
      var locations=(lead.locations||[]).map(function(x){return '<span class="chip location">'+esc(x)+'</span>'}).join('');
      var contacts=(lead.emails||[]).map(function(x){return '<span class="contact">'+esc(x.address)+(x.mx===true?' ✓ MX':'')+'</span>'}).join('');
      var why=(lead.reasons||[]).slice(0,5).map(function(x){return '<li>'+esc(x)+'</li>'}).join('');
      var evidence=(lead.evidence||[]).slice(0,12).map(function(x){return '<div class="evidence-item"><b>'+esc(x.field)+': '+esc(x.value)+'</b><br>'+esc(x.quote)+'<br><a href="'+esc(x.sourceUrl)+'" target="_blank" rel="noreferrer">source ↗</a></div>'}).join('');
      return '<article class="lead"><div class="lead-head"><div class="score">'+esc(lead.score)+'</div><div><h3>'+esc(lead.company)+'</h3><div class="domain">'+esc(lead.domain)+'</div></div><a class="visit" href="'+esc(lead.website)+'" target="_blank" rel="noreferrer">Visit ↗</a></div><div class="lead-body"><p class="description">'+esc(lead.description)+'</p><div class="chips">'+locations+tech+'</div><div class="contacts">'+contacts+'</div><ul class="why">'+why+'</ul><details class="evidence"><summary>Show source evidence ('+(lead.evidence||[]).length+')</summary><div class="evidence-list">'+evidence+'</div></details></div></article>';
    }).join('');
  }
  async function loadRuns(){
    try{var response=await fetch('/api/runs');var data=await response.json();document.getElementById('history').innerHTML=data.runs.slice(0,8).map(function(run){return '<button data-run="'+esc(run.id)+'">'+esc(run.query||run.id)+' · '+esc(run.leadCount)+'</button>'}).join('')||'<span class="hint">No saved runs.</span>'}catch(e){}
  }
  document.querySelectorAll('.tab').forEach(function(tab){tab.addEventListener('click',function(){mode=tab.dataset.mode;document.querySelectorAll('.tab').forEach(function(x){x.classList.toggle('active',x===tab)});document.getElementById('discover-fields').classList.toggle('hidden',mode!=='discover');document.getElementById('scan-fields').classList.toggle('hidden',mode!=='scan')})});
  provider.addEventListener('change',function(){document.getElementById('searx-field').classList.toggle('hidden',provider.value!=='searxng')});
  document.getElementById('history').addEventListener('click',async function(event){var button=event.target.closest('[data-run]');if(!button)return;setStatus('Loading saved run…','busy');var response=await fetch('/api/runs/'+encodeURIComponent(button.dataset.run));var run=await response.json();renderRun(run);setStatus('Loaded <b>'+esc(run.id)+'</b>.','ok')});
  form.addEventListener('submit',async function(event){
    event.preventDefault();runButton.disabled=true;runButton.textContent='Scouting…';setStatus(mode==='discover'?'Searching, crawling, and scoring public pages…':'Crawling and scoring the supplied websites…','busy');
    var common={minScore:Number(value('minScore')),include:list('include'),mustHave:list('mustHave'),exclude:list('exclude'),locations:list('locations'),technologies:list('technologies')};
    var endpoint=mode==='discover'?'/api/discover':'/api/scan';
    var body=mode==='discover'?Object.assign(common,{query:value('query'),provider:value('provider'),searxngUrl:value('searxngUrl'),limit:Number(value('limit'))}):Object.assign(common,{query:value('scanQuery'),urls:value('urls').split(/\n|,/).map(function(x){return x.trim()}).filter(Boolean)});
    try{var response=await fetch(endpoint,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});var data=await response.json();if(!response.ok)throw new Error(data.error||'Request failed');renderRun(data);setStatus('Done. Found <b>'+data.stats.qualified+'</b> qualified lead'+(data.stats.qualified===1?'':'s')+'.','ok');loadRuns()}catch(error){setStatus('<b>Could not run:</b> '+esc(error.message),'error')}finally{runButton.disabled=false;runButton.textContent='Run the scout →'}
  });
  loadRuns();
})();
</script>
</body></html>`;
}
