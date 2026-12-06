"""Local dashboard server. Optional password gate, bind loopback only."""
import os, secrets, hmac, time, urllib.parse, html
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
ROOT=Path(__file__).resolve().parent
PASSWORD=os.environ.get('BL_PASSWORD',''); USER=os.environ.get('BL_USERNAME','peneliti')
SESSIONS={}; PORT=int(os.environ.get('BL_PORT','8501'))
class Handler(SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(ROOT),**kw)
 def authorized(self):
  from http.cookies import SimpleCookie
  try:
   c=SimpleCookie(self.headers.get('Cookie','')); token=c['bl_session'].value
   return SESSIONS.get(token,0)>time.time()
  except (KeyError,ValueError):return False
 def redirect(self,to,cookie=None):
  self.send_response(303);self.send_header('Location',to)
  if cookie:self.send_header('Set-Cookie',cookie)
  self.end_headers()
 def do_GET(self):
  p=urllib.parse.urlsplit(self.path).path
  if p=='/logout':
   from http.cookies import SimpleCookie
   try:SESSIONS.pop(SimpleCookie(self.headers.get('Cookie',''))['bl_session'].value,None)
   except (KeyError,ValueError):pass
   return self.redirect('/login.html','bl_session=; Max-Age=0; Path=/; HttpOnly; SameSite=Strict')
  if p=='/login.html' or p in ('/assets/logo.png','/assets/style.css','/assets/login-volcano.jpg'):return super().do_GET()
  if PASSWORD and not self.authorized():return self.redirect('/login.html')
  if p=='/':self.path='/index.html'
  if not (p=='/' or p=='/index.html' or p.startswith('/assets/')):self.send_error(404);return
  super().do_GET()
 def do_POST(self):
  if self.path!='/login':return self.send_error(404)
  try:
   length=int(self.headers.get('Content-Length','0'))
   if not 0<length<4096:return self.send_error(400)
   f=urllib.parse.parse_qs(self.rfile.read(length).decode());u=f.get('username',[''])[0];p=f.get('password',[''])[0]
  except (ValueError,UnicodeError):return self.send_error(400)
  if not PASSWORD:return self.redirect('/')
  if not (hmac.compare_digest(u.encode(),USER.encode()) and hmac.compare_digest(p.encode(),PASSWORD.encode())):time.sleep(.5);return self.redirect('/login.html?error=1')
  token=secrets.token_urlsafe(32);SESSIONS[token]=time.time()+8*3600
  persistence='; Max-Age=28800' if f.get('remember-session') else ''
  self.redirect('/',f'bl_session={token}{persistence}; Path=/; HttpOnly; SameSite=Strict')
 def list_directory(self,path):self.send_error(404)
if __name__=='__main__':
 print(f'BencanaLens: http://127.0.0.1:{PORT}/login.html');print('Login lokal aktif' if PASSWORD else 'Mode demo lokal tanpa kata sandi (atur BL_PASSWORD untuk login)')
 ThreadingHTTPServer(('127.0.0.1',PORT),Handler).serve_forever()
