"""samsungmanifest.py (round13-fixes item 1, lab-test-only item 1; phone rounds 13-14, G151) - the manifest the app gives Samsung Internet.

Why (the research, notes/round13-fixes-summary.md "G151"; proven by phone round 14, notes/phone-round-14/results.md M2-M3): Samsung
Internet makes an installed web app (a WebAPK) on its own server, from the manifest; for Darkon it showed its confirmation and then a
notification "Failed to download". The install lab of 11.76.4 (round 14, on the owner's Samsung phone) showed the cause: a share_target with
method POST and files - every variant without it reached the install, the full manifest failed. The lab was removed in lab-test-only
(it served its proof). So:

  samsung_manifest(text)  the app's manifest as Samsung gets it (manifest-samsung.json; page.html swaps the link for SamsungBrowser before
                          the manifest is read): share_target as GET with title, text and url to "./" (the app reads them at its start,
                          startup.js handleShareTarget - an app file shared as text included); no file_handlers (Android uses none: a
                          WebAPK has no field for it). Lost on Samsung only: sharing a file to the app - "ייבוא קובץ" stays.

The build (build.py) calls it; t1275 guards it.
"""
import json


def samsung_manifest(text):
    m = json.loads(text)
    m['share_target'] = {'action': './', 'method': 'GET', 'params': {'title': 'title', 'text': 'text', 'url': 'url'}}
    m.pop('file_handlers', None)
    return json.dumps(m, ensure_ascii=False, indent=2) + '\n'
