// Extra vendors that must appear even if localStorage has older data
const EXTRA_VENDORS = [
  "Apple","ASUS","Lenovo","Acer","Microsoft","MSI","Samsung","Alienware","Sony","Toshiba"
];

// Starter data (illustrative; verify per vendor/model)
const STARTER_DATA = [
  // Generic patterns
  {vendor:"Generic", code:"continuous", causes:["Hardware fault (common: RAM, GPU, thermal)"], actions:["Power off, disconnect AC/battery","Reseat RAM/SSD","Inspect fan, heatsink, dust"], symptoms:["continuous-beep","no-display"]},
  {vendor:"Generic", code:"1 short", causes:["POST OK (some BIOS)","Minor POST notice"], actions:["Proceed to boot","Check keyboard/CMOS"], symptoms:["boots"]},
  {vendor:"Generic", code:"2 long 2 short", causes:["Video/GPU or memory error (varies by BIOS)"], actions:["External monitor test","Reseat/replace SODIMM","Reseat eDP/LCD cable","Try iGPU vs dGPU (if available)","Run vendor diagnostics"], symptoms:["no-display","no-boot"]},

  // AMI (classic, may vary)
  {vendor:"AMI", code:"1 short", causes:["DRAM refresh failure"], actions:["Reseat/replace RAM","Clean contacts"], symptoms:["no-display","reboots"]},
  {vendor:"AMI", code:"2 short", causes:["Parity circuit failure (RAM path)"], actions:["Test single RAM stick","Replace RAM slot/module"], symptoms:["no-display"]},
  {vendor:"AMI", code:"3 short", causes:["Base 64KB RAM failure"], actions:["Swap RAM","Motherboard trace"], symptoms:["no-display"]},

  // Award (legacy)
  {vendor:"Award", code:"1 long 2 short", causes:["Video error (GPU/VRAM)"], actions:["Reseat dGPU/LCD cable","External monitor test","Replace GPU/LCD"], symptoms:["no-display","boots"]},
  {vendor:"Award", code:"continuous", causes:["Power issue or thermal"], actions:["Check PSU/battery","Inspect fans/thermals"], symptoms:["shuts-off","no-boot"]},

  // Phoenix (illustrative group codes)
  {vendor:"Phoenix", code:"1-1-2", causes:["CPU error / timer"], actions:["Reseat CPU (desktop)","Replace motherboard"], symptoms:["no-boot"]},
  {vendor:"Phoenix", code:"1-3-3", causes:["RAM failure"], actions:["Try single DIMM","Replace RAM"], symptoms:["no-display"]},

  // HP (illustrative)
  {vendor:"HP", code:"3 long 2 short", causes:["Memory module error"], actions:["Reseat/replace SODIMM","Run HP memory test"], symptoms:["no-display"]},
  {vendor:"HP", code:"2 short", causes:["BIOS corruption (some models)"], actions:["BIOS recovery keys","Reflash BIOS"], symptoms:["no-boot"]},

  // Dell (illustrative)
  {vendor:"Dell", code:"2 short", causes:["No RAM detected"], actions:["Reseat SODIMM","Replace RAM"], symptoms:["no-display"]},
  {vendor:"Dell", code:"1 long 2 short", causes:["Video failure"], actions:["External monitor test","Reseat LCD/eDP cable"], symptoms:["no-display"]},

  // Additional brands — placeholders
  {vendor:"Apple", code:"—", causes:["Refer to model service manual"], actions:["Run Apple Diagnostics; check display/power path"], symptoms:[]},
  {vendor:"ASUS", code:"—", causes:["Refer to model service manual"], actions:["Run diagnostics; check RAM/eDP/GPU"], symptoms:[]},
  {vendor:"Lenovo", code:"—", causes:["Refer to model service manual"], actions:["Run diagnostics; check RAM/eDP/GPU"], symptoms:[]},
  {vendor:"Acer", code:"—", causes:["Refer to model service manual"], actions:["Run diagnostics; check RAM/eDP/GPU"], symptoms:[]},
  {vendor:"Microsoft", code:"—", causes:["Refer to model service manual"], actions:["Run diagnostics; check RAM/eDP/GPU"], symptoms:[]},
  {vendor:"MSI", code:"—", causes:["Refer to model service manual"], actions:["Run diagnostics; check RAM/eDP/GPU"], symptoms:[]},
  {vendor:"Samsung", code:"—", causes:["Refer to model service manual"], actions:["Run diagnostics; check RAM/eDP/GPU"], symptoms:[]},
  {vendor:"Alienware", code:"—", causes:["Refer to model service manual"], actions:["Run diagnostics; check RAM/eDP/GPU"], symptoms:[]},
  {vendor:"Sony", code:"—", causes:["Refer to model service manual"], actions:["Run diagnostics; check RAM/eDP/GPU"], symptoms:[]},
  {vendor:"Toshiba", code:"—", causes:["Refer to model service manual"], actions:["Run diagnostics; check RAM/eDP/GPU"], symptoms:[]},
];

// Online hint fallbacks (curated) with source URLs
const ONLINE_HINTS = [
  { vendor:"Award", code:"1 long 2 short", causes:["Video adapter error / not seated"], actions:["Reseat/replace GPU","Check monitor cable"], url:"https://blog.theretroweb.com/2024/01/20/award-bios-beep-and-post-codes-list/" },
  { vendor:"Phoenix", code:"1-3-3", causes:["First 64KB RAM failure"], actions:["Test single DIMM","Replace RAM"], url:"https://blog.theretroweb.com/2024/01/23/phoenix-bios-beep-and-post-codes-list/" },
  { vendor:"Dell", code:"2 short", causes:["No Memory (RAM) detected"], actions:["Reseat/replace memory","Run ePSA diagnostics"], url:"https://www.dell.com/support/kbdoc/en-us/000132041/understanding-beep-codes-on-a-dell-notebook-pc" },
  { vendor:"HP", code:"3 long 2 short", causes:["Memory related issue"], actions:["Reseat/replace SODIMM","Run HP diagnostics"], url:"https://h30434.www3.hp.com/t5/Desktop-Boot-and-Lockup/Bootlooping-3-Long-beeps-2-short-beeps/td-p/8840842" },
  { vendor:"Generic", code:"2 long 2 short", causes:["Video/GPU or memory error (varies by BIOS)"], actions:["External monitor test","Reseat SODIMM","Reseat eDP/LCD"], url:"https://blog.theretroweb.com/2024/01/20/award-bios-beep-and-post-codes-list/" },
];

const SYMPTOMS = [
  {id:"no-power", label:"No power"},
  {id:"no-boot", label:"No boot"},
  {id:"no-display", label:"No display"},
  {id:"reboots", label:"Random reboot"},
  {id:"overheat", label:"Overheating"},
  {id:"continuous-beep", label:"Continuous beep"},
  {id:"boots", label:"Boots but error"},
  {id:"shuts-off", label:"Shuts off"}
];

// --- State ---
const state = {
  vendor: localStorage.getItem('fd.vendor') || 'Generic',
  pattern: '',
  symptoms: new Set(),
  data: loadData(),
};

function loadData(){
  const user = localStorage.getItem('fd.userdata');
  try{ return user ? JSON.parse(user) : STARTER_DATA }catch{ return STARTER_DATA }
}
function saveUserData(data){ localStorage.setItem('fd.userdata', JSON.stringify(data)); }

// --- UI boot ---
const vendorSel = document.getElementById('vendor');
const allVendorsFromData = Array.from(new Set(state.data.map(d=>d.vendor)));
const allVendors = Array.from(new Set(['Generic', ...allVendorsFromData, ...EXTRA_VENDORS]))
  .sort((a,b)=>a.localeCompare(b));
vendorSel.innerHTML = allVendors.map(v=>`<option ${v===state.vendor? 'selected':''}>${v}</option>`).join('');

const symWrap = document.getElementById('symptoms');
SYMPTOMS.forEach(s=>{
  const el = document.createElement('button');
  el.className = 'tag'; el.textContent = s.label; el.dataset.sid = s.id;
  el.onclick = ()=>{
    if(state.symptoms.has(s.id)){ state.symptoms.delete(s.id); el.classList.remove('active'); }
    else { state.symptoms.add(s.id); el.classList.add('active'); }
  };
  symWrap.appendChild(el);
});

// --- Beep pad ---
const vis = document.getElementById('patternVis');
function renderPattern(){ vis.textContent = state.pattern || '(no pattern)'; }
renderPattern();

document.getElementById('beepPad').addEventListener('click', (e)=>{
  const b = e.target.closest('button'); if(!b) return;
  if(b.dataset.beep){
    const p = b.dataset.beep;
    state.pattern = (state.pattern + ' ' + p).trim();
    renderPattern();
  }
});

document.querySelectorAll('[data-quick]').forEach(q=> q.onclick = ()=>{ state.pattern = q.dataset.quick; renderPattern(); });
document.getElementById('backspace').onclick = ()=>{ state.pattern = state.pattern.split(' ').slice(0,-1).join(' '); renderPattern(); };
document.getElementById('clear').onclick = ()=>{ state.pattern=''; renderPattern(); };

vendorSel.onchange = ()=>{ state.vendor = vendorSel.value; };
document.getElementById('savePref').onclick = ()=>{ localStorage.setItem('fd.vendor', state.vendor); alert('Saved default vendor: '+state.vendor); };
document.getElementById('resetData').onclick = ()=>{
  if(confirm('Reset all local mappings and defaults?')){
    localStorage.removeItem('fd.userdata');
    localStorage.removeItem('fd.vendor');
    location.reload();
  }
};

// --- Matching logic ---
function normCode(code){ return (code||'').toLowerCase().replace(/\s+/g,' ').trim(); }
function tokensFrom(code){
  code = normCode(code);
  if(/^[0-9]+(-[0-9]+)*$/.test(code)) return code.split('-').map(n=>Number(n));
  const arr = code.split(' '); const out = [];
  for(let i=0;i<arr.length;i++){
    const t = arr[i];
    if(/^[0-9]+$/.test(t)){
      const n = Number(t); const next = arr[i+1]||'';
      if(next.startsWith('short')){ out.push('S'.repeat(n)); i++; }
      else if(next.startsWith('long')){ out.push('L'.repeat(n)); i++; }
    } else if(t.startsWith('short')) out.push('S');
      else if(t.startsWith('long')) out.push('L');
      else if(t==='continuous') out.push('C');
  }
  return out.join('').split('').map(c=>c);
}

function scoreMatch(entry, qVendor, qCode, qSymptoms){
  let score = 0; let notes=[];
  if(entry.vendor===qVendor) { score += 3; notes.push('vendor'); }
  else if(qVendor==='Generic') { score += 1; notes.push('generic'); }

  const eCode = normCode(entry.code);
  const qCodeN = normCode(qCode);
  if(!qCodeN){ /* no change */ }
  else if(eCode === qCodeN){ score += 5; notes.push('exact code'); }
  else if(eCode.includes(qCodeN) || qCodeN.includes(eCode)){ score += 3; notes.push('partial code'); }
  else {
    const a = tokensFrom(eCode); const b = tokensFrom(qCodeN);
    const common = a.filter((x,i)=> b[i] && b[i]===x).length;
    if(common>0){ score += 2; notes.push('token overlap'); }
  }

  const s = new Set(entry.symptoms||[]);
  let overlap = 0; qSymptoms.forEach(x=>{ if(s.has(x)) overlap++; });
  if(overlap>0){ score += 2*overlap; notes.push(`${overlap} symptom`); }

  return {score, notes};
}

function diagnose(){
  const qVendor = state.vendor; const qCode = state.pattern; const qSymptoms = Array.from(state.symptoms);
  const pool = state.data.filter(d=> d.vendor===qVendor || qVendor==='Generic' || d.vendor==='Generic');
  const ranked = pool.map(e=>{ const s = scoreMatch(e,qVendor,qCode,qSymptoms); return {...e, _score:s.score, _notes:s.notes}; })
    .filter(x=> x._score>0)
    .sort((a,b)=> b._score - a._score)
    .slice(0,10);
  renderResults(ranked, {qVendor,qCode,qSymptoms});
}

function pill(className, text){ return `<span class="pill ${className}">${text}</span>` }

function renderResults(items, ctx){
  const list = document.getElementById('list');
  const symptoms = (ctx && ctx.qSymptoms) || [];
  const showCapTip = symptoms.includes('no-power') || symptoms.includes('no-display');
  const tipHTML = showCapTip ? `
    <div class="result">
      <div class="row" style="justify-content:space-between;align-items:center">
        <div><b>Troubleshooting Tip</b></div>
        <div><span class="pill warn">advice</span></div>
      </div>
      <div class="divider"></div>
      <div>
        For <b>No power</b> or <b>No display</b> cases: toggle the <b>CAPS LOCK</b> key and watch the keyboard LED or on‑screen indicator.
        If it responds, the system likely <b>POSTs</b> - focus on display path (eDP/LCD, GPU, RAM seating). If it doesn’t, suspect power/board.
      </div>
      <div class="divider"></div>
      <div>
        <span class="muted">Suggested first steps:</span><br>
        • Reseat/replace SODIMM (try single stick).<br>
        • Reseat eDP/LCD cable; try external monitor/HDMI.<br>
        • Reseat SSD (rule out boot/device faults).<br>
        • Inspect battery/adapter; attempt bare‑bones boot.
      </div>
    </div>
  ` : '';

  if(items.length===0){
    // When no local match, try curated ONLINE_HINTS first
    const qVendor = state.vendor; const qCode = state.pattern.trim();
    const hits = ONLINE_HINTS.filter(h =>
      (h.vendor===qVendor || h.vendor==='Generic') && (!qCode || h.code.toLowerCase()===qCode.toLowerCase())
    );

    if(hits.length){
      list.innerHTML = tipHTML + hits.map(h=>{
        const causes = h.causes.map(c=>`• ${c}`).join('<br>');
        const actions = h.actions.map(a=>`• ${a}`).join('<br>');
        return `
          <div class="result">
            <div class="row" style="justify-content:space-between;align-items:center">
              <div><b>${h.vendor}</b> — <span class="kbd">${h.code}</span></div>
              <div><span class="pill warn">web</span></div>
            </div>
            <div class="space"></div>
            <div class="grid" style="grid-template-columns:1fr 1fr">
              <div>
                <div class="muted" style="margin-bottom:6px">Likely causes</div>
                <div>${causes}</div>
              </div>
              <div>
                <div class="muted" style="margin-bottom:6px">Actions</div>
                <div>${actions}</div>
              </div>
            </div>
            <div class="divider"></div>
            <a class="muted" href="${h.url}" target="_blank" rel="noopener">Source</a>
          </div>`;
      }).join('');
      return;
    }

    // If still nothing, present quick web search shortcuts using the user's query
    const q = encodeURIComponent(`${qVendor} ${qCode} beep code`.trim());
    list.innerHTML = tipHTML + `
      <div class="result">
        <div class="muted">No local match. Try a quick web search:</div>
        <div class="space"></div>
        <div><a class="kbd" href="https://www.google.com/search?q=${q}" target="_blank" rel="noopener">Google search</a></div>
      </div>`;
    return;
  }

  const itemsHTML = items.map(it=>{
    const confidence = it._score>=9? '<span class="pill ok">high</span>' : it._score>=6? '<span class="pill warn">medium</span>' : '<span class="pill bad">low</span>';
    const note = `<span class=\"muted\">score ${it._score} • ${it._notes.join(', ')}</span>`;
    const causes = (it.causes||[]).map(c=>`• ${c}`).join('<br>');
    const actions = (it.actions||[]).map(a=>`• ${a}`).join('<br>');
    const tags = (it.symptoms||[]).map(s=>`<span class=\"tag\" style=\"pointer-events:none\">${s}</span>`).join(' ');
    return `
      <div class=\"result\">
        <div class=\"row\" style=\"justify-content:space-between;align-items:center\">
          <div><b>${it.vendor}</b> — <span class=\"kbd\">${it.code}</span></div>
          <div>${confidence}</div>
        </div>
        <div class=\"space\"></div>
        <div class=\"row\">${tags}</div>
        <div class=\"divider\"></div>
        <div class=\"grid\" style=\"grid-template-columns:1fr 1fr\">
          <div>
            <div class=\"muted\" style=\"margin-bottom:6px\">Likely causes</div>
            <div>${causes||'<span class=\"muted\">—</span>'}</div>
          </div>
          <div>
            <div class=\"muted\" style=\"margin-bottom:6px\">Actions</div>
            <div>${actions||'<span class=\"muted\">—</span>'}</div>
          </div>
        </div>
        <div class=\"divider\"></div>
        <div class=\"muted\">${note}</div>
      </div>
    `;
  }).join('');

  list.innerHTML = tipHTML + itemsHTML;
}

document.getElementById('diagnose').onclick = diagnose;

// Quick search filters results live
const q = document.getElementById('quickSearch');
const clearQ = document.getElementById('clearSearch');
q.oninput = ()=>{
  const term = q.value.trim().toLowerCase();
  if(!term){ document.getElementById('list').innerHTML=''; return; }
  const filtered = state.data.filter(d=>
    [d.vendor,d.code,...(d.causes||[]),...(d.actions||[]),(d.symptoms||[]).join(' ')].join(' ').toLowerCase().includes(term)
  ).slice(0,10).map(d=>({...d,_score:5,_notes:['search']}));
  renderResults(filtered, {qSymptoms:Array.from(state.symptoms)});
};
clearQ.onclick = ()=>{ q.value=''; document.getElementById('list').innerHTML=''; };

// Add mapping (local)
const mVendor = document.getElementById('mVendor');
const mCode = document.getElementById('mCode');
const mCauses = document.getElementById('mCauses');
const mActions = document.getElementById('mActions');
const mSymptoms = document.getElementById('mSymptoms');

document.getElementById('addMap').onclick = ()=>{
  const entry = {
    vendor: (mVendor.value||'Generic').trim(),
    code: mCode.value.trim(),
    causes: (mCauses.value||'').split(',').map(s=>s.trim()).filter(Boolean),
    actions: (mActions.value||'').split(',').map(s=>s.trim()).filter(Boolean),
    symptoms: (mSymptoms.value||'').split(',').map(s=>s.trim()).filter(Boolean)
  };
  if(!entry.code){ alert('Beep code is required'); return; }
  state.data.push(entry); saveUserData(state.data);
  if(!allVendors.includes(entry.vendor)){
    vendorSel.insertAdjacentHTML('beforeend', `<option>${entry.vendor}</option>`);
  }
  [mVendor,mCode,mCauses,mActions,mSymptoms].forEach(i=> i.value='');
  alert('Mapping added locally.');
};

document.getElementById('exportMap').onclick = ()=>{
  const blob = new Blob([JSON.stringify(state.data, null, 2)], {type:'application/json'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = 'fielddiag-mappings.json'; a.click(); URL.revokeObjectURL(url);
};

document.getElementById('importMap').onclick = ()=> document.getElementById('importFile').click();
document.getElementById('importFile').onchange = (e)=>{
  const file = e.target.files[0]; if(!file) return;
  const reader = new FileReader();
  reader.onload = ()=>{
    try{
      const arr = JSON.parse(reader.result);
      if(!Array.isArray(arr)) throw new Error('Invalid JSON');
      state.data = arr; saveUserData(state.data);
      alert('Imported.');
    }catch(err){ alert('Import failed: '+err.message); }
  };
  reader.readAsText(file);
};

// First render
(function boot(){ diagnose(); })();