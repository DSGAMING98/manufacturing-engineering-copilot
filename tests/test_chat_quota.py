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
