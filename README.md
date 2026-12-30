# Swaroop TR

A full-screen animated page: a flower heart, a flower garden, then butterflies that spin into a vortex and paint the portrait in. Ten seconds later the portrait breaks back into butterflies.

## Run it
```bash
pip install -r requirements.txt
streamlit run app.py
```
Open http://localhost:8505. Refresh the page to play it again.

## Try it on a phone (same Wi-Fi)
`.streamlit/config.toml` keeps the site on this computer only. To open it from a phone, run
`streamlit run app.py --server.address 0.0.0.0` and open `http://<computer-ip>:8505`.
While it runs, anyone on that network can open the page and see the photo.

## Files
| File | What it is |
|---|---|
| `app.py` | Streamlit wrapper (full screen) |
| `component/site.js` | All the live animation: butterflies, vortex, portrait, goodbye |
| `component/index.html` | Page shell |
| `component/film_wide.mp4`, `film_tall.mp4` | The two gardens, pre-rendered for computers and phones |
| `component/person.webp` | The photo, background removed |
| `tools/bake_tall.py` | Re-renders the phone film (needs the neighbouring `site_v2` folder) |

`component/` is a plain static website too: any static host can serve it without Streamlit.

## Change things
In `component/site.js`: `T` holds the timing in seconds, `COUNT` the number of butterflies.
There are no words on screen.

## Credit
The garden scenes are built on code by [@arpita_techai](https://instagram.com/arpita_techai). Check their terms before publishing.
Three.js is MIT licensed.
