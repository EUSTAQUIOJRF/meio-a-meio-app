#!/usr/bin/env python3
"""Gera as páginas estáticas do site a partir dos JSON do app.
Uso: python3 tools/build_site_pages.py   (rode depois de mudar privacy.json ou terms.json)"""
import json, html, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
LIB = ROOT / "apps/mobile/src/lib"
CSS = "body{font-family:system-ui,sans-serif;max-width:720px;margin:2rem auto;padding:0 1rem;line-height:1.55;color:#0f172a}h1{color:#0F766E}section{margin-bottom:3rem}"

def section(d, lang, contact, updated):
    e = html.escape
    out = [f"<section lang='{lang}'><h1>{e(d['title'])}</h1><p>{e(d['intro'])}</p>"]
    for s in d["sections"]:
        out.append(f"<h2>{e(s['h'])}</h2>")
        out += [f"<p>{e(p)}</p>" for p in s["p"]]
    out.append(f"<p><small>{e(d['contactLabel'])}: <a href='mailto:{contact}'>{contact}</a> · {e(d['updatedLabel'])}: {updated}</small></p></section>")
    return "".join(out)

def page(name, title, outs):
    doc = json.load(open(LIB / name))
    body = section(doc["pt"], "pt-BR", doc["contact"], doc["updated"]) + "<hr>" + section(doc["en"], "en", doc["contact"], doc["updated"])
    text = f"<!doctype html><html><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><title>{title}</title><style>{CSS}</style></head><body>{body}</body></html>"
    for o in outs:
        p = ROOT / o; p.parent.mkdir(parents=True, exist_ok=True); p.write_text(text, encoding="utf-8")

page("privacy.json", "0a0 — Privacidade / Privacy", ["site/privacidade/index.html", "docs/privacidade.html"])
page("terms.json", "0a0 — Termos de Uso / Terms of Use", ["site/termos/index.html"])
print("ok")
