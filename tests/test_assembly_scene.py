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
