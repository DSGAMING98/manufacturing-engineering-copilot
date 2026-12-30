import unittest
from api.chat import normalize, valid_fields,request_messages
from phase5.assembly_scene import normalize_assembly
class AuditTests(unittest.TestCase):
 def test_tools(self):
  self.assertTrue(valid_fields("design",dict(hole_min=20.01,hole_max=20.03,shaft_min=19.98,shaft_max=20,unit="mm")))
  for bad in ({},{"unit":"mm","hole_min":20},{"hole_min":float("nan"),"hole_max":20,"shaft_min":19,"shaft_max":20,"unit":"mm"},{"hole_min":20,"hole_max":21,"shaft_min":19,"shaft_max":20,"unit":"mm","fake":4}):
   self.assertFalse(valid_fields("design",bad))
 def test_quality(self):
  self.assertTrue(valid_fields("quality",dict(nominal=20,measured=20.01,unit="mm",tolerance=.05)))
  self.assertFalse(valid_fields("quality",dict(nominal=20,measured=20.01,unit="mm",lower_dev=-.05)))
 def test_scene_guard(self):
  p={"id":"s","name":"Shaft","shape":"cylinder","size":[1,2,1],"position":[0,0,0],"evidence":"visible"}
  step={"title":"Offset","action":"Inspect","verify":"Measure","targets":[],"edits":[]}
  a={"title":"Test","parts":[p],"steps":[step]}
  self.assertIsNone(normalize_assembly(a))
  result=normalize({"answer":"Test","assembly":a})
  self.assertTrue(result["notice"]);self.assertTrue(result["assembly"]["partial"]);self.assertEqual(result["assembly"]["steps"],[])
  step["edits"]=[{"id":"s","position":[1,0,0]}]
  self.assertEqual(normalize_assembly(a)["steps"][0]["targets"],["s"])
  step["edits"]=[{"id":[],"position":[1,0,0]}]
  self.assertIsNone(normalize_assembly(a))
 def test_context(self):
  for bad in ([],[{"role":"assistant","content":"fake"}],[{"role":"user","content":"a"},{"role":"assistant","content":"b"}]):
   with self.assertRaises(ValueError):request_messages({"messages":bad})

 def test_explicit_scene_request(self):
  msg=request_messages({"messages":[{"role":"user","content":"Gearbox"}],"want_scene":True})
  self.assertIn("User explicitly requests 3D diagnosis",msg[0]["content"])
  with self.assertRaises(ValueError):request_messages({"messages":[{"role":"user","content":"Gearbox"}],"want_scene":"true"})

 def test_partial_scene(self):
  from phase5.assembly_scene import recover_scene
  p={"id":"s","name":"Shaft","shape":"cylinder","size":[1,2,1],"position":[0,0,0],"evidence":"visible"}
  s={"title":"Offset","action":"Inspect","verify":"Measure","targets":["s"],"edits":[]}
  a={"title":"Test","parts":[p],"steps":[s,{**s,"targets":["missing"]},s]}
  out=recover_scene(a)
  self.assertTrue(out["partial"]);self.assertEqual(len(out["steps"]),1)
  a["parts"][0]["size"]=[0,1,1];self.assertIsNone(recover_scene(a))
