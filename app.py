"""Her garden: a full-screen animated site. Run with:  streamlit run app.py"""
from pathlib import Path
import streamlit as st
import streamlit.components.v1 as components

st.set_page_config(page_title="Her garden", page_icon="🦋", layout="wide")
st.markdown("""<style>
  header, footer, [data-testid="stToolbar"], [data-testid="stDecoration"] { display: none !important; }
  .stApp { background: #05041a; }
  .block-container, [data-testid="stMainBlockContainer"] { padding: 0 !important; max-width: 100% !important; }
  [data-testid="stVerticalBlock"] { gap: 0 !important; }
  iframe { display: block; width: 100vw !important; height: 100vh !important; height: 100dvh !important; border: 0; }
</style>""", unsafe_allow_html=True)

garden = components.declare_component("her_garden", path=str(Path(__file__).parent / "component"))
garden(key="garden")
