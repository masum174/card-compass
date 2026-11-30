import importlib.util, json, os, tempfile, threading, unittest
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.error import HTTPError
from http.server import ThreadingHTTPServer

spec=importlib.util.spec_from_file_location("service",Path(__file__).with_name("service.py"))
module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)

class FeedbackTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.sent=[]
        self.service=module.Service(Path(self.tmp.name)/"feedback.sqlite3",lambda identifier,data:self.sent.append((identifier,data)))
        self.payload={"name":"Tester","email":"tester@example.com","topic":"Suggestion","message":"A useful feature","website":""}
    def tearDown(self): self.tmp.cleanup()
    def test_feedback_is_saved_and_handed_to_mailer(self):
        result=self.service.submit(self.payload,"peer")
        self.assertEqual(result["status"],"accepted_by_mail_server")
        self.assertEqual(self.sent[0][1]["email"],"tester@example.com")
    def test_mail_failure_remains_queued_and_can_retry(self):
        def fail(*args):raise OSError("offline")
        self.service.mailer=fail
        result=self.service.submit(self.payload,"peer")
        self.assertEqual(result["status"],"queued")
        self.service.mailer=lambda *args:None
        self.assertEqual(self.service.retry(),1)
        with self.service.connect() as db:
            self.assertEqual(db.execute("select status from feedback where id=?",(result["id"],)).fetchone()[0],"accepted_by_mail_server")
    def test_header_injection_rejected(self):
        with self.assertRaises(module.BadRequest): self.service.submit({**self.payload,"email":"a@example.com\nBcc: victim@example.com"},"peer")
    def test_oversize_message_rejected(self):
        with self.assertRaises(module.BadRequest):self.service.submit({**self.payload,"message":"x"*5001},"peer")
    def test_spam_honeypot_rejected(self):
        with self.assertRaises(module.BadRequest):self.service.submit({**self.payload,"website":"spam"},"peer")
    def test_rate_limit(self):
        for i in range(10):self.service.limit("rate")
        with self.assertRaises(module.TooManyRequests):self.service.limit("rate")
    def test_rule_request_refreshes_feed_and_persists_work(self):
        result=self.service.request_rules({"cards":["neo"],"country":"IN","merchant":"retail"},"peer")
        self.assertEqual(result["status"],"checked_current_feed")
        self.assertEqual(result["catalog"]["schemaVersion"],2)
        with self.service.connect() as db:self.assertEqual(db.execute("select count(*) from rule_requests").fetchone()[0],1)
    def test_unknown_card_rejected(self):
        with self.assertRaises(module.BadRequest):self.service.request_rules({"cards":["fake"],"country":"IN","merchant":"retail"},"peer")
    def test_http_blocks_wrong_origin_and_keeps_records_private(self):
        server=ThreadingHTTPServer(("127.0.0.1",0),module.make_handler(self.service,"https://masum174.github.io"))
        thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
        base="http://127.0.0.1:"+str(server.server_address[1])
        try:
            request=Request(base+"/feedback",data=json.dumps(self.payload).encode(),headers={"Origin":"https://evil.example","Content-Type":"application/json"})
            with self.assertRaises(HTTPError) as error:urlopen(request)
            self.assertEqual(error.exception.code,403);error.exception.close()
            request=Request(base+"/feedback",data=json.dumps(self.payload).encode(),headers={"Origin":"https://masum174.github.io","Content-Type":"application/json"})
            with urlopen(request) as response:
                self.assertEqual(response.status,202)
                self.assertEqual(response.headers["Access-Control-Allow-Origin"],"https://masum174.github.io")
            with self.assertRaises(HTTPError) as error:urlopen(base+"/feedback")
            self.assertEqual(error.exception.code,404);error.exception.close()
        finally:server.shutdown();server.server_close();thread.join()
if __name__=="__main__":unittest.main()
