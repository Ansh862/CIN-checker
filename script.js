const STATES = { AN: "Andaman & Nicobar Islands", AP: "Andhra Pradesh", AR: "Arunachal Pradesh", AS: "Assam", BR: "Bihar", CH: "Chandigarh", CT: "Chhattisgarh", DD: "Daman & Diu", DN: "Dadra & Nagar Haveli", DL: "Delhi", DC: ["Delhi", "RoC Delhi-II"], GA: "Goa", GJ: "Gujarat", HR: "Haryana", HP: "Himachal Pradesh", JK: "Jammu & Kashmir", JH: "Jharkhand", KA: "Karnataka", KL: "Kerala", LH: "Ladakh", LD: "Lakshadweep", MP: "Madhya Pradesh", MH: "Maharashtra", PN: ["Maharashtra", "RoC Pune"], MR: ["Maharashtra", "RoC Mumbai-II"], ME: ["Maharashtra", "RoC Nagpur"], MN: "Manipur", ML: "Meghalaya", MZ: "Mizoram", NL: "Nagaland", OD: "Odisha", OR: ["Odisha", "older code"], PY: "Puducherry", PB: "Punjab", RJ: "Rajasthan", SK: "Sikkim", TN: "Tamil Nadu", TZ: ["Tamil Nadu", "RoC Coimbatore"], TS: "Telangana", TG: ["Telangana", "older code"], TR: "Tripura", UP: "Uttar Pradesh", UW: ["Uttar Pradesh", "RoC Uttar Pradesh-II"], UT: "Uttarakhand", UR: ["Uttarakhand", "older code"], WB: "West Bengal", WR: ["West Bengal", "RoC Kolkata-II"] };

const TYPES = { PTC: "Private limited", PLC: "Public limited", OPC: "One Person Company", GOI: "Central government company", SGC: "State government company", NPL: "Not-for-profit (Section 8)", FTC: "Private subsidiary of a foreign company", FLC: "Public company (FLC)", GAP: "Public, limited by guarantee", GAT: "Private, limited by guarantee", ULL: "Public, unlimited liability", ULT: "Private, unlimited liability", PLN: "Public Nidhi company" };

const STATE_HINT = { CG: "CT", UK: "UT", TL: "TS", OA: "GA", PU: "PB", UA: "UT" };

const YEAR = new Date().getFullYear();

const PARTS = [["listing", 0, 1], ["industry", 1, 6], ["state", 6, 8], ["year", 8, 12], ["type", 12, 15], ["reg", 15, 21]];

const toDigit={O:"0",I:"1",L:"1",S:"5",B:"8",Z:"2"}, toLetter={"0":"O","1":"I","5":"S","8":"B","2":"Z"};

function clean(raw){
  return raw.replace(/[\u200B-\u200D\uFEFF]/g,"").trim()
    .replace(/^(?:\d{1,5}[.)]\s+|[-*•]\s+)/,"")
    .replace(/^(?:CIN|LLPIN)\s*(?:NO\.?)?\s*[:=#]\s*/i,"")
    .replace(/^["']+|["'.]+$/g,"")
    .replace(/[‐-―−]/g,"-").toUpperCase();
}

function splitInput(text){
  return text.split(/[\n\r,;\t|]+/).map(s=>s.trim()).filter(Boolean);
}

function llp(v){return {kind:"LLP",id:v,valid:true,errors:[],notes:[],bad:[]}}

function checkCIN(v){
  const r = { kind: "Company", id: v, errors: [], notes: [], bad: [] };
  
  const part = Object.fromEntries(PARTS.map(([k, a, b]) => [k, v.slice(a, b)]));
  
  const fail = (k, m) => { r.errors.push(m); r.bad.push(k) };
  
  if (part.listing === "L") r.listed = "Listed";
  else if (part.listing === "U") r.listed = "Unlisted";
  else fail("listing", `1st character must be L (listed) or U (unlisted), not “${part.listing}”.`);
  
  if (!/^\d{5}$/.test(part.industry)) fail("industry", `Characters 2–6 (industry code) must be 5 digits, found “${part.industry}”.`);
  
  const st = STATES.hasOwnProperty(part.state) ? STATES[part.state] : null;
  
  if(st){r.state=Array.isArray(st)?st[0]:st;r.stateNote=Array.isArray(st)?st[1]:""}
  else fail("state", `Characters 7–8: “${part.state}” is not a recognised state or RoC code.` + (STATE_HINT[part.state] ? ` Did you mean ${STATE_HINT[part.state]}?` : ""));
  
  if(!/^\d{4}$/.test(part.year)) fail("year",`Characters 9–12 (year) must be 4 digits, found “${part.year}”.`);
  else if(+part.year>YEAR) fail("year",`Year of incorporation ${part.year} is in the future.`);
  else if (+part.year < 1850)
    fail("year", `Year of incorporation ${part.year} is too early. Indian company registration began in 1850.`);
  else r.year = part.year;
  
  if(TYPES.hasOwnProperty(part.type)) r.type=TYPES[part.type],r.typeCode=part.type;
  else fail("type", `Characters 13–15: “${part.type}” is not a recognised company type code (such as PTC, PLC or OPC).`);
  
  if(!/^\d{6}$/.test(part.reg)) fail("reg",`Characters 16–21 (registration number) must be 6 digits, found “${part.reg}”.`);
  else if(part.reg==="000000") fail("reg","Registration number cannot be 000000.");
  r.valid = !r.errors.length;
  
  if (part.type === "FLC") r.notes.push("Published references disagree on FLC: foreign company’s public subsidiary, or financial lease company. Check the MCA record.");
  
  if (r.valid && part.listing === "L" && ["PTC", "OPC", "FTC"].includes(part.type)) r.notes.push("A listed private company is unusual. Worth checking against the MCA record.");
  
  r.parts=part;
  return r;
}

/* Repair the usual typing slips */
function suggest(v){
  let s = v.replace(/[^A-Z0-9]/g, "");
  
  if(s.length===7){
    const t=[...s].map((c,i)=>i<3?(toLetter[c]||c):(toDigit[c]||c)).join("");

    if (/^[A-Z]{3}\d{4}$/.test(t)) return t.slice(0, 3) + "-" + t.slice(3);
  }

  if(s.length===21){
  
    const t = [...s].map((c, i) => (i >= 1 && i <= 5) || (i >= 8 && i <= 11) || i >= 15 ? (toDigit[c] || c) : (toLetter[c] || c)).join("");

    if(t!==v&&checkCIN(t).valid) return t;
  }

  return null;
}

function decode(raw){
  
  const c = clean(raw), v = c.replace(/\s+/g, "");
  
  let r;
  
  if (/^[A-Z]{3}-\d{4}$/.test(v)) {
    r=llp(v);
    if(v.endsWith("-0000")){r.valid=false;r.errors=["The 4-digit number cannot be 0000."]}
  }else if(v.length===21&&/^[A-Z0-9]+$/.test(v)){
    r=checkCIN(v);
  }else{
    r={kind:"Unknown",id:v||raw,valid:false,errors:[],notes:[],bad:[]};
  
    const e = r.errors;
  
    const odd = [...new Set(v.replace(/[A-Z0-9-]/g, ""))];
  
    if (/^[A-Z]{3}\d{4}$/.test(v)) { r.kind = "LLP"; e.push("An LLPIN needs a hyphen between the letters and the digits.") }
    else if(/^F\d{5}$/.test(v))e.push("This looks like an FCRN, the number for a foreign company registered in India. It is not a CIN or LLPIN.");
    else if(/^\d{8}$/.test(v))e.push("8 digits looks like a DIN (Director Identification Number), not a CIN or LLPIN.");
    else if(/^[A-Z]{5}\d{4}[A-Z]$/.test(v))e.push("This looks like a PAN, not a CIN or LLPIN.");
    else if(/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z0-9]{3}$/.test(v))e.push("This looks like a GSTIN, not a CIN or LLPIN.");
    else{
      if(odd.length)e.push(`Contains characters that are not allowed: ${odd.slice(0,6).join(" ")}`);
      if(/^[A-Z]{1,4}-?\d{1,6}$/.test(v)&&v.length<12){r.kind="LLP";e.push("An LLPIN is exactly 3 letters, a hyphen and 4 digits (for example AAB-1234).")}
      else if(/^[LU]\d/.test(v)){r.kind="Company";const d=v.length-21;e.push(d?`A CIN has 21 characters. This has ${v.length}: ${Math.abs(d)} ${d<0?"missing":"too many"}.`:"A CIN uses only letters and digits.")}
      else e.push("Not a CIN (21 characters, starting with L or U) or an LLPIN (like AAB-1234).");
    }
  }
  
  if (!r.valid) { const s = suggest(v); if (s && s !== v) r.suggestion = s }
  
  if (r.valid && c !== raw.trim().toUpperCase() || r.valid && v !== c) r.notes.push("Extra spaces or punctuation were removed.");
  
  r.raw = raw;
  
  return r;
}

