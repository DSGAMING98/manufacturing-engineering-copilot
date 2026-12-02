import unittest
from api.drawing import clean_result, check_image

class DrawingVisionTests(unittest.TestCase):
    def test_unknown_family(self):
        self.assertEqual(clean_result({"family":"pump","dimensions_mm":{"a":12}})["dimensions_mm"],{})
    def test_unknown_dimensions(self):
        result=clean_result({"family":"shaft","dimensions_mm":{"d1":40,"d2":"unknown","l1":True,"r":-1}})
        self.assertEqual(result["dimensions_mm"],{"d1":40,"d2":None,"l1":None,"l2":None,"r":None})
    def test_invalid_image(self):
        with self.assertRaises(ValueError):
            check_image("data:image/png;base64,aGVsbG8=")
    def test_unsupported_list(self):
        self.assertEqual(clean_result({"family":[]})["family"],"unsupported")

    def test_new_families(self):
        for family, key in [('shaft3','d3'),('sleeve','od')]:
            self.assertEqual(clean_result({'family':family,'dimensions_mm':{key:25}})['dimensions_mm'][key],25)

    def test_unrelated_abstains(self):
        r = clean_result({'family':'shaft','status':'unrelated','dimensions_mm':{'d1':40},'findings':[{'title':'x','risk':'y','action':'z'}]})
        self.assertEqual(r['family'],'unsupported')
        self.assertEqual(r['dimensions_mm'],{})
        self.assertEqual(r['findings'],[])
    def test_incomplete_cannot_be_ready(self):
        r = clean_result({'family':'shaft','status':'ready_for_confirmation','dimensions_mm':{'d1':40}})
        self.assertEqual(r['status'],'clarification')
        self.assertTrue(r['questions'])
