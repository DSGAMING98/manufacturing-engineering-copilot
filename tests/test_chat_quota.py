import unittest
from email.message import Message
from unittest.mock import patch
from io import BytesIO
from urllib.error import HTTPError
from api import chat
class QuotaTest(unittest.TestCase):
 def tearDown(self):chat.COOLDOWN_UNTIL=0
 def test_explicit_reset(self):
  h=Message();h["Retry-After"]="12.5";h["x-ratelimit-reset-tokens"]="12.5s"
  d=chat.rate_limit_payload(h)
  self.assertEqual(d["retry_after_seconds"],13)
  self.assertEqual(d["token_reset"],"12.5s")
 def test_unknown_reset(self):
  self.assertIsNone(chat.rate_limit_payload(Message())["retry_after_seconds"])
 def test_429_does_not_retry(self):
  h=Message();h["Retry-After"]="42"
  err=HTTPError("https://api.groq.com/openai/v1/chat/completions",429,"quota",h,BytesIO(b'{"error":{"code":"rate_limit_exceeded"}}'))
  with patch.dict(chat.os.environ,{"GROQ_API_KEY":"test"}),patch.object(chat.urllib.request,"urlopen",side_effect=err) as req:
   msg=chat.request_messages({"messages":[{"role":"user","content":"Analyze a gearbox"}]})
   status,out=chat.infer(msg)
   self.assertEqual(status,429);self.assertEqual(out["retry_after_seconds"],42)
   self.assertEqual(chat.infer(msg)[0],429)
   self.assertEqual(req.call_count,1)
if __name__=="__main__":unittest.main()

class SceneRetryTest(unittest.TestCase):
 def tearDown(self):chat.COOLDOWN_UNTIL=0
 def test_invalid_scene_then_valid(self):
  import json
  from unittest.mock import MagicMock
  def provider(body):
   r=MagicMock();r.__enter__.return_value=r;r.headers={};r.read.return_value=json.dumps({"choices":[{"message":{"content":json.dumps(body)}}]}).encode();return r
  part={"id":"a","name":"Rim","shape":"wheel_rim","size":[9,3,9],"position":[0,0,0],"evidence":"user_stated"}
  invalid={"answer":"Original report","assembly":{"title":"Wheel","parts":[{**part,"shape":"unsupported"}],"steps":[]}}
  valid={"answer":"Corrected report","assembly":{"title":"Wheel","parts":[part],"steps":[{"title":"Inspect","action":"Inspect","verify":"Check drawing","targets":["a"],"edits":[],"operation":"inspect"}]}}
  with patch.dict(chat.os.environ,{"GROQ_API_KEY":"test"}),patch.object(chat.urllib.request,"urlopen",side_effect=[provider(invalid),provider(valid)]) as req:
   msg=chat.request_messages({"messages":[{"role":"user","content":"3D wheel diagnosis"}],"want_scene":True})
   status,out=chat.infer(msg);self.assertEqual(status,200);self.assertEqual(out["answer"],"Corrected report");self.assertEqual(req.call_count,2);self.assertEqual(len(out["assembly"]["steps"]),1)
 def test_recovery_quota_preserves_original(self):
  import json
  from unittest.mock import MagicMock
  r=MagicMock();r.__enter__.return_value=r;r.headers={};r.read.return_value=json.dumps({"choices":[{"message":{"content":json.dumps({"answer":"Keep report","assembly":{"title":"Wheel","parts":[{"shape":"bad"}],"steps":[]}})}}]}).encode()
  h=Message();h["Retry-After"]="42";err=HTTPError("https://api.groq.com/openai/v1/chat/completions",429,"quota",h,BytesIO(b'{}'))
  with patch.dict(chat.os.environ,{"GROQ_API_KEY":"test"}),patch.object(chat.urllib.request,"urlopen",side_effect=[r,err]) as req:
   msg=chat.request_messages({"messages":[{"role":"user","content":"3D wheel diagnosis"}],"want_scene":True})
   status,out=chat.infer(msg);self.assertEqual(status,200);self.assertEqual(out["answer"],"Keep report");self.assertEqual(req.call_count,2);self.assertIsNone(out["assembly"])
