
const $ = id => document.getElementById(id);

const input = $("input"), PAGE = 50, MAX = 5000;

let rows = [], filter = "all", limit = PAGE, truncated = 0, timer, view = null;

const asTable = () => view ? view === "table" : rows.length > 20;

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n
}

function run(){
  clearTimeout(timer);

  const all = splitInput(input.value);

  truncated = Math.max(0, all.length - MAX);

  const seen = new Map();

  rows = all.slice(0, MAX).map((raw, i) => {

    const r = decode(raw);
    r.n = i + 1;

    if (seen.has(r.id)) r.notes.push(`Duplicate of entry ${seen.get(r.id)}.`), r.dup = true; else seen.set(r.id, r.n);

    return r;

  });

  filter = "all"; limit = PAGE; $("search").value = "";
  $("count").textContent=`${all.length.toLocaleString("en-IN")} ${all.length===1?"entry":"entries"}`;
  $("guide").hidden=rows.length>0;
  $("results").hidden=!rows.length;
  if(rows.length)render();
}

const FILTERS=[["all","All",r=>true],["valid","Valid",r=>r.valid],["invalid","Needs fixing",r=>!r.valid],["co","Companies",r=>r.
  kind==="Company"],["llp","LLPs",r=>r.kind==="LLP"],["dup","Duplicates",r=>r.dup]];

function visible(){
  
  const f = FILTERS.find(x => x[0] === filter)[2], q = $("search").value.trim().toLowerCase();
  
  return rows.filter(r => f(r) && (!q || [r.id, r.state, r.year, r.type, r.listed, r.kind].join(" ").toLowerCase().includes(q)));
}

function fact(dl,label,value,sub,na){
  
  const d = el("div"), dd = el("dd", value ? "" : "na", value || na || "Can’t read");
  
  if (value && sub) dd.append(el("small", "", sub));
  
  d.append(el("dt", "", label), dd); dl.append(d);
}

function card(r){
  
  const a = el("article", `card row ${r.valid ? "valid" : "invalid"}`), top = el("div", "top"), id = el("span", "id");
  
  if (r.parts) PARTS.forEach(([k], i) => id.append(el("i", r.bad.includes(k) ? "err" : "c" + (i + 1), r.parts[k])));
  else id.textContent=r.id.length>60?r.id.slice(0,60)+"…":r.id;
  
  top.append(el("span", "num", "#" + r.n), id, el("span", "kind", r.kind === "Unknown" ? "Not recognised" : r.kind), el("span", "badge", r.valid ? "✓ Valid" : "✕ Not valid"));
  
  a.append(top);
  
  if (r.kind === "Company" && r.parts) {
    const dl=el("dl");
    fact(dl,"Listing",r.listed);fact(dl,"State",r.state,r.stateNote);
    fact(dl,"Incorporated",r.year);fact(dl,"Company type",r.type,r.typeCode);
    a.append(dl);
  }else if(r.kind==="LLP"&&r.valid){
    const dl=el("dl"),na="Not in an LLPIN";
    fact(dl,"Listing","",null,"LLPs aren’t listed");fact(dl,"State","",null,na);
    fact(dl,"Incorporated","",null,na);fact(dl,"Type","Limited Liability Partnership");
    a.append(dl);
  }
  
  for (const [list, cls] of [[r.errors, "errors"], [r.notes, "notes"]]) {
    if(!list.length)continue;
    const u=el("ul","msg "+cls);list.forEach(m=>u.append(el("li","",m)));a.append(u);
  }
  
  if (r.suggestion) {
  
    const d = el("div", "fix"), b = el("button", "", "Use this");
  
    b.onclick = () => {
      let n=0;
      input.value=input.value.split(/([\n\r,;\t|]+)/).map((s,i)=>i%2===0&&s.trim()&&++n===r.n?r.suggestion:s).join("");
      run();
    };
    d.append("Did you mean",el("code","",r.suggestion),b);a.append(d);
  }
  return a;
}

function table_(list){
  
  const wrap = el("div", "card"), t = el("table"), head = el("tr"), body = el("tbody"), th = el("thead");
  ["#","Number","Result","State","Year","Company type","Listing"].forEach(x=>head.append(el("th","",x)));
  th.append(head);t.append(th,body);
  
  for (const r of list) {
  
    const tr = el("tr"), id = el("td", "mono", r.id.length > 60 ? r.id.slice(0, 60) + "…" : r.id), res = el("td");
  
    const why = [...r.errors, ...r.notes];
  
    if (why.length) id.append(el("span", "why", why.join(" ") + (r.suggestion ? ` Did you mean ${r.suggestion}?` : "")));

    res.append(el("span", r.valid ? "ok" : "no", r.valid ? "✓ Valid" : "✕ Not valid"));
    
    tr.append(el("td","n",r.n),id,res,el("td","",r.state||""),el("td","",r.year||""),el("td","",r.type||(r.kind==="LLP"&&r.valid?"LLP":"")),el("td","",r.listed||""));
    
    body.append(tr);
  }
  
  wrap.append(t);
  return wrap;
}

function render(){
  const s = $("stats"); s.textContent = "";
  
  for (const [key, label, f] of FILTERS) {
  
    const n = rows.filter(f).length;
  
    if (!n && key !== "all" && key !== "valid" && key !== "invalid") continue;
  
    const b = el("button", "", `${label} ${n.toLocaleString("en-IN")}`);
  
    b.setAttribute("aria-pressed", filter === key);
  
    b.onclick = () => { filter = key; limit = PAGE; render() };
  
    s.append(b);
  }
  
  const list = $("list"), v = visible(); list.textContent = "";
  
  if (truncated) list.append(el("div", "card empty", `Only the first ${MAX.toLocaleString("en-IN")} entries were decoded. ${truncated.toLocaleString("en-IN")} were left out; paste them separately.`));
  
  const tbl = asTable(), shown = v.slice(0, limit);
  
  $("vcards").setAttribute("aria-pressed", !tbl); $("vtable").setAttribute("aria-pressed", tbl);
  
  if (tbl && shown.length) list.append(table_(shown)); else shown.forEach(r => list.append(card(r)));
  
  if (!v.length) list.append(el("div", "card empty", filter === "invalid" && !$("search").value ? "Nothing needs fixing." : "No entries match this filter or search."));
  
  const left = v.length - limit, m = $("more");
  
  m.hidden = left <= 0; m.textContent = `Show ${Math.min(PAGE, left)} more (${left.toLocaleString("en-IN")} left)`;
}

const safe = x => { const s = String(x ?? ""); return /^\s*[=+\-@]/.test(s) ? "'" + s : s };

function table(list) {
  return [["No.","Entered","Number","Result","Company or LLP","Listing","State","Year","Company type","Problems","Notes"],
    ...list.map(r=>[r.n,r.raw,r.id,r.valid?"Valid":"Not valid",r.kind,r.listed,r.state,r.year,r.type||(r.kind==="LLP"&&r.valid?"LLP":""),r.errors.join(" "),r.notes.join(" ")])];
}

const toCSV = list => "\uFEFF" + table(list).map(x => x.map(v => `"${safe(v).replace(/"/g, '""')}"`).join(",")).join("\r\n");

/* Embedded viewers that block downloads get Copy only. */
if(window.claude||window.self!==window.top)$("csv").hidden=true;
$("copy").onclick=async()=>{

  const b = $("copy"), text = table(visible()).map(x => x.map(v => safe(v).replace(/[\t\r\n]+/g, " ")).join("\t")).join("\n");

  try { await navigator.clipboard.writeText(text); b.textContent = "Copied. Paste into Excel" }
  catch{b.textContent="Couldn’t copy"}

  setTimeout(() => b.textContent = "Copy table", 2200);
};

/* CSV files: find the column that holds the numbers. */
function parseCSV(text){

  const delim = (text.split("\n")[0].match(/\t/) ? "\t" : text.split("\n")[0].includes(";") && !text.split("\n")[0].includes(",") ? ";" : ",");

  const out = []; let row = [], cell = "", q = false;

  for (let i = 0; i < text.length; i++){
    const c=text[i];
    if(q){if(c==='"'){if(text[i+1]==='"'){cell+='"';i++}else q=false}else cell+=c}
    else if(c==='"'&&!cell)q=true;
    else if(c===delim){row.push(cell);cell=""}
    else if(c==="\n"){row.push(cell);out.push(row);row=[];cell=""}
    else if(c!=="\r")cell+=c;
  }

  row.push(cell); out.push(row);

  return out.filter(r => r.some(x => x.trim()));
}

const idLike = x => { const v = clean(x).replace(/\s+/g, ""); return /^[LU]\d[A-Z0-9]{13,23}$/.test(v) || /^[A-Z]{3}-?\d{4}$/.test(v) };

function pickColumn(data) {

  const width = data.reduce((m, r) => Math.max(m, r.length), 0);

  let best = 0, score = 0;

  for (let c = 0; c < width; c++){ const n = data.filter(r => idLike(r[c] || "")).length; if (n > score) best = c, score = n }

  if (!score && width > 1) return null;

  let body = data, name = `column ${best + 1}`;

  const first = (data[0]?.[best] || "").trim();

  if (first && !idLike(first) && /cin|llpin|number|identif/i.test(first)) body = data.slice(1), name = `the “${first}” column`;

  const values = body.map(r => (r[best] || "").replace(/[\n\r,;\t|]+/g, " ").trim()).filter(Boolean);

  return { values, name, width, blank: body.length - values.length };
}

function say(msg) { $("filemsg").textContent = msg; $("filemsg").hidden = !msg }
$("upload").onclick=()=>$("file").click();
$("file").onchange=async()=>{

  const f = $("file").files[0]; $("file").value = "";

  if (!f) return;

  if (/\.xlsx?$/i.test(f.name)) return say("Excel files can’t be read here. In Excel, choose Save As → CSV and upload that.");

  if (f.size > 2e6) return say("That file is over 2 MB. Split it into smaller files.");

  const text = (await f.text()).replace(/^\uFEFF/, "");

  if (text.includes("\u0000")) return say("That doesn’t look like a CSV or text file.");

  const p = pickColumn(parseCSV(text));

  if (!p || !p.values.length) return say("No CINs or LLPINs found in that file.");

  input.value = p.values.join("\n"); run();

  say(`Read ${p.values.length.toLocaleString("en-IN")} entries from ${p.width > 1 ? p.name + " of " : ""}${f.name}.` + (p.blank ? ` Skipped ${p.blank} blank.` : ""));
  $("results").scrollIntoView({behavior:"smooth"});
};

$("vcards").onclick=()=>{view="cards";render()};

$("vtable").onclick = () => { view = "table"; render() };

$("go").onclick=()=>{run();if(rows.length)$("results").scrollIntoView({behavior:"smooth"});else input.focus()};

input.addEventListener("input", () => {
  say("");
  clearTimeout(timer);
  timer = setTimeout(run, 700)
});

input.addEventListener("paste", () => setTimeout(run, 0));

input.addEventListener("keydown", e => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) run() });

$("sample").onclick = () => {
  input.value = ["L17110MH1998PLC123456", "U72900KA2019PTC123456", "AAB-1234", "U85110TS2021OPC012345", "U74999DC2026NPL000123", "U72900CG2019PTC123456", "U7290OKA2019PTC123456", "AAC5678", "U72900KA2019PTC1234"].join("\n");
  run();
  $("results").scrollIntoView({ behavior: "smooth" })
};

$("clear").onclick = () => {
  say("");
  view = null;
  input.value = "";
  run();
  input.focus()
};

$("search").addEventListener("input", () => { limit = PAGE; render() });

$("more").onclick = () => { limit += PAGE; render() };

$("csv").onclick = () => {

  const a = el("a"); a.href = URL.createObjectURL(new Blob([toCSV(visible())], { type: "text/csv" }));

  a.download = "cin-llpin-results.csv"; document.body.append(a); a.click(); a.remove();

  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};