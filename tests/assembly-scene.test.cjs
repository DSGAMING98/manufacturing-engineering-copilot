const assert=require('node:assert/strict');const A=require('../copilot4/assembly.js');assert(A.valid(A.example));const before=A.stage(A.example,0),after=A.stage(A.example,2);assert.equal(before.find(p=>p.id==='watch').position[0],.9);assert.equal(after.find(p=>p.id==='watch').position[0],0);assert.equal(A.example.parts.find(p=>p.id==='watch').position[0],.9);for(const shape of ['box','cylinder','ring','sphere','cone']){const m=A.mesh(shape);assert(m.v.length&&m.f.length);assert(m.f.every(f=>f.every(i=>i>=0&&i<m.v.length)))}let invalid=JSON.parse(JSON.stringify(A.example));invalid.parts[0].size[0]=-1;assert(!A.valid(invalid));invalid=JSON.parse(JSON.stringify(A.example));invalid.steps[0].targets=['unknown'];assert(!A.valid(invalid));console.log('Assembly model validation, mesh topology indices and cumulative edits passed');
const original=JSON.stringify(A.example.parts);const laid=A.layoutParts(A.example.parts,1);for(let i=1;i<laid.length;i++){const p=laid[i-1],q=laid[i];assert(q.position[0]-p.position[0]>= (Math.hypot(...p.size)+Math.hypot(...q.size))/2)}assert.equal(JSON.stringify(A.example.parts),original);const f=A.fitBounds([[-20,-10,0],[20,10,0]],900,550);assert.equal(f.scale,20);assert.equal(f.cx,0);assert.equal(f.cy,0);console.log('Full exploded spacing, immutable original geometry and viewport fit passed');

for(const a of [A.benchmarks.gearbox,A.benchmarks.bearing]){assert(A.valid(a));const first=A.states(a,0);assert(A.hasChange(first.before,first.after,first.diagnostic.targets));const second=A.states(a,1);assert(!A.hasChange(second.before,second.after,second.diagnostic.targets));assert(second.diagnostic.problem&&second.diagnostic.impact);assert.equal(second.diagnostic.evidence,'suspected');assert(a.parts.every(p=>p.evidence==='hypothetical'))}for(const shape of ['gear','bearing']){const m=A.mesh(shape);assert(m.v.length&&m.f.every(f=>f.every(i=>i>=0&&i<m.v.length)))}console.log('Both diagnostic benchmarks, before/after and inspection-only cases passed');

// Topology, shared axes, conditional replacement and animation interpolation.
const rover=A.benchmarks.rover;assert(A.valid(rover));
const originalRover=JSON.stringify(rover),rim=rover.parts.find(p=>p.id==='rim'),tread=rover.parts.find(p=>p.id==='tread');
assert.deepEqual(rim.position,tread.position);assert.deepEqual(rim.rotation,tread.rotation);
for(const shape of ['tube','wheel_rim','grousers','spoked_hub']){
 const m=A.mesh(shape);assert(m.v.length>20&&m.f.length>20);assert(m.v.every(v=>v.every(Number.isFinite)));assert(m.f.every(f=>f.every(i=>Number.isInteger(i)&&i>=0&&i<m.v.length)));
}
const damaged=A.mesh('wheel_rim',rim.damage),intact=A.mesh('wheel_rim',[]);const sector=1,angle=(sector*3+.5)*2*Math.PI/72;const faceAt=(m)=>m.f.some(f=>{const pts=f.map(i=>m.v[i]);return pts.every(p=>Math.abs(Math.hypot(p[0],p[2])-.5)<1e-8)&&Math.abs(pts.reduce((x,p)=>x+p[1],0)/pts.length)<1e-8&&Math.abs(Math.atan2(pts.reduce((x,p)=>x+p[2],0),pts.reduce((x,p)=>x+p[0],0))-angle)<.001});assert(faceAt(intact)&&!faceAt(damaged),'punctures remove actual outer shell faces');
assert.notDeepEqual(A.mesh('grousers',tread.damage).v,A.mesh('grousers',[]).v,'bent grousers modify vertices');
const inspection=A.states(rover,0);assert(!A.hasChange(inspection.before,inspection.after,inspection.diagnostic.targets));
const r=A.states(rover,1);assert(A.hasChange(r.before,r.after,r.diagnostic.targets));assert.deepEqual(r.after[0].damage,[]);
const frames=[0,.12,.3,.5,.7,.9,1].map(t=>A.frameAt(rover,1,t));
assert.deepEqual(frames[0].parts.map(p=>p.position),r.before.map(p=>p.position));
assert.deepEqual(frames[6].parts.map(p=>p.position),r.after.map(p=>p.position));
assert.deepEqual(frames[6].parts[0].damage,[]);assert(frames[3].parts[0].position[1]>rim.position[1]);assert.deepEqual(frames[3].parts[2].position,r.before[2].position,'non-replaced hub stays fixed');
assert.equal(frames[0].phase,'inspect');assert.equal(frames[3].phase,'intervention');assert.equal(frames[6].phase,'verify');
assert.equal(JSON.stringify(rover),originalRover,'animation is immutable');
assert(A.planText(rover).includes('Verification:'));assert(A.planText(rover).includes(rover.steps[1].procedure[1]));
const malformed=structuredClone(rover);malformed.parts[0].damage=[24];assert(!A.valid(malformed));malformed.parts[0].damage=[1];malformed.steps[1].operation='inspect';assert(!A.valid(malformed));
const gear=A.benchmarks.gearbox;const middle=A.frameAt(gear,0,.5).parts.find(p=>p.id==='gearB');assert(middle.position[2]>0&&middle.position[2]<.6,'adjustment interpolates');
console.log('Wheel shell punctures, bent tread, shared axis, immutable playback, replacement and written plan tests passed');

// Real failure pattern observed during live AI playtesting: equal tread/rim
// diameters, missing puncture geometry and a centered axle rotated 90 degrees.
const live=structuredClone(A.benchmarks.rover);
live.parts[0].evidence='user_stated';live.parts[0].note='Punctured metallic rim';delete live.parts[0].damage;
live.parts[1].size=live.parts[0].size.slice();live.parts.find(p=>p.id==='axle').position=[0,0,0];live.parts.find(p=>p.id==='axle').rotation=[90,0,0];live.parts.find(p=>p.id==='axle').note='Central axle cylinder';
const fitted=A.prepareVisualScene(live),fr=fitted.parts[0],ft=fitted.parts[1],fa=fitted.parts.find(p=>p.id==='axle');
assert.equal(fr.damage.length,1);assert(fr.note.includes('not measured'));assert(Math.abs(ft.size[0]*.456-fr.size[0]*.5)<1e-8);assert.deepEqual(fa.rotation,fr.rotation);
assert.deepEqual(A.stage(fitted,2)[0].damage,[]);assert.equal(live.parts[0].damage,undefined);assert(A.valid(fitted));
const uncertain=structuredClone(live);uncertain.parts[0].note='Possible puncture';assert.equal(A.prepareVisualScene(uncertain).parts[0].damage,undefined);
const intentional=structuredClone(live);intentional.steps[1].edits.push({id:'axle',rotation:[0,0,0]});assert.deepEqual(A.prepareVisualScene(intentional).parts.find(p=>p.id==='axle').rotation,[90,0,0]);
console.log('Live wheel regression: mating envelope, axle axis, representative reported damage, and no mutation passed');
