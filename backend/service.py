"""Self-hosted feedback + catalog API. Python standard library only."""
import hashlib, ipaddress, json, os, re, secrets, smtplib, sqlite3, ssl, time, uuid
from email.message import EmailMessage
from contextlib import contextmanager
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
OWNER = "masumvali03@gmail.com"

class BadRequest(ValueError):
    pass

class TooManyRequests(Exception):
    pass

class Service:
    def __init__(self, db=None, mailer=None):
        self.db = str(db or os.environ.get("FEEDBACK_DB", ROOT / "var/feedback.sqlite3"))
        Path(self.db).parent.mkdir(parents=True, exist_ok=True)
        self.salt = secrets.token_hex(16)
        self.mailer = mailer or self.send_email
        with self.connect() as conn:
            conn.executescript("""
            create table if not exists feedback (
                id text primary key, created real not null, payload text not null,
                status text not null, attempts integer not null default 0
            );
            create table if not exists limits (peer text not null, created real not null);
            create table if not exists rule_requests (
                id text primary key, created real not null, country text not null,
                cards text not null, merchant text not null, status text not null
            );
            """)
        os.chmod(self.db, 0o600)

    @contextmanager
    def connect(self):
        conn = sqlite3.connect(self.db, timeout=10)
        try:
            with conn:
                yield conn
        finally:
            conn.close()

    def limit(self, peer):
        key = hashlib.sha256((self.salt + peer).encode()).hexdigest()
        now = time.time()
        with self.connect() as conn:
            conn.execute("begin immediate")
            conn.execute("delete from limits where created < ?", (now-3600,))
            if conn.execute("select count(*) from limits where peer=?", (key,)).fetchone()[0] >= 10:
                raise TooManyRequests()
            conn.execute("insert into limits values (?,?)", (key,now))

    @staticmethod
    def validate(payload):
        if not isinstance(payload, dict):
            raise BadRequest("Expected an object.")
        fields = {}
        for name, limit in [("name",100),("email",254),("topic",100),("message",5000)]:
            value = payload.get(name, "")
            if not isinstance(value,str) or len(value)>limit:
                raise BadRequest("Invalid " + name)
            fields[name] = value.strip()
        if not re.fullmatch(r"[^@\s\r\n]+@[^@\s\r\n]+\.[^@\s\r\n]+", fields["email"]) or not fields["email"].isascii():
            raise BadRequest("Enter a valid email.")
        if not fields["message"]:
            raise BadRequest("Enter your feedback.")
        for name in ["name","email","topic"]:
            if "\r" in fields[name] or "\n" in fields[name]:
                raise BadRequest("Invalid header field.")
        return fields

    def submit(self, payload, peer):
        self.limit(peer)
        if payload.get("website"):
            raise BadRequest("Invalid submission.")
        fields = self.validate(payload)
        identifier = str(uuid.uuid4())
        with self.connect() as conn:
            conn.execute("insert into feedback values (?,?,?,?,0)",
                         (identifier,time.time(),json.dumps(fields),"queued"))
        self.deliver(identifier, fields)
        with self.connect() as conn:
            state = conn.execute("select status from feedback where id=?", (identifier,)).fetchone()[0]
        return {"id":identifier,"status":state}

    def deliver(self, identifier, fields):
        try:
            self.mailer(identifier, fields)
            state = "accepted_by_mail_server"
        except Exception:
            state = "queued"
        with self.connect() as conn:
            conn.execute("update feedback set status=?,attempts=attempts+1 where id=?", (state,identifier))

    def send_email(self, identifier, fields):
        host,user,password = [os.environ.get(k) for k in ["SMTP_HOST","SMTP_USER","SMTP_PASSWORD"]]
        if not all([host,user,password]):
            raise RuntimeError("SMTP is not configured")
        sender = os.environ.get("SMTP_FROM",user)
        message = EmailMessage()
        message["From"],message["To"],message["Reply-To"] = sender,OWNER,fields["email"]
        message["Subject"] = "Card Compass feedback: " + (fields["topic"] or "General")
        message["Message-ID"] = "<"+identifier+"@card-compass.local>"
        message.set_content("Name: "+fields["name"]+"\nEmail: "+fields["email"]+"\n\n"+fields["message"])
        port = int(os.environ.get("SMTP_PORT","587"))
        if port == 465:
            client = smtplib.SMTP_SSL(host,port,timeout=12,context=ssl.create_default_context())
        else:
            client = smtplib.SMTP(host,port,timeout=12)
            client.ehlo()
            client.starttls(context=ssl.create_default_context())
            client.ehlo()
        with client:
            client.login(user,password)
            client.send_message(message)

    def retry(self):
        with self.connect() as conn:
            queued = conn.execute("select id,payload from feedback where status='queued' limit 100").fetchall()
        for identifier,payload in queued:
            self.deliver(identifier,json.loads(payload))
        return len(queued)

    def catalog(self):
        feed = os.environ.get("CATALOG_FEED_URL","").strip()
        if feed:
            if not feed.startswith("https://"):
                raise RuntimeError("Catalog feed must use HTTPS")
            with urlopen(Request(feed,headers={"Accept":"application/json"}),timeout=10) as response:
                raw = response.read(5_000_001)
            if len(raw)>5_000_000:
                raise RuntimeError("Catalog exceeds size limit")
            catalog = json.loads(raw)
            if not isinstance(catalog,dict) or catalog.get("schemaVersion")!=2:
                raise RuntimeError("Invalid shared catalog")
            # Browser performs the detailed schema/reference/URL validation too.
            return catalog
        return json.loads((ROOT/"public/catalog.json").read_text())

    def request_rules(self,payload,peer):
        self.limit(peer)
        catalog=self.catalog()
        cards=payload.get("cards",[])
        country=payload.get("country")
        merchant=payload.get("merchant")
        if not isinstance(cards,list) or not 1<=len(cards)<=100 or any(not isinstance(c,str) for c in cards):
            raise BadRequest("Choose 1–100 cards.")
        known={c["id"]:c for c in catalog["wallet"]}
        if any(c not in known or known[c]["country"]!=country for c in cards):
            raise BadRequest("Invalid card or country.")
        market=next((m for m in catalog["markets"] if m["country"]==country),None)
        if not market or merchant not in [m["id"] for m in market["merchants"]]:
            raise BadRequest("Invalid merchant.")
        identifier=str(uuid.uuid4())
        with self.connect() as conn:
            conn.execute("insert into rule_requests values (?,?,?,?,?,?)",
                (identifier,time.time(),country,json.dumps(cards),merchant,"awaiting_verified_rules"))
        # Refreshes the operator feed; does not invent facts from page text.
        return {"requestId":identifier,"catalog":catalog,"status":"checked_current_feed"}

def make_handler(service, allowed_origin):
    class Handler(BaseHTTPRequestHandler):
        def log_message(self,*args):
            pass # Do not log feedback contact details or request bodies.

        def respond(self,code,payload):
            raw=json.dumps(payload).encode()
            self.send_response(code)
            self.send_header("Content-Type","application/json; charset=utf-8")
            self.send_header("Content-Length",str(len(raw)))
            self.send_header("Cache-Control","no-store")
            self.send_header("X-Content-Type-Options","nosniff")
            if self.headers.get("Origin")==allowed_origin:
                self.send_header("Access-Control-Allow-Origin",allowed_origin)
                self.send_header("Vary","Origin")
            self.end_headers()
            self.wfile.write(raw)

        def do_OPTIONS(self):
            if self.headers.get("Origin")!=allowed_origin:
                self.respond(403,{"error":"Origin not allowed"});return
            self.send_response(204)
            self.send_header("Access-Control-Allow-Origin",allowed_origin)
            self.send_header("Access-Control-Allow-Methods","GET, POST, OPTIONS")
            self.send_header("Access-Control-Allow-Headers","Content-Type")
            self.send_header("Vary","Origin")
            self.end_headers()

        def do_GET(self):
            try:
                if self.path=="/health":
                    self.respond(200,{"status":"ok"})
                elif self.path=="/catalog":
                    self.respond(200,service.catalog())
                else:self.respond(404,{"error":"Not found"})
            except Exception:self.respond(503,{"error":"Catalog currently unavailable"})

        def do_POST(self):
            if self.headers.get("Origin")!=allowed_origin:
                self.respond(403,{"error":"Origin not allowed"});return
            try:
                length=int(self.headers.get("Content-Length","0"))
                if not 0<length<=12000:
                    self.respond(413,{"error":"Invalid body size"});return
                if self.headers.get("Content-Type","").split(";")[0]!="application/json":
                    self.respond(415,{"error":"JSON required"});return
                payload=json.loads(self.rfile.read(length))
                if not isinstance(payload,dict):raise BadRequest("Expected an object")
                peer=self.client_address[0]
                trusted={p.strip() for p in os.environ.get("TRUSTED_PROXY_IPS","").split(",") if p.strip()}
                if peer in trusted and self.headers.get("X-Real-IP"):
                    peer=str(ipaddress.ip_address(self.headers["X-Real-IP"]))
                if self.path=="/feedback":
                    result=service.submit(payload,peer)
                    self.respond(202,result)
                elif self.path=="/resolve-rules":
                    self.respond(200,service.request_rules(payload,peer))
                else:self.respond(404,{"error":"Not found"})
            except (BadRequest,ValueError,json.JSONDecodeError) as error:self.respond(400,{"error":str(error)})
            except TooManyRequests:self.respond(429,{"error":"Too many requests. Try again later."})
            except Exception:self.respond(503,{"error":"Service unavailable. Your message has not been confirmed."})
    return Handler

if __name__=="__main__":
    import sys
    os.umask(0o077)
    service=Service()
    if "--retry" in sys.argv:
        print("Retried",service.retry(),"queued messages")
    else:
        origin=os.environ.get("ALLOWED_ORIGIN","https://masum174.github.io")
        server=ThreadingHTTPServer((os.environ.get("BIND_HOST","127.0.0.1"),int(os.environ.get("PORT","8000"))),make_handler(service,origin))
        print("Card Compass API ready; feedback delivery requires configured SMTP.")
        server.serve_forever()
