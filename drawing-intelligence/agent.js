'use strict';
const Agent = (function createAgent(){
 const families={shaft:{title:"Two-section shaft",keys:["d1","d2","l1","l2","r"],match:/\b(?:two[- ]section (?:stepped )?shaft|two[- ]step(?:ped)? shaft)\b/i},shaft3:{title:"Three-section shaft",keys:["d1","d2","d3","l1","l2","l3","r"],match:/\b(?:three[- ]section (?:stepped )?shaft|three[- ]step(?:ped)? shaft)\b/i},bracket:{title:"Solid L bracket",keys:["a","b","w","t","r"],match:/\b(?:solid l[- ]?(?:shaped )?bracket|l[- ]shaped bracket|l bracket)\b/i},sleeve:{title:"Plain sleeve",keys:["od","id","length","r"],match:/\b(?:plain (?:cylindrical )?sleeve|plain bushing|through[- ]bore sleeve)\b/i}};
 families.shaft5={title:"Five-section solid shaft",keys:[...Array.from({length:5},(_,i)=>"d"+(i+1)),...Array.from({length:5},(_,i)=>"l"+(i+1)),"r"],match:/\b(?:five[- ]section (?:solid |stepped )?shaft|5[- ]section (?:solid |stepped )?shaft)\b/i};
 families.flange={title:"Four-bolt flanged stepped sleeve",keys:["fd","ft","d1","l1","d2","l2","b1","b2","b3","bl1","bl2","pcd","hd","r","c","hc"],match:/\bflanged (?:stepped )?(?:sleeve|bushing)\b/i};
 const complex=/\b(?:keyway|threads?|threaded|holes?|slots?|welds?|gear(?:box|s)?|pump|assembly|assemblies|bearings?|grooves?)\b/i;
 const domain=/\b(?:coupling|yoke|shaft|bracket|sleeve|bushing|mechanical|engineering|manufacturing|component|bearing|gear|pump|weld|motor|plate|flange|bolt|fastener|stress|fatigue|crack|machin(?:e|ing)|assembly|tolerance|drawing)\b/i;
 const off=/\b(?:cat|dog|recipe|celebrity|movie|song|homework|football|selfie|weather)\b/i;
 const labelMap={d1:"d1 (first diameter)",d2:"d2 (second diameter)",d3:"d3 (third diameter)",l1:"l1 (first length)",l2:"l2 (second length)",l3:"l3 (third length)",a:"a (base length)",b:"b (vertical height)",w:"w (width)",t:"t (thickness)",od:"od (outer diameter)",id:"id (bore diameter)",length:"length (axial length)",r:"r (radius or chamfer; enter 0 only for a confirmed sharp edge)"};
 function local(text,previous={}){
  const value=String(text||"").trim();const combined=[previous.transcript||"",value].filter(Boolean).join("\n").slice(-10000);
  const base={mode:"local_text_rules",transcript:combined,dimensions_mm:{},observations:[],uncertainties:[],findings:[],family:"unsupported",material:"",load:""};
  if(!combined)return {...base,status:"needs_input",message:"Upload an engineering drawing or describe the component in text.",questions:["What component are you reviewing?"]};
  if(!domain.test(combined)){return {...base,status:off.test(combined)?"unrelated":"unclear",message:"Sorry, I cannot identify a manufacturing engineering problem from this text. Please provide a relevant drawing or describe the component and its intended use.",questions:[]}}
  if(/\b(?:universal\s+(?:coupling|joint)|cardan\s+joint)\b/i.test(combined)){return {...base,status:"unsupported_geometry",message:"Universal coupling identified from the supplied text. Preliminary review can address yokes, cross, bearing fits and torque transfer. A faithful assembly model requires additional views and dimensions.",material:(combined.match(/(?:^|\n|;)\s*material\s*[:=]\s*([^\n;]{1,200})/i)||[])[1]||"",observations:["Universal coupling / joint mentioned in supplied text", "Supplied description: "+combined.slice(0,800)],questions:["What is the transmitted torque and duty cycle?","Provide cross-bearing cap dimensions, yoke axial thickness, hole pitch circle, shaft engagement and operating angle.","Confirm material condition, fits, lubrication and tolerances."],findings:[{title:"Yoke root and bearing seat",risk:"Combined bending and contact loading may cause fatigue at the yoke root or bearing seat.",action:"Check actual load path, root radius and section thickness; calculate or simulate stresses before selecting changes."},{title:"Cross and bearing fit",risk:"Unspecified bearing fit, retention and lubrication prevent assessment of wear or play.",action:"Obtain bearing manufacturer fits, cap geometry, retention details and operating angle; verify assembly and fatigue."},{title:"Torque transmission",risk:"Allowable torque, cyclic loading and misalignment are not established.",action:"Confirm torque spectrum, rotation speed, material grade and heat treatment, then evaluate fatigue, contact and shaft strength."}]};}
  const found=Object.keys(families).filter(k=>families[k].match.test(combined));if(found.length===0&&/\bstepped shaft\b/i.test(combined)&&/\bd1\s*[:=]/i.test(combined)&&/\bd2\s*[:=]/i.test(combined)&&!/\bd3\s*[:=]/i.test(combined))found.push("shaft");
  if((found.includes('flange')?/\b(?:keyway|threads?|threaded|slots?|welds?|gear(?:box|s)?|pump|assembly|assemblies|bearings?|grooves?)\b/i:complex).test(combined.replace(/\b(?:no|without)\s+(?:threads?|keyways?|holes?|slots?|grooves?)\b/gi,""))||found.length>1)return {...base,status:"unsupported_geometry",message:"This is an engineering-related request, but its features cannot be represented faithfully by the current geometry engine. I can collect evidence; no fabricated 3D model will be produced.",questions:["Please describe the component, its labeled views, dimensions, material, loads and intended function."]};
  if(found.length===0)return {...base,status:"clarification",message:"I recognize an engineering topic, but need the exact component geometry before I can build a model.",questions:["Is it a two-section shaft, three-section shaft, five-section shaft, solid L bracket, plain sleeve or flanged stepped sleeve? If different, describe the geometry."]};
  const family=found[0],spec=families[family],dimensions={};
  if(family==="flange"){
   const declared=[...combined.matchAll(/\b(\d+|four|six|eight|three|two|five|seven)\s*(?:[- ]\s*bolt(?:\s*holes?)?|\s+holes?|\s*[x×]\s*[Øø⌀])/gi)].map(x=>({four:4,six:6,eight:8,three:3,two:2,five:5,seven:7}[x[1].toLowerCase()]||Number(x[1])));
   if(declared.some(n=>n!==4))return {...base,status:"unsupported_geometry",message:"The flanged sleeve model requires exactly four equally spaced axial bolt openings. The stated hole count is different or conflicting.",questions:["Confirm the total number and positions of the flange holes."]};
   if(!declared.includes(4))return {...base,status:"clarification",message:"The flanged sleeve geometry needs its bolt-hole count explicitly confirmed.",questions:["Does the drawing specify exactly four equally spaced bolt holes? Include 'four-bolt flanged stepped sleeve' with its dimensions."]};
  }
  for(const key of spec.keys){const pattern=new RegExp("(?:^|[^a-zA-Z0-9_])"+key+"\\s*[:=]\\s*(\\d+(?:\\.\\d+)?)\\s*mm\\b","gi");const vals=[...combined.matchAll(pattern)].map(x=>Number(x[1]));if(vals.length&&vals.every(v=>v===vals[0])&&Number.isFinite(vals[0])&&vals[0]<=10000&&(["r","c","hc"].includes(key)?vals[0]>=0:vals[0]>0))dimensions[key]=vals[0];else dimensions[key]=null;}
  const missing=spec.keys.filter(k=>dimensions[k]===null);
  const material=(combined.match(/(?:^|\n|;)\s*material\s*[:=]\s*([^\n;]{1,200})/i)||combined.match(/\bmade\s+of\s+([^.;\n]{1,200})/i)||[])[1]||"";
  const load=(combined.match(/(?:^|\n|;)\s*(?:load|loading)\s*[:=]\s*([^\n;]{1,500})/i)||[])[1]||"";
  const questions=missing.map(k=>"Provide "+(labelMap[k]||k)+" in mm.");
  return {...base,family,dimensions_mm:dimensions,material,load,observations:[spec.title+" explicitly described"],status:missing.length?"clarification":"ready_for_confirmation",message:missing.length?"I need the following labels before reconstructing the geometry.":"All required geometry labels are present. Confirm them before generating the model. Material and loading remain necessary for physical validation.",questions};
 }
 function normalizeOCR(raw){
  // Normalize only explicit label syntax; never assign bare numbers to a feature.
  let text=String(raw||"").replace(/[\u2010-\u2015\u2212]/g,"-").replace(/[＝]/g,"=").replace(/(\b(?:d|l|r|od|id|length|a|b|w|t))\s*([123])\s*([:=])/gi,"$1$2 $3").replace(/\b([Ii|])([123])\s*([:=])/g,"l$2 $3");
  if(/\b(?:all\s+dimensions\s+(?:are\s+)?in\s+mm|dimensions\s+in\s+millimetres|dimensions\s+in\s+millimeters|dimension\s+schedule\s*\(mm\))\b/i.test(text)||/dimension\s+schedule\s*\(mm\)/i.test(text)){
    text=text.replace(/\b(d[1-5]|l[1-5]|b[123]|bl[12]|fd|ft|pcd|hd|hc|c|od|id|length|r|a|b|w|t)\s*[:=]\s*(\d+(?:\.\d+)?)(?![\d.])(?=\s*(?:[;,\n]|$|\b(?:d[1-5]|l[1-5]|b[123]|bl[12]|fd|ft|pcd|hd|hc|c|od|id|length|r|a|b|w|t)\s*[:=]))/gi,"$1=$2 mm");
  }
  return text;
 }
 function clarification(text,previous={}){
  const value=String(text||"").trim();
  // A complete explicit description is an authoritative replacement, not an
  // appended OCR fragment. Unrelated or unsupported input must also stand alone.
  const direct=local(value);
  if(direct.status==="ready_for_confirmation"||direct.status==="unsupported_geometry"||direct.status==="unrelated")return direct;
  const combined=local(value,previous);
  if(!previous.family||!families[previous.family])return combined;
  if(direct.family!=="unsupported"&&direct.family!==previous.family)return direct;
  const family=previous.family,spec=families[family];
  const revised={...previous.dimensions_mm};let edited=false;
  for(const key of spec.keys){
    const pattern=new RegExp("(?:^|[^a-zA-Z0-9_])"+key+"\\s*[:=]\\s*(\\d+(?:\\.\\d+)?)\\s*mm\\b","gi");
    const vals=[...value.matchAll(pattern)].map(x=>Number(x[1]));
    if(vals.length){edited=true;revised[key]=vals.every(v=>v===vals[0])&&Number.isFinite(vals[0])&&vals[0]<=10000&&(["r","c","hc"].includes(key)?vals[0]>=0:vals[0]>0)?vals[0]:null;}
  }
  if(!edited)return combined;
  if(combined.status==="unsupported_geometry"||combined.status==="unrelated")return combined;
  const material=direct.material||previous.material||"",load=direct.load||previous.load||"";
  const missing=spec.keys.filter(k=>revised[k]==null);
  // Rebuild canonical history so rejected OCR readings cannot recur.
  const transcript=spec.title+"; "+spec.keys.filter(k=>revised[k]!=null).map(k=>k+"="+revised[k]+" mm").join("; ")+(material?"; material: "+material:"")+(load?"; load: "+load:"");
  return {...combined,family,dimensions_mm:revised,material,load,transcript,status:missing.length?"clarification":"ready_for_confirmation",observations:["Explicitly supplied corrections supersede earlier uncertain readings."],questions:missing.map(k=>"Provide "+(labelMap[k]||k)+" in mm."),message:missing.length?"Updated the supplied labels. Please clarify the remaining dimensions.":"Updated the supplied labels. Review the geometry before generating the 3D analysis."};
 }
 function steps(report){
  if(!report||!report.original)return [];
  const sleeve=report.family==="sleeve",label=sleeve?"bore entrance chamfer":"transition radius";
  return [{title:"Reconstruct original",description:"Inspect the geometry generated from confirmed dimensions. No hidden features have been inferred.",view:"original"},{title:"Locate the concern",description:report.findings[0]?.risk||"Review transition geometry.",view:"risk"},{title:report.changed?"Visualize candidate modification":"Review existing transition",description:report.changed?"Change "+label+" from "+report.original.r+" to "+report.proposed.r+" mm. This is a geometric concept, not a validated optimum.":"No automatic modification was justified by the available geometry.",view:"proposal"},{title:"Verify before implementation",description:"Check material, load cases, tolerances, interfaces and applicable standards. Independently validate stresses, fatigue and manufacturing feasibility before use.",view:"verify"}];
 }
 return {families,local,steps,normalizeOCR,clarification};
})();
if(typeof module!=='undefined')module.exports=Agent;
