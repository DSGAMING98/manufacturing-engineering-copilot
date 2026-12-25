import json
from html.parser import HTMLParser
from pathlib import Path
import unittest
ROUTES={"/workbench":"phase5/web/index.html","/drawing-intelligence":"drawing-intelligence/index.html","/copilot4":"copilot4/index.html"}
class NavParser(HTMLParser):
 def __init__(self):
  super().__init__();self.inside=False;self.links=[]
 def handle_starttag(self,tag,attrs):
  attrs=dict(attrs)
  if tag=="nav" and attrs.get("aria-label")=="Switch engineering workspace":self.inside=True
  if self.inside and tag=="a":self.links.append((attrs.get("href"),attrs.get("aria-current")))
 def handle_endtag(self,tag):
  if tag=="nav":self.inside=False
class VersionNavigationTest(unittest.TestCase):
 def test_all_six_directions(self):
  config=json.loads(Path("vercel.json").read_text())
  rewrites={r["source"]:r["destination"] for r in config["rewrites"]}
  self.assertEqual(rewrites["/"],"/copilot4/index.html")
  for route,page in ROUTES.items():
   with self.subTest(route=route):
    self.assertEqual(rewrites[route],"/"+page)
    p=NavParser();p.feed(Path(page).read_text())
    self.assertEqual(set(x[0] for x in p.links),set(ROUTES))
    self.assertEqual(len(p.links),3)
    self.assertEqual([x[0] for x in p.links if x[1]=="page"],[route])
    for dest,_ in p.links:self.assertTrue(Path(ROUTES[dest]).is_file())
