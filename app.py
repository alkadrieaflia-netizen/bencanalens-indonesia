"""Optional Streamlit integration. Main web UI is shared with index.html."""
import os, hmac, base64, re
from pathlib import Path
import streamlit as st
import streamlit.components.v1 as components
P=Path(__file__).resolve().parent
st.set_page_config(page_title='BencanaLens Indonesia',page_icon=str(P/'assets/logo.png'),layout='wide')
password=os.environ.get('BL_PASSWORD',''); username=os.environ.get('BL_USERNAME','peneliti')
if password and not st.session_state.get('bl_authenticated'):
 st.image(str(P/'assets/logo.png'),width=90)
 st.title('BencanaLens Indonesia');st.caption('Workspace analitik · snapshot penelitian')
 with st.form('login'):
  user=st.text_input('Username');pw=st.text_input('Kata sandi',type='password')
  if st.form_submit_button('Masuk'):
   if hmac.compare_digest(user.encode(),username.encode()) and hmac.compare_digest(pw.encode(),password.encode()):st.session_state.bl_authenticated=True;st.rerun()
   else:st.error('Username atau kata sandi salah.')
 st.stop()
if password and st.button('Keluar'):
 st.session_state.bl_authenticated=False;st.rerun()
html=(P/'index.html').read_text(encoding='utf-8');logo='data:image/png;base64,'+base64.b64encode((P/'assets/logo.png').read_bytes()).decode()
html=html.replace('assets/logo.png',logo)
for name in ['style.css','overview.css','history.css','monthly.css']:
 css=(P/'assets'/name).read_text(encoding='utf-8');html=html.replace(f'<link rel="stylesheet" href="assets/{name}">','<style>'+css+'</style>')
inline_scripts=[]
for name in ['plotly.min.js','data.js','overview.js','history-model.js','history.js','monthly.js','spatial-data.js','spatial.js','app.js']:
 script=(P/'assets'/name).read_text(encoding='utf-8').replace('</script','<\\/script')
 pattern=re.compile(r'<script\s+(?:defer\s+)?src="assets/'+re.escape(name)+r'(?:\?[^"]*)?"></script>')
 inline_scripts.append(script)
 html=pattern.sub('',html)
html=html.replace('</body>',''.join('<script>'+script+'</script>' for script in inline_scripts)+'</body>')
components.html(html,height=1000,scrolling=True)
