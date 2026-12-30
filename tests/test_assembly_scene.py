import unittest
from phase5.assembly_scene import normalize_assembly
class SceneTest(unittest.TestCase):
 def test_scene(self):
  p={"id":"a","name":"part","shape":"ring","size":[1,1,1],"position":[0,0,0],"rotation":[0,0,0],"evidence":"hypothetical"}
  a={"title":"test","parts":[p],"steps":[{"title":"align","action":"inspect","verify":"measure","targets":["a"],"edits":[{"id":"a","position":[0,1,0]}]}]}
  self.assertIsNotNone(normalize_assembly(a))
  a["steps"][0]["edits"][0]["id"]="missing"
  self.assertIsNone(normalize_assembly(a))
 def test_bad(self):
  self.assertIsNone(normalize_assembly({"title":"bad","parts":[{"shape":"malicious"}]}))
if __name__=="__main__": unittest.main()

class DiagnosticTest(unittest.TestCase):
 def test_evidence_and_fields(self):
  from phase5.assembly_scene import normalize_assembly
  p={"id":"gear","name":"Gear","shape":"gear","size":[2,1,2],"position":[0,0,0],"evidence":"hypothetical"}
  s={"title":"Offset","problem":"Possible axial gap","impact":"Uneven contact","evidence":"suspected","action":"Measure","verify":"Check spec","targets":["gear"],"edits":[]}
  out=normalize_assembly({"title":"Test","parts":[p],"steps":[s]})
  self.assertEqual(out["steps"][0]["problem"],"Possible axial gap")
  self.assertEqual(out["steps"][0]["evidence"],"suspected")
  s["evidence"]="guaranteed";self.assertEqual(normalize_assembly({"title":"Test","parts":[p],"steps":[s]})["steps"][0]["evidence"],"suspected")

class RepairProcedureTest(unittest.TestCase):
 def scene(self):
  return {"title":"Wheel","parts":[{"id":"rim","name":"Rim","shape":"wheel_rim","size":[9,3,9],"position":[0,0,0],"evidence":"visible","damage":[1,4,7]}],"steps":[{"title":"Replace shell","operation":"replace","procedure":["Isolate","Use approved procedure"],"action":"Replace if required","verify":"Inspect against approved specifications","targets":["rim"],"edits":[{"id":"rim","damage":[]}]}]}
 def test_procedure_and_damage(self):
  a=self.scene();out=normalize_assembly(a)
  self.assertEqual(out["parts"][0]["damage"],[1,4,7])
  self.assertEqual(out["steps"][0]["edits"][0]["damage"],[])
  self.assertEqual(out["steps"][0]["procedure"],["Isolate","Use approved procedure"])
  self.assertEqual(out["steps"][0]["operation"],"replace")
 def test_reject_invalid_fields(self):
  from copy import deepcopy
  for bad in ([24],[-1],[1,1],[True],[1.5],list(range(9)),"1"):
   a=self.scene();a["parts"][0]["damage"]=bad;self.assertIsNone(normalize_assembly(a))
  for operation in ("inspect","adjust","bogus",[]):
   a=self.scene();a["steps"][0]["operation"]=operation;self.assertIsNone(normalize_assembly(a))
  for procedure in ("not a list",[""],[1],["a"]*6):
   a=self.scene();a["steps"][0]["procedure"]=procedure;self.assertIsNone(normalize_assembly(a))
  a=self.scene();a["parts"][0]["shape"]="box";self.assertIsNone(normalize_assembly(a))
 def test_text_only_downgrades_evidence(self):
  from api.chat import normalize
  a=self.scene();a["steps"][0]["evidence"]="visible_anomaly";out=normalize({"answer":"test","assembly":a})
  self.assertEqual(out["assembly"]["parts"][0]["evidence"],"hypothetical")
  self.assertEqual(out["assembly"]["steps"][0]["evidence"],"suspected")

class RecoveryTest(unittest.TestCase):
 def test_partial_part_and_stage_recovery(self):
  from phase5.assembly_scene import recover_scene
  p={"id":"a","name":"Rim","shape":"wheel_rim","size":[9,3,9],"position":[0,0,0],"evidence":"reported","damage":[1]}
  malformed={"id":"b","name":"Part","shape":"unsupported"}
  s={"title":"Inspect","action":"Inspect","verify":"Compare","targets":["a"],"edits":[]}
  out=recover_scene({"title":"Test","parts":[p,malformed],"steps":[s,{**s,"targets":["b"]}]})
  self.assertEqual(len(out["parts"]),1);self.assertEqual(out["parts"][0]["evidence"],"user_stated")
  self.assertEqual(len(out["steps"]),1);self.assertTrue(out["partial"])
  out=recover_scene({"title":"Test","parts":[p],"steps":[{**s,"targets":["b"]}]})
  self.assertEqual(out["steps"],[]);self.assertTrue(out["partial"])
 def test_optional_nulls(self):
  p={"id":"a","name":"Axle","shape":"cylinder","size":[1,3,1],"position":[0,0,0],"rotation":None,"evidence":None,"damage":[]}
  a=normalize_assembly({"title":"Test","parts":[p],"steps":[]});self.assertIsNotNone(a);self.assertEqual(a["parts"][0]["evidence"],"hypothetical")
