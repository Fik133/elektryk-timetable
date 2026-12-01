#!/usr/bin/env python3
"""Plan lekcji i zastępstwa ZSEiO.
Uruchom: python server.py, następnie otwórz http://localhost:8000
"""

import html as html_lib
import json
import os
import re
import threading
import time
import urllib.parse
import urllib.request
from datetime import date, datetime
from html.parser import HTMLParser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

SCHOOL = "https://elektryk.edupage.org"
GSH = "00000000"
TT_NUM = "190"
CACHE_SEC = 600
SUB_CACHE_SEC = 30

# Prefer the IANA Europe/Warsaw database. On some Windows installations,
# Python has no tzdata package and ZoneInfo cannot find this key. In that case
# use the computer's configured local timezone (including its DST rules).
try:
    WARSAW_TZ = ZoneInfo("Europe/Warsaw")
except ZoneInfoNotFoundError:
    WARSAW_TZ = None


def now_warsaw():
    """Current time in Warsaw, with a Windows/local-timezone fallback."""
    if WARSAW_TZ is not None:
        return datetime.now(WARSAW_TZ)
    return datetime.now().astimezone()


HERE = os.path.dirname(os.path.abspath(__file__))
WWW = os.path.join(HERE, "www")
with open(os.path.join(HERE, "names.json"), encoding="utf-8") as file:
    NAMES = json.load(file)
_cache = {}
_cache_lock = threading.Lock()
CACHE_MAX_KEYS = 50


def post(path, args):
    body = json.dumps({"__args": args, "__gsh": GSH}).encode("utf-8")
    req = urllib.request.Request(
        SCHOOL + path,
        body,
        {
            "Content-Type": "application/json; charset=UTF-8",
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36",
        },
    )
    with urllib.request.urlopen(req, timeout=25) as response:
        return json.loads(response.read().decode("utf-8"))


def get_page(path):
    """Pobiera pełną stronę EduPage zwykłym żądaniem HTTP GET."""
    req = urllib.request.Request(
        SCHOOL + path,
        headers={
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36",
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "pl-PL,pl;q=0.9,en;q=0.8",
            "Referer": SCHOOL + "/",
        },
        method="GET",
    )
    with urllib.request.urlopen(req, timeout=30) as response:
        body = response.read()
        charset = response.headers.get_content_charset() or "utf-8"
    return body.decode(charset, errors="replace")


def current_tt():
    try:
        result = post("/timetable/server/ttviewer.js?__func=getTTViewerData", [None, None])
        return result["r"]["regular"]["default_num"]
    except Exception:
        return TT_NUM


def build(res):
    tables = {
        table["id"]: {row["id"]: row for row in table.get("data_rows", [])}
        for table in res["dbiAccessorRes"]["tables"]
    }
    per = sorted(tables["periods"].values(), key=lambda period: int(period["period"]))
    tea = {key: value["short"] for key, value in tables["teachers"].items()}
    grp = {
        key: ("" if value["entireclass"] else value["name"])
        for key, value in tables["groups"].items()
    }
    cards = []
    for card in tables["cards"].values():
        lesson = tables["lessons"].get(card["lessonid"])
        if not lesson or not card["days"].strip("0"):
            continue
        cards.append(
            [
                card["days"], card["weeks"], int(card["period"]),
                lesson["durationperiods"], lesson["subjectid"], lesson["teacherids"],
                lesson["classids"], [grp[group] for group in lesson["groupids"] if grp.get(group)],
                card["classroomids"],
            ]
        )
    return {
        "days": [tables["days"][key]["name"] for key in sorted(tables["days"])],
        "weeks": [week["name"] for week in sorted(tables["weeks"].values(), key=lambda value: value["id"])],
        "periods": [[int(period["period"]), period["short"], period["starttime"], period["endtime"]] for period in per],
        "sub": {key: [value["short"], value["name"], value["color"]] for key, value in tables["subjects"].items()},
        "tea": {key: NAMES["tea"].get(key, value) for key, value in tea.items()},
        "teaF": {key: NAMES["teaF"].get(key, value) for key, value in tea.items()},
        "cls": {key: value["short"] for key, value in tables["classes"].items()},
        "room": {key: value["short"] for key, value in tables["classrooms"].items()},
        "cards": cards,
        "fetched": now_warsaw().strftime("%Y-%m-%d %H:%M"),
    }


def cached(key, fn, max_age=CACHE_SEC):
    with _cache_lock:
        fetched_at, value = _cache.get(key, (0, None))
    if value is not None and time.time() - fetched_at <= max_age:
        return value
    value = fn()  # poza blokadą, żeby wolne pobranie nie blokowało innych żądań
    with _cache_lock:
        if len(_cache) >= CACHE_MAX_KEYS:
            _cache.pop(min(_cache, key=lambda k: _cache[k][0]))
        _cache[key] = (time.time(), value)
    return value


def get_plan():
    response = post(
        "/timetable/server/regulartt.js?__func=regularttGetData",
        [None, current_tt()],
    )
    return build(response["r"])


def extract_report_html(page_html):
    """Odczytuje report_html ze skryptu React osadzonego w HTML EduPage."""
    marker = re.search(r'["\']report_html["\']\s*:\s*', page_html)
    if marker:
        try:
            report_html, _ = json.JSONDecoder().raw_decode(page_html[marker.end():])
            if isinstance(report_html, str):
                return report_html
        except json.JSONDecodeError as error:
            raise ValueError(f"Nie udało się odczytać pola report_html: {error}") from error

    # Zapasowo: niektóre wersje strony zwracają już wyrenderowaną tabelę w DOM.
    if 'class="print-nobreak"' in page_html or "class='print-nobreak'" in page_html:
        return page_html
    raise ValueError("W odpowiedzi GET EduPage nie znaleziono tabeli zastępstw ani pola report_html")


def clean_text(value):
    return re.sub(r"\s+", " ", html_lib.unescape(value or "")).strip()


class SubstitutionHTMLParser(HTMLParser):
    """Parsuje strukturę tbody.print-nobreak i komórki tabeli EduPage."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.groups = []
        self.group = None
        self.row = None
        self.cell = None
        self.strike_depth = 0
        self.absence_active = False
        self.absence_buffer = []
        self.absence_texts = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        classes = set((attrs.get("class") or "").split())

        if tag == "tbody" and "print-nobreak" in classes:
            self.group = {"class": "", "entries": []}
            return

        if self.group is not None:
            if tag == "tr":
                self.row = {}
            elif tag == "td" and self.row is not None:
                self.cell = {
                    "class": (attrs.get("class") or "").split()[0] if (attrs.get("class") or "").split() else "",
                    "text": [],
                    "struck": [],
                }
            elif tag == "s" and self.cell is not None:
                self.strike_depth += 1
            return

        if tag == "span" and "print-font-resizable" in classes:
            self.absence_active = True
            self.absence_buffer = []

    def handle_endtag(self, tag):
        if tag == "s" and self.cell is not None:
            self.strike_depth = max(0, self.strike_depth - 1)
            return

        if tag == "td" and self.cell is not None and self.row is not None:
            key = self.cell["class"]
            text = clean_text("".join(self.cell["text"]))
            struck = clean_text("".join(self.cell["struck"]))
            self.row[key] = text
            self.row[key + "_struck"] = struck
            self.cell = None
            self.strike_depth = 0
            return

        if tag == "tr" and self.row is not None and self.group is not None:
            header = self.row.get("header", "")
            if header:
                self.group["class"] = header
            if any(self.row.get(key) for key in ("period", "what", "info")):
                self.group["entries"].append(self.make_entry(self.row))
            self.row = None
            return

        if tag == "tbody" and self.group is not None:
            if self.group["class"] or self.group["entries"]:
                self.groups.append(self.group)
            self.group = None
            self.row = None
            self.cell = None
            self.strike_depth = 0
            return

        if tag == "span" and self.absence_active:
            text = clean_text("".join(self.absence_buffer))
            if text:
                self.absence_texts.append(text)
            self.absence_active = False
            self.absence_buffer = []

    def handle_data(self, data):
        if self.cell is not None:
            self.cell["text"].append(data)
            if self.strike_depth:
                self.cell["struck"].append(data)
        elif self.absence_active:
            self.absence_buffer.append(data)

    @staticmethod
    def make_entry(row):
        period = clean_text(row.get("period", ""))
        subject = clean_text(row.get("what", ""))
        info = clean_text(row.get("info", ""))
        period_match = re.search(r"\d+", period)
        teacher_change = re.search(
            r"Zastępstwa:\s*(.*?)\s*➔\s*(.*?)(?=,\s*Zmień salę lekcyjną:|$)",
            info,
            re.IGNORECASE,
        )
        room_change = re.search(
            r"Zmień salę lekcyjną:\s*(.*?)\s*➔\s*(.*)$",
            info,
            re.IGNORECASE,
        )
        moved_from = re.search(r"Moved from period:\s*(\d+)", info, re.IGNORECASE)
        moved_to = re.search(r"Moved to period:\s*(\d+)", info, re.IGNORECASE)
        subject_parts = re.split(r"\s*➔\s*", subject, maxsplit=1)

        return {
            "period": period,
            "period_number": int(period_match.group(0)) if period_match else None,
            "period_cancelled": bool(re.fullmatch(r"\(\d+\)", period)),
            "subject": subject,
            "subject_from": subject_parts[0] if len(subject_parts) > 1 else None,
            "subject_to": subject_parts[1] if len(subject_parts) > 1 else None,
            "info": info,
            "cancelled": "Anulowano" in info,
            "teacher_from": clean_text(teacher_change.group(1)) if teacher_change else None,
            "teacher_to": clean_text(teacher_change.group(2)) if teacher_change else None,
            "room_from": clean_text(room_change.group(1)) if room_change else None,
            "room_to": clean_text(room_change.group(2)) if room_change else None,
            "moved_from_period": int(moved_from.group(1)) if moved_from else None,
            "moved_to_period": int(moved_to.group(1)) if moved_to else None,
        }


def parse_substitution_html(report_html):
    parser = SubstitutionHTMLParser()
    parser.feed(report_html)
    parser.close()

    absent_line = next(
        (text for text in parser.absence_texts if text.lower().startswith("nieobecni nauczyciele:")),
        "",
    )
    absent_text = absent_line.split(":", 1)[1] if ":" in absent_line else ""
    absent_teachers = [clean_text(name) for name in re.split(r"\s*,\s*", absent_text) if clean_text(name)]

    date_match = re.search(r'data-date=["\'](\d{4}-\d{2}-\d{2})["\']', report_html)
    report_date = date_match.group(1) if date_match else None

    entries = []
    for group in parser.groups:
        group["entries"].sort(key=lambda entry: (entry["period_number"] is None, entry["period_number"] or -1))
        for entry in group["entries"]:
            entries.append({"class": group["class"], **entry})

    if not parser.groups:
        raise ValueError("Znaleziono stronę EduPage, ale nie rozpoznano tabeli tbody.print-nobreak")

    return {
        "date": report_date,
        "absent_teachers": absent_teachers,
        "groups": parser.groups,
        "entries": entries,
        "entry_count": len(entries),
    }


def get_subst(requested_date):
    """Pobiera pełny HTML strony GET, a potem parsuje tabelę zastępstw."""
    try:
        parsed_date = datetime.strptime(requested_date, "%Y-%m-%d").date()
    except (TypeError, ValueError) as error:
        raise ValueError("Nieprawidłowa data. Oczekiwany format: YYYY-MM-DD") from error

    today = now_warsaw().date()
    query = ""
    if parsed_date != today:
        query = "?" + urllib.parse.urlencode({"date": parsed_date.isoformat()})

    page_html = get_page("/substitution/" + query)
    report_html = extract_report_html(page_html)
    parsed = parse_substitution_html(report_html)

    response_date = parsed["date"]
    if response_date and response_date != parsed_date.isoformat():
        raise ValueError(
            "EduPage zwróciło zastępstwa dla daty " + response_date
            + ", a wybrano " + parsed_date.isoformat()
            + ". Publiczna strona może nie obsługiwać wyboru daty przez parametr GET."
        )

    if not response_date:
        # Jeżeli źródło nie ma data-date, przynajmniej zachowujemy datę zażądaną,
        # ale odpowiedź nadal pochodzi z pobranej strony GET.
        parsed["date"] = parsed_date.isoformat()

    return {
        **parsed,
        "requested_date": parsed_date.isoformat(),
        "source": "GET /substitution/",
        "source_url": SCHOOL + "/substitution/" + query,
        "fetched": now_warsaw().strftime("%Y-%m-%d %H:%M:%S"),
        "report_html": report_html,
        "page_html": page_html,
    }


class Handler(BaseHTTPRequestHandler):
    def send(self, code, body, content_type="application/json; charset=utf-8"):
        payload = body if isinstance(body, bytes) else body.encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(payload)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(payload)

    def do_GET(self):
        url = urllib.parse.urlparse(self.path)
        query = urllib.parse.parse_qs(url.query)

        try:
            if url.path in ("/", "/index.html", "/edupage.js"):
                name = "index.html" if url.path == "/" else url.path.lstrip("/")
                ctype = "text/javascript; charset=utf-8" if name.endswith(".js") else "text/html; charset=utf-8"
                with open(os.path.join(WWW, name), "rb") as file:
                    self.send(200, file.read(), ctype)

            elif url.path == "/api/plan":
                data = cached("plan", get_plan)
                self.send(200, json.dumps(data, ensure_ascii=False))

            elif url.path == "/api/zastepstwa":
                today = now_warsaw().date().isoformat()
                requested_date = query.get("date", [today])[0]
                data = cached(
                    "substitution:" + requested_date,
                    lambda: get_subst(requested_date),
                    max_age=SUB_CACHE_SEC,
                )
                self.send(200, json.dumps(data, ensure_ascii=False))

            else:
                self.send(404, "{}")

        except Exception as error:
            self.send(502, json.dumps({"error": str(error)}, ensure_ascii=False))

    def log_message(self, fmt, *args):
        print("[%s] %s" % (self.log_date_time_string(), fmt % args))


if __name__ == "__main__":
    print("Plan lekcji i zastępstwa: http://localhost:8000")
    ThreadingHTTPServer(("", 8000), Handler).serve_forever()
