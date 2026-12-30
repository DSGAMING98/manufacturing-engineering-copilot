
import math,re
SHAPES={"box","cylinder","ring","sphere","cone","gear","bearing","tube","wheel_rim","grousers","spoked_hub"}
EVIDENCE={"visible","user_stated","hypothetical"}
DAMAGE_SHAPES={"wheel_rim","grousers"}
OPERATIONS={"inspect","adjust","replace","repair"}
def short(x,n=220):
    return x.strip()[:n] if isinstance(x,str) else ""
def vec(x,lo,hi):
    if not isinstance(x,list) or len(x)!=3 or any(type(v) not in (int,float) or not math.isfinite(v) or not lo<=v<=hi for v in x): raise ValueError("invalid vector")
    return x
def damage(x):
    """Illustrative defect sectors, not measured hole counts or locations."""
    if not isinstance(x,list) or len(x)>8 or any(type(v) is not int or not 0<=v<24 for v in x) or len(set(x))!=len(x): raise ValueError("invalid damage sectors")
    return sorted(x)
def part(p):
    if not isinstance(p,dict) or not isinstance(p.get("id"),str) or not re.fullmatch(r"[a-zA-Z0-9_-]{1,32}",p["id"]) or p.get("shape") not in SHAPES or p.get("evidence") not in EVIDENCE or not short(p.get("name")): raise ValueError("invalid part")
    out={"id":p["id"],"name":short(p["name"],80),"shape":p["shape"],"size":vec(p.get("size"),.05,20),"position":vec(p.get("position"),-20,20),"rotation":vec(p.get("rotation",[0,0,0]),-360,360),"evidence":p["evidence"],"note":short(p.get("note"),350)}
    if "damage" in p:
        if p["shape"] not in DAMAGE_SHAPES: raise ValueError("damage unsupported")
        out["damage"]=damage(p["damage"])
    return out
def normalize_assembly(a):
    """A bounded illustrative scene, never dimensional CAD or simulated physics."""
    if not isinstance(a,dict): return None
    try:
        if not short(a.get("title")) or not isinstance(a.get("parts"),list) or not 1<=len(a["parts"])<=16: return None
        parts=[part(p) for p in a["parts"]]; ids={p["id"] for p in parts}; by_id={p["id"]:p for p in parts}
        if len(ids)!=len(parts): return None
        steps=[]
        raw=a.get("steps",[])
        if not isinstance(raw,list) or len(raw)>6: return None
        for s in raw:
            if not isinstance(s,dict) or not short(s.get("title")) or not short(s.get("action")) or not short(s.get("verify")): return None
            targets=s.get("targets",[])
            if not isinstance(targets,list) or len(targets)>16 or any(not isinstance(x,str) or x not in ids for x in targets): return None
            targets=list(dict.fromkeys(targets))
            edits=s.get("edits",[])
            if not isinstance(edits,list) or len(edits)>8: return None
            changes=[]
            for e in edits:
                if not isinstance(e,dict) or not isinstance(e.get("id"),str) or e["id"] not in ids or set(e)-{"id","position","size","rotation","damage"}: return None
                change={"id":e["id"]}
                for k,lo,hi in (("position",-20,20),("size",.05,20),("rotation",-360,360)):
                    if k in e: change[k]=vec(e[k],lo,hi)
                if "damage" in e:
                    if by_id[e["id"]]["shape"] not in DAMAGE_SHAPES:return None
                    change["damage"]=damage(e["damage"])
                if len(change)<2:return None
                changes.append(change)
            status=s.get("evidence","suspected")
            if status not in ("suspected","reported","visible_anomaly"):status="suspected"
            if not targets and changes:targets=list(dict.fromkeys(e["id"] for e in changes))
            if not targets:return None
            operation=s.get("operation","adjust" if changes else "inspect")
            if not isinstance(operation,str) or operation not in OPERATIONS:return None
            if operation=="inspect" and changes:return None
            if any("damage" in e for e in changes) and operation not in ("replace","repair"):return None
            if operation=="replace" and not changes and len(targets)>2:return None
            procedure=s.get("procedure",[])
            if not isinstance(procedure,list) or len(procedure)>5 or any(not short(x) for x in procedure):return None
            steps.append({"operation":operation,"procedure":[short(x,300) for x in procedure],"title":short(s["title"],100),"problem":short(s.get("problem"),260),"impact":short(s.get("impact"),260),"evidence":status,"action":short(s["action"],500),"verify":short(s["verify"],500),"targets":targets,"edits":changes})
        return {"title":short(a["title"],120),"parts":parts,"steps":steps,"units":"relative illustrative units","scope":"conceptual, not measured; hidden parts are hypothetical"}
    except (ValueError,TypeError,KeyError,OverflowError): return None

def recover_scene(a):
    """Keep valid original parts only; do not invent a missing part or carry edits across rejected stages."""
    if not isinstance(a,dict):return None
    original=normalize_assembly({**a,"steps":[]})
    if original is None:return None
    raw=a.get("steps")
    if not isinstance(raw,list) or not raw:return None
    # Preserve only the valid prefix, so cumulative edits never depend on omitted changes.
    accepted=[]
    for s in raw[:6]:
        candidate=normalize_assembly({**a,"steps":[*accepted,s]})
        if candidate is None:break
        accepted.append(s)
    if not accepted:return None
    out=normalize_assembly({**a,"steps":accepted})
    if out:out["partial"]=True
    return out
