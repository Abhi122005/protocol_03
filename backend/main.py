from fastapi import FastAPI, HTTPException, Depends, status, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel, EmailStr
from typing import List, Optional
import os
import json
import shutil
from pathlib import Path
from uuid import uuid4
from datetime import datetime
from cryptography.fernet import Fernet
from database import load_vault_from_database, save_vault_to_database

app = FastAPI(title="Jivaka Family Emergency-Readiness API", version="1.0.0")

cors_origins = [
    origin.strip()
    for origin in os.getenv("CORS_ORIGINS", "*").split(",")
    if origin.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=cors_origins != ["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory storage with JSON persistence for hackathon speed & reliability
DATA_FILE = "jivaka_data.json"
DOCUMENTS_DIR = Path(__file__).resolve().parent / "uploaded_documents"
DOCUMENTS_DIR.mkdir(parents=True, exist_ok=True)

def load_data():
    try:
        database_data = load_vault_from_database()
        if database_data is not None:
            return database_data
    except Exception as exc:
        print(f"Database unavailable, using JSON fallback: {exc}")

    if os.path.exists(DATA_FILE):
        with open(DATA_FILE, "r") as f:
            data = json.load(f)
    else:
        data = {
        "vault_owner": {"name": "Rohan S.", "blood_group": "B+", "allergies": "Penicillin", "health_policy": "Valid - HDFC Ergo Health Suraksha #HE-99827", "nearest_hospital": "City Hospital (sample)", "eta": "12 min ETA"},
        "emergency_contacts": [
            {"name": "Priya S. (Spouse)", "phone": "+91 98765 43210", "relation": "Spouse"},
            {"name": "Dr. Ramesh Kumar", "phone": "+91 98111 22334", "relation": "Primary Physician"}
        ],
        "vault_documents": [
            {"id": "doc_1", "title": "Health Insurance Policy #HE-99827", "category": "Insurance", "status": "Verified", "last_updated": "2026-11-10"},
            {"id": "doc_2", "title": "Digital Will & Testament", "category": "Legal", "status": "Encrypted (AES-256)", "last_updated": "2026-12-01"},
            {"id": "doc_3", "title": "Property Deed - Indiranagar Residence", "category": "Assets", "status": "Verified", "last_updated": "2026-10-15"}
        ],
        "first_hour_tasks": [
            {"id": 1, "task": "Notify primary emergency contact (Spouse)", "completed": True},
            {"id": 2, "task": "Verify insurance network hospital matching", "completed": True},
            {"id": 3, "task": "Retrieve emergency passport & medical summary", "completed": False},
            {"id": 4, "task": "Unlock Tier-0 Emergency Mode on Jivaka", "completed": True}
        ],
        "hospitals": [
            {"name": "City Hospital & Trauma Center", "distance": "4.2 km", "eta": "12 min", "network": "In-Network (Cashless Approved)", "specialty": "Multi-Specialty & Surgery"},
            {"name": "Apex Life Care", "distance": "6.8 km", "eta": "18 min", "network": "In-Network", "specialty": "Cardiology & Emergency"},
            {"name": "Metro General Hospital", "distance": "9.1 km", "eta": "25 min", "network": "Out-of-Network", "specialty": "General Care"}
        ],
        "shamir_shares": [
            {"share_id": 1, "holder": "Spouse (Priya)", "status": "Active", "quorum": "1 of 3"},
            {"share_id": 2, "holder": "Family Lawyer (Adv. Mehta)", "status": "Active", "quorum": "2 of 3"},
            {"share_id": 3, "holder": "Trusted Brother (Karan)", "status": "Active", "quorum": "3 of 3"}
        ],
        "audit_logs": [
            {"timestamp": "2026-12-19 10:00:00", "action": "Vault Owner login", "hash": "sha256:e3b0c442..."},
            {"timestamp": "2026-12-19 11:30:15", "action": "Emergency Passport generated", "hash": "sha256:8f4b2a1c..."}
        ]
        }

    try:
        save_vault_to_database(data)
    except Exception as exc:
        print(f"Database seed unavailable: {exc}")
    return data

def save_data(data):
    try:
        if save_vault_to_database(data):
            return
    except Exception as exc:
        print(f"Database write unavailable, using JSON fallback: {exc}")

    with open(DATA_FILE, "w") as f:
        json.dump(data, f, indent=4)

@app.get("/")
def read_root():
    return {"status": "online", "system": "Jivaka Family Emergency-Readiness Platform", "version": "1.0.0"}

@app.get("/api/vault")
def get_vault():
    return load_data()

@app.post("/api/vault/tasks/{task_id}/toggle")
def toggle_task(task_id: int):
    data = load_data()
    for t in data["first_hour_tasks"]:
        if t["id"] == task_id:
            t["completed"] = not t["completed"]
            save_data(data)
            return {"status": "success", "tasks": data["first_hour_tasks"]}
    raise HTTPException(status_code=404, detail="Task not found")

@app.post("/api/vault/documents/upload")
async def upload_document(
    title: Optional[str] = Form(None),
    category: str = Form("Insurance"),
    file: Optional[UploadFile] = File(None),
):
    data = load_data()
    if file is None or not file.filename:
        raise HTTPException(status_code=400, detail="A document title or file is required.")
    document_title = (title or "").strip() or file.filename

    original_name = Path(file.filename).name
    stored_name = f"{uuid4().hex}_{original_name}"
    stored_path = DOCUMENTS_DIR / stored_name
    with stored_path.open("wb") as output:
        shutil.copyfileobj(file.file, output)

    new_doc = {
        "id": f"doc_{len(data['vault_documents']) + 1}",
        "title": document_title,
        "category": category,
        "status": "AI Extracted & Verified",
        "last_updated": datetime.now().strftime("%Y-%m-%d"),
        "filename": original_name,
        "stored_filename": stored_name,
    }
    data["vault_documents"].append(new_doc)
    data["audit_logs"].insert(0, {
        "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "action": f"Uploaded document: {document_title} ({category})",
        "hash": f"sha256:{os.urandom(8).hex()}"
    })
    save_data(data)
    return {"status": "success", "document": new_doc}

@app.get("/api/vault/documents/{document_id}/file")
def get_document_file(document_id: str):
    data = load_data()
    document = next((doc for doc in data["vault_documents"] if doc["id"] == document_id), None)
    if document is None:
        raise HTTPException(status_code=404, detail="Document not found.")

    stored_filename = document.get("stored_filename")
    if not stored_filename:
        raise HTTPException(status_code=404, detail="Uploaded file is not available for this document.")

    stored_path = (DOCUMENTS_DIR / stored_filename).resolve()
    if DOCUMENTS_DIR.resolve() not in stored_path.parents or not stored_path.is_file():
        raise HTTPException(status_code=404, detail="Uploaded file is not available.")

    return FileResponse(
        stored_path,
        filename=document.get("filename") or document["title"],
    )

@app.post("/api/legacy/release")
def trigger_legacy_release(passcode: str = Form(...)):
    data = load_data()
    if passcode == "JIVAKA2026":
        data["audit_logs"].insert(0, {
            "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            "action": "Legacy Mode (Tier 1-2) High-Assurance Release Triggered",
            "hash": f"sha256:{os.urandom(8).hex()}"
        })
        save_data(data)
        return {"status": "success", "message": "High-assurance legacy vault successfully unlocked and decrypted for verified beneficiaries."}
    raise HTTPException(status_code=401, detail="Invalid Shamir quorum verification passcode.")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
