# ==========================================================
# GOA VOTER INTELLIGENCE SYSTEM (GOVIS)
# server.py  -  ONE Flask app that serves the website AND the
#               data API, both on port 5000.
#
# Previously this project needed TWO servers running at once
# (server.py on :5000 for pages, app.py on :8000 for data).
# That split was the reason edits made on the Dashboard/Family
# pages (flags, follow-ups, remarks, support changes) never
# reached the Excel export - they were only ever saved to the
# browser's localStorage, never sent back to app.py.
#
# Everything now lives in this single file:
#   - Serves index.html, login.html, dashboard.html, etc.
#   - /api/voters        GET   -> full voter list (source of truth)
#   - /api/voter/<epic>  POST  -> update ONE voter (flag, follow up,
#                                 remarks, support/leaning, etc.)
#                                 Writes straight to data/voters.json
#   - /api/voter         PUT   -> add a brand new voter record
#   - /api/upload        POST  -> replace the whole dataset from an
#                                 uploaded Excel/CSV file
#   - /api/export        GET   -> download the LIVE dataset (with all
#                                 flags/remarks/support changes) as an
#                                 .xlsx file
#
# Run with:   python server.py
# Open:       http://127.0.0.1:5000
# ==========================================================

from flask import Flask, request, jsonify, send_file, send_from_directory
import pandas as pd
import json
import os
import threading
from datetime import datetime

app = Flask(__name__, static_folder=None)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(BASE_DIR, "data")
UPLOAD_FOLDER = os.path.join(BASE_DIR, "uploads")
EXPORT_FOLDER = os.path.join(BASE_DIR, "exports")
DATABASE = os.path.join(DATA_DIR, "voters.json")
APP_USERS_FILE = os.path.join(DATA_DIR, "app_users.json")

os.makedirs(DATA_DIR, exist_ok=True)
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
os.makedirs(EXPORT_FOLDER, exist_ok=True)

# A simple lock so two quick edits can't clobber each other while
# reading + writing the JSON file.
_data_lock = threading.Lock()


# ==========================================================
# LOAD / SAVE
# ==========================================================

def load_data():
    if os.path.exists(DATABASE):
        with open(DATABASE, "r", encoding="utf-8") as f:
            return json.load(f)
    return []


def save_data(data):
    with open(DATABASE, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)


# ----- APP USER REGISTRATIONS (people who register to use the app,
#       not the voter database) -----------------------------------

def load_app_users():
    if os.path.exists(APP_USERS_FILE):
        with open(APP_USERS_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    return []


def save_app_users(data):
    with open(APP_USERS_FILE, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)


# ==========================================================
# STATIC PAGES  (html / css / js / images / data files)
# ==========================================================

@app.route("/")
def home():
    return send_from_directory(BASE_DIR, "login.html")


@app.route("/<path:file>")
def files(file):
    # Serves dashboard.html, style.css, dashboard.js, data/voters.json,
    # everything else that already lives in the project folder.
    return send_from_directory(BASE_DIR, file)


# ==========================================================
# API - GET ALL VOTERS  (always the live, up to date dataset)
# ==========================================================

@app.route("/api/voters")
def api_voters():
    return jsonify(load_data())


# ==========================================================
# API - UPDATE ONE VOTER (flag / follow up / remarks / leaning)
# ==========================================================

@app.route("/api/voter/<epic>", methods=["POST"])
def api_update_voter(epic):
    patch = request.get_json(force=True, silent=True) or {}

    with _data_lock:
        voters = load_data()
        found = None

        for voter in voters:
            if str(voter.get("EPIC No", "")).strip() == str(epic).strip():
                voter.update(patch)
                found = voter
                break

        if found is None:
            return jsonify({"status": "error", "message": "Voter not found"}), 404

        save_data(voters)

    return jsonify({"status": "success", "voter": found})


# ==========================================================
# API - ADD A NEW VOTER  (used by Settings -> Add Voter)
# ==========================================================

@app.route("/api/voter", methods=["PUT"])
def api_add_voter():
    voter = request.get_json(force=True, silent=True) or {}

    defaults = {
        "Leaning": "Neutral",
        "Flag": "No",
        "Follow_Up": "No",
        "Remarks": "",
        "AI_Score": "0",
        "Priority": "LOW",
        "Data_Verification_Status": "Pending",
    }
    for k, v in defaults.items():
        voter.setdefault(k, v)

    with _data_lock:
        voters = load_data()
        voters.append(voter)
        save_data(voters)

    return jsonify({"status": "success", "voter": voter, "total": len(voters)})


# ==========================================================
# API - APP USER REGISTRATION
#   Anyone who wants to use the app registers here first.
#   EPIC No, Mobile No and Booth No are mandatory; Name, Gender,
#   Age and Assembly are optional. Saved to data/app_users.json
#   so Admins can see who has registered (Settings page).
# ==========================================================

@app.route("/api/register", methods=["POST"])
def api_register():
    payload = request.get_json(force=True, silent=True) or {}

    epic = str(payload.get("EPIC No", "")).strip()
    mobile = str(payload.get("Mobile No", "")).strip()
    booth = str(payload.get("Booth No", "")).strip()

    if not epic or not mobile or not booth:
        return jsonify({
            "status": "error",
            "message": "EPIC No, Mobile No and Booth No are mandatory"
        }), 400

    with _data_lock:
        app_users = load_app_users()

        if any(str(u.get("EPIC No", "")).strip().lower() == epic.lower() for u in app_users):
            return jsonify({
                "status": "error",
                "message": "This EPIC No is already registered"
            }), 409

        record = {
            "Name": str(payload.get("Name", "")).strip(),
            "EPIC No": epic,
            "Gender": str(payload.get("Gender", "")).strip(),
            "Age": str(payload.get("Age", "")).strip(),
            "Mobile No": mobile,
            "Assembly": str(payload.get("Assembly", "")).strip(),
            "Booth No": booth,
            "Registered_On": datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        }

        app_users.append(record)
        save_app_users(app_users)

    return jsonify({"status": "success", "user": record, "total": len(app_users)})


# ==========================================================
# API - GET ALL REGISTERED APP USERS (Settings page uses this
#   to show who has registered to use the app)
# ==========================================================

@app.route("/api/app_users")
def api_app_users():
    return jsonify(load_app_users())


# ==========================================================
# API - UPLOAD EXCEL / CSV (replaces the dataset)
# ==========================================================

@app.route("/api/upload", methods=["POST"])
def api_upload():
    if "file" not in request.files:
        return jsonify({"status": "error", "message": "No file uploaded"}), 400

    file = request.files["file"]
    path = os.path.join(UPLOAD_FOLDER, file.filename)
    file.save(path)

    if file.filename.lower().endswith(".csv"):
        df = pd.read_csv(path)
    else:
        df = pd.read_excel(path)

    df.columns = [str(x).strip() for x in df.columns]

    required_columns = {
        "Leaning": "Neutral",
        "Flag": "No",
        "Follow_Up": "No",
        "Remarks": "",
        "AI_Score": 0,
        "Priority": "LOW",
    }
    for c, v in required_columns.items():
        if c not in df.columns:
            df[c] = v

    df = df.fillna("")

    with _data_lock:
        save_data(df.to_dict(orient="records"))

    return jsonify({"status": "success", "records": len(df)})


# ==========================================================
# API - EXPORT LIVE DATA AS EXCEL
#   Includes every Flag / Follow_Up / Remarks / Leaning change
#   made anywhere in the app, because it reads straight from
#   data/voters.json (the same file /api/voter writes into).
# ==========================================================

@app.route("/api/export")
def api_export():
    voters = load_data()
    df = pd.DataFrame(voters)

    # Friendlier column order when it's available
    preferred = ["Name", "Father / Husband Name", "Surname", "Age", "Gender",
                 "House No", "Villages", "Booth no.", "EPIC No", "Voter_ID",
                 "Leaning", "Flag", "Follow_Up", "Remarks", "Priority",
                 "AI_Score", "Data_Verification_Status", "Status"]
    ordered = [c for c in preferred if c in df.columns]
    ordered += [c for c in df.columns if c not in ordered]
    df = df[ordered] if ordered else df

    path = os.path.join(EXPORT_FOLDER, "Voter_Report.xlsx")
    df.to_excel(path, index=False)

    return send_file(path, as_attachment=True, download_name="Voter_Report.xlsx")


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
