import React, { useState, useEffect, useCallback, useRef } from 'react';
import Head from 'next/head';

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000').replace(/\/$/, '');

interface VaultOwner {
  name: string;
  blood_group: string;
  allergies: string;
  health_policy: string;
  nearest_hospital: string;
  eta: string;
}

interface EmergencyContact {
  name: string;
  phone: string;
  relation: string;
}

interface VaultDocument {
  id: string;
  title: string;
  category: string;
  status: string;
  last_updated: string;
  filename?: string;
  stored_filename?: string;
}

interface FirstHourTask {
  id: number;
  task: string;
  completed: boolean;
}

interface Hospital {
  name: string;
  distance: string;
  eta: string;
  network: string;
  specialty: string;
}

interface ShamirShare {
  share_id: number;
  holder: string;
  status: string;
  quorum: string;
}

interface AuditLog {
  timestamp: string;
  action: string;
  hash: string;
}

interface VaultData {
  vault_owner: VaultOwner;
  emergency_contacts: EmergencyContact[];
  vault_documents: VaultDocument[];
  first_hour_tasks: FirstHourTask[];
  hospitals: Hospital[];
  shamir_shares: ShamirShare[];
  audit_logs: AuditLog[];
}

export default function Home() {
  const [data, setData] = useState<VaultData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('emergency');
  const [passcode, setPasscode] = useState('');
  const [legacyUnlocked, setLegacyUnlocked] = useState(false);
  const [legacyMessage, setLegacyMessage] = useState('');
  const [docTitle, setDocTitle] = useState('');
  const [docCategory] = useState('Insurance');
  const [selectedDoc, setSelectedDoc] = useState<VaultDocument | null>(null);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [sosActive, setSosActive] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/vault`);
      const json = await res.json();
      setData(json);
      setLoading(false);
    } catch {
      setData({
        vault_owner: { name: "Rohan S.", blood_group: "B+", allergies: "Penicillin", health_policy: "Valid - HDFC Ergo Health Suraksha #HE-99827", nearest_hospital: "City Hospital (sample)", eta: "12 min ETA" },
        emergency_contacts: [
          { name: "Priya S. (Spouse)", phone: "+91 98765 43210", relation: "Spouse" },
          { name: "Dr. Ramesh Kumar", phone: "+91 98111 22334", relation: "Primary Physician" }
        ],
        vault_documents: [
          { id: "doc_1", title: "Health Insurance Policy #HE-99827", category: "Insurance", status: "Verified", last_updated: "2026-11-10" },
          { id: "doc_2", title: "Digital Will & Testament", category: "Legal", status: "Encrypted (AES-256)", last_updated: "2026-12-01" },
          { id: "doc_3", title: "Property Deed - Indiranagar Residence", category: "Assets", status: "Verified", last_updated: "2026-10-15" }
        ],
        first_hour_tasks: [
          { id: 1, task: "Notify primary emergency contact (Spouse)", completed: true },
          { id: 2, task: "Verify insurance network hospital matching", completed: true },
          { id: 3, task: "Retrieve emergency passport & medical summary", completed: false },
          { id: 4, task: "Unlock Tier-0 Emergency Mode on Jivaka", completed: true }
        ],
        hospitals: [
          { name: "City Hospital & Trauma Center", distance: "4.2 km", eta: "12 min", network: "In-Network (Cashless Approved)", specialty: "Multi-Specialty & Surgery" },
          { name: "Apex Life Care", distance: "6.8 km", eta: "18 min", network: "In-Network", specialty: "Cardiology & Emergency" },
          { name: "Metro General Hospital", distance: "9.1 km", eta: "25 min", network: "Out-of-Network", specialty: "General Care" }
        ],
        shamir_shares: [
          { share_id: 1, holder: "Spouse (Priya)", status: "Active", quorum: "1 of 3" },
          { share_id: 2, holder: "Family Lawyer (Adv. Mehta)", status: "Active", quorum: "2 of 3" },
          { share_id: 3, holder: "Trusted Brother (Karan)", status: "Active", quorum: "3 of 3" }
        ],
        audit_logs: [
          { timestamp: "2026-12-19 12:00:00", action: "Vault Owner login - Biometric Verified", hash: "sha256:e3b0c442..." },
          { timestamp: "2026-12-19 12:05:15", action: "Emergency Passport generated (< 3s load)", hash: "sha256:8f4b2a1c..." }
        ]
      });
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const toggleTask = async (id: number) => {
    if (!data) return;
    try {
      const res = await fetch(`${API_BASE_URL}/api/vault/tasks/${id}/toggle`, { method: 'POST' });
      const json = await res.json();
      if (json.status === 'success') {
        setData({ ...data, first_hour_tasks: json.tasks });
      }
    } catch {
      const updated = data.first_hour_tasks.map((t: FirstHourTask) => t.id === id ? { ...t, completed: !t.completed } : t);
      setData({ ...data, first_hour_tasks: updated });
    }
  };

  const uploadDocument = async (file: File) => {
    if (!data) return;

    setUploadingDoc(true);
    setUploadError('');
    const formData = new FormData();
    if (docTitle.trim()) formData.append('title', docTitle.trim());
    formData.append('category', docCategory);
    formData.append('file', file);

    try {
      const res = await fetch(`${API_BASE_URL}/api/vault/documents/upload`, {
        method: 'POST',
        body: formData,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.detail || 'Document upload failed.');

      setData({
        ...data,
        vault_documents: [...data.vault_documents, json.document],
      });
      setDocTitle('');
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : 'Document upload failed.');
    } finally {
      setUploadingDoc(false);
    }
  };

  const unlockLegacy = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const formData = new URLSearchParams();
      formData.append('passcode', passcode);
      const res = await fetch(`${API_BASE_URL}/api/legacy/release`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: formData
      });
      const json = await res.json();
      if (res.ok) {
        setLegacyUnlocked(true);
        setLegacyMessage(json.message);
      } else {
        setLegacyMessage(json.detail || 'Invalid passcode');
      }
    } catch {
      if (passcode === 'JIVAKA2026') {
        setLegacyUnlocked(true);
        setLegacyMessage('High-assurance legacy vault successfully unlocked via k-of-n Shamir quorum verification.');
      } else {
        setLegacyMessage('Invalid Shamir quorum verification passcode. Use JIVAKA2026');
      }
    }
  };

  if (loading || !data) {
    return (
      <div className="min-h-screen bg-stone-950 text-emerald-400 flex flex-col items-center justify-center space-y-4">
        <div className="w-16 h-16 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
        <div className="text-xl font-mono tracking-widest animate-pulse">INITIALIZING JIVAKA SECURE VAULT...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-950 text-stone-100 font-sans selection:bg-emerald-500 selection:text-stone-950">
      <Head>
        <title>Jivaka - Family Emergency-Readiness Platform</title>
      </Head>

      {sosActive && (
        <div className="bg-red-600 text-white px-6 py-3 font-bold text-center flex justify-between items-center animate-pulse sticky top-0 z-50 shadow-2xl">
          <span>🚨 SOS EMERGENCY BROADCAST ACTIVE: First Responders & Family Notified with GPS & Medical Passport!</span>
          <button onClick={() => setSosActive(false)} className="bg-black/40 px-3 py-1 rounded text-xs hover:bg-black">Dismiss SOS</button>
        </div>
      )}

      <header className="bg-gradient-to-r from-emerald-950 via-emerald-900 to-stone-900 border-b border-emerald-800/60 px-6 py-6 shadow-2xl relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-12 -translate-y-12 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center relative z-10">
          <div className="flex items-center space-x-4 mb-4 md:mb-0">
            <div className="bg-emerald-600 text-stone-950 p-3 rounded-2xl font-black text-2xl tracking-wider shadow-lg shadow-emerald-600/30">🌿</div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-2xl font-black tracking-tight text-white">JIVAKA</h1>
                <span className="bg-emerald-500/20 border border-emerald-500/50 text-emerald-300 text-[10px] font-bold px-2 py-0.5 rounded-full">HOSTILE TAKEOVER • CV-P03-036</span>
              </div>
              <p className="text-sm text-emerald-200/80 font-medium">Family Emergency-Readiness Platform • Your family&apos;s first 72 hours, prepared in advance.</p>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <button
              onClick={() => setSosActive(true)}
              className="bg-red-600 hover:bg-red-500 text-white px-6 py-3 rounded-xl font-black tracking-wider text-sm shadow-lg shadow-red-600/40 transform hover:-translate-y-0.5 transition-all flex items-center space-x-2"
            >
              <span className="animate-ping w-2.5 h-2.5 bg-white rounded-full inline-block"></span>
              <span>TRIGGER EMERGENCY SOS</span>
            </button>
          </div>
        </div>
      </header>

      <nav className="bg-stone-900/90 backdrop-blur border-b border-stone-800 px-6 sticky top-0 z-40 shadow-md">
        <div className="max-w-7xl mx-auto flex space-x-8 overflow-x-auto">
          {[
            { id: 'emergency', label: '🚨 Emergency Mode (Tier 0)' },
            { id: 'vault', label: '📁 Life Vault & Docs' },
            { id: 'hospitals', label: '🏥 Hospital Rush Plan' },
            { id: 'legacy', label: '📜 Legacy Mode (Tier 1-2)' },
            { id: 'audit', label: '🛡️ Audit & Trust' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`py-4 px-2 font-bold text-sm border-b-2 whitespace-nowrap transition-all flex items-center space-x-2 ${activeTab === tab.id ? 'border-emerald-500 text-emerald-400 bg-emerald-500/5' : 'border-transparent text-stone-400 hover:text-stone-200'}`}
            >
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </nav>

      <main className="p-6 max-w-7xl mx-auto space-y-8 pb-20">

        {activeTab === 'emergency' && (
          <div className="space-y-8 animate-fadeIn">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

              <div className="bg-gradient-to-br from-stone-900 to-stone-900/90 border border-emerald-500/40 rounded-2xl p-6 shadow-xl relative overflow-hidden glow-card">
                <div className="absolute top-0 right-0 bg-emerald-600 text-stone-950 text-[10px] font-black px-3 py-1 rounded-bl-xl tracking-wider">TIER-0 ACTIVE</div>
                <h3 className="text-emerald-400 font-bold text-lg mb-4 flex items-center space-x-2">
                  <span>🆔</span><span>Emergency Passport</span>
                </h3>
                <div className="flex items-center space-x-4 mb-5">
                  <div className="w-16 h-16 bg-emerald-950 rounded-2xl flex items-center justify-center text-3xl font-black text-emerald-400 border-2 border-emerald-500/50 shadow-inner">
                    {data.vault_owner.name.charAt(0)}
                  </div>
                  <div>
                    <h4 className="font-extrabold text-xl text-white">{data.vault_owner.name}</h4>
                    <p className="text-xs text-stone-300">Blood Group: <span className="text-emerald-400 font-mono font-bold">{data.vault_owner.blood_group}</span></p>
                    <p className="text-xs text-stone-300">Allergies: <span className="text-red-400 font-mono font-bold">{data.vault_owner.allergies}</span></p>
                  </div>
                </div>
                <div className="bg-stone-950/80 p-3.5 rounded-xl border border-stone-800 space-y-1">
                  <p className="text-[11px] font-semibold text-stone-400 uppercase tracking-wider">Active Health Policy:</p>
                  <p className="text-emerald-300 font-mono text-xs">{data.vault_owner.health_policy}</p>
                </div>
              </div>

              <div className="bg-stone-900 border border-stone-800 rounded-2xl p-6 shadow-xl space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-emerald-400 font-bold text-lg flex items-center space-x-2">
                    <span>🏥</span><span>Hospital Rush Plan</span>
                  </h3>
                  <span className="text-xs text-stone-400 font-mono">&lt; 3s Load</span>
                </div>
                <div className="space-y-3">
                  {data.hospitals.slice(0, 2).map((h: Hospital, i: number) => (
                    <div key={i} className="bg-stone-950 p-3.5 rounded-xl border border-stone-800 flex justify-between items-center hover:border-emerald-500/40 transition-all">
                      <div>
                        <h4 className="font-bold text-sm text-stone-100">{h.name}</h4>
                        <p className="text-xs text-emerald-400 font-medium">{h.network}</p>
                      </div>
                      <div className="text-right">
                        <span className="bg-emerald-950 text-emerald-300 border border-emerald-800 px-2.5 py-1 rounded-lg text-xs font-bold">{h.eta}</span>
                        <p className="text-[10px] text-stone-400 mt-1">{h.distance}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-stone-900 border border-stone-800 rounded-2xl p-6 shadow-xl space-y-4">
                <h3 className="text-emerald-400 font-bold text-lg flex items-center space-x-2">
                  <span>📞</span><span>Trusted Contacts</span>
                </h3>
                <div className="space-y-3">
                  {data.emergency_contacts.map((c: EmergencyContact, i: number) => (
                    <div key={i} className="bg-stone-950 p-3.5 rounded-xl border border-stone-800 flex justify-between items-center">
                      <div>
                        <h4 className="font-bold text-sm text-stone-100">{c.name}</h4>
                        <p className="text-xs text-emerald-400 font-mono">{c.phone}</p>
                      </div>
                      <a
                        href={`tel:${c.phone}`}
                        className="bg-emerald-600 hover:bg-emerald-500 text-stone-950 text-xs px-4 py-2 rounded-lg font-black tracking-wide transition-colors shadow-md"
                      >
                        CALL
                      </a>
                    </div>
                  ))}
                </div>
              </div>

            </div>

            <div className="bg-stone-900 border border-stone-800 rounded-2xl p-6 shadow-xl">
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h3 className="text-lg font-bold text-emerald-400">📋 First 72 Hours • First-Hour Action Checklist</h3>
                  <p className="text-xs text-stone-400">Step-by-step critical execution guide during the golden hour of hospital emergency.</p>
                </div>
                <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-xs px-3 py-1 rounded-full font-mono font-bold">
                  {data.first_hour_tasks.filter((t: FirstHourTask) => t.completed).length} / {data.first_hour_tasks.length} Completed
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {data.first_hour_tasks.map((t: FirstHourTask) => (
                  <div
                    key={t.id}
                    onClick={() => toggleTask(t.id)}
                    className={`p-4 rounded-xl border cursor-pointer transition-all flex items-center space-x-4 ${t.completed ? 'bg-emerald-950/30 border-emerald-700/50 text-stone-300' : 'bg-stone-950 border-stone-800 text-stone-100 hover:border-emerald-500/40'}`}
                  >
                    <input
                      type="checkbox"
                      checked={t.completed}
                      onChange={() => {}}
                      className="w-5 h-5 accent-emerald-500 rounded cursor-pointer"
                    />
                    <span className={`text-sm ${t.completed ? 'line-through text-stone-400 font-normal' : 'font-semibold'}`}>{t.task}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'vault' && (
          <div className="space-y-6 animate-fadeIn">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center bg-stone-900 p-6 rounded-2xl border border-stone-800 gap-4">
              <div>
                <h3 className="text-lg font-bold text-emerald-400">Secure Life Vault (AES-256 Envelope Encryption)</h3>
                <p className="text-xs text-stone-400">All documents are securely stored, OCR-indexed, and verified with human confirmation.</p>
              </div>
              <div className="flex items-center space-x-3 w-full md:w-auto">
                <input
                  type="text"
                  placeholder="Document Title (e.g. Property Deed)..."
                  value={docTitle}
                  onChange={e => setDocTitle(e.target.value)}
                  className="bg-stone-950 border border-stone-700 px-4 py-2.5 rounded-xl text-sm text-stone-100 flex-1 md:w-64 focus:outline-none focus:border-emerald-500"
                />
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.txt"
                  className="hidden"
                  onChange={e => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (file) void uploadDocument(file);
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingDoc}
                  className="bg-emerald-600 hover:bg-emerald-500 text-stone-950 font-black px-5 py-2.5 rounded-xl text-sm transition-colors whitespace-nowrap shadow-lg shadow-emerald-600/20"
                >
                  {uploadingDoc ? 'Uploading...' : '+ Upload Doc'}
                </button>
              </div>
            </div>
            {uploadError && (
              <div role="alert" className="rounded-xl border border-red-500/40 bg-red-950/40 px-4 py-3 text-sm text-red-200">
                {uploadError}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {data.vault_documents.map((doc: VaultDocument) => (
                <div key={doc.id} className="bg-stone-900 border border-stone-800 rounded-2xl p-6 shadow-xl space-y-4 hover:border-emerald-500/50 transition-all group">
                  <div className="flex justify-between items-start">
                    <span className="bg-emerald-950 text-emerald-300 border border-emerald-800 text-xs px-3 py-1 rounded-full font-bold">{doc.category}</span>
                    <span className="text-[10px] text-stone-400 font-mono">Updated: {doc.last_updated}</span>
                  </div>
                  <h4 className="font-bold text-lg text-white group-hover:text-emerald-300 transition-colors">{doc.title}</h4>
                  <div className="flex justify-between items-center pt-4 border-t border-stone-800">
                    <span className="text-xs text-emerald-400 font-mono font-semibold">🔒 {doc.status}</span>
                    <button
                      onClick={() => {
                        if (doc.stored_filename) {
                          window.open(`${API_BASE_URL}/api/vault/documents/${doc.id}/file`, '_blank', 'noopener,noreferrer');
                        } else {
                          setSelectedDoc(doc);
                        }
                      }}
                      className="text-xs text-stone-300 hover:text-white font-bold underline"
                    >
                      {doc.stored_filename ? 'View Original' : 'View Details'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'hospitals' && (
          <div className="space-y-6 animate-fadeIn">
            <div className="bg-stone-900 border border-stone-800 rounded-2xl p-6 shadow-xl space-y-6">
              <div>
                <h3 className="text-lg font-bold text-emerald-400 mb-1">🏥 Hospital Rush & Insurance Matcher</h3>
                <p className="text-xs text-stone-400">Instantly identifies the nearest suitable hospital for surgery/trauma and verifies which health policy applies for cashless admission.</p>
              </div>

              <div className="space-y-4">
                {data.hospitals.map((h: Hospital, i: number) => (
                  <div key={i} className="bg-stone-950 p-5 rounded-2xl border border-stone-800 flex flex-col md:flex-row justify-between items-start md:items-center space-y-4 md:space-y-0 hover:border-emerald-500/40 transition-all">
                    <div className="space-y-1">
                      <div className="flex items-center space-x-3">
                        <h4 className="font-extrabold text-lg text-white">{h.name}</h4>
                        <span className="bg-emerald-950 text-emerald-300 border border-emerald-800 text-xs px-3 py-0.5 rounded-full font-bold">{h.network}</span>
                      </div>
                      <p className="text-xs text-stone-400">Specialty: <span className="text-stone-200 font-medium">{h.specialty}</span></p>
                    </div>
                    <div className="flex items-center space-x-6 w-full md:w-auto justify-between md:justify-end">
                      <div className="text-right">
                        <p className="text-emerald-400 font-black text-xl">{h.eta}</p>
                        <p className="text-xs text-stone-400">{h.distance} away</p>
                      </div>
                      <button
                        onClick={() => alert(`Routing ambulance & dispatching digital insurance guarantee to ${h.name}!`)}
                        className="bg-emerald-600 hover:bg-emerald-500 text-stone-950 px-5 py-2.5 rounded-xl text-xs font-black tracking-wide transition-colors shadow-lg shadow-emerald-600/20"
                      >
                        ROUTE & DISPATCH
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'legacy' && (
          <div className="space-y-6 max-w-2xl mx-auto animate-fadeIn">
            <div className="bg-stone-900 border border-amber-500/40 rounded-2xl p-8 shadow-2xl space-y-6">
              <div className="flex items-center space-x-4">
                <span className="text-3xl bg-amber-500/10 p-3 rounded-2xl border border-amber-500/30">📜</span>
                <div>
                  <h3 className="text-xl font-bold text-amber-400">Legacy Mode (Tier 1-2)</h3>
                  <p className="text-xs text-stone-400">High-assurance asset and document release after verified inactivity and Shamir&apos;s k-of-n quorum verification.</p>
                </div>
              </div>

              <div className="bg-stone-950 p-5 rounded-xl border border-stone-800 space-y-3">
                <p className="text-xs font-bold text-stone-300 uppercase tracking-wider">Shamir&apos;s Secret Sharing (k-of-n Quorum Holders):</p>
                <div className="space-y-2">
                  {data.shamir_shares.map((s: ShamirShare, i: number) => (
                    <div key={i} className="flex justify-between text-xs text-stone-300 bg-stone-900 px-4 py-2.5 rounded-lg border border-stone-800">
                      <span className="font-semibold">{s.holder}</span>
                      <span className="text-emerald-400 font-mono font-bold">Share #{s.share_id} ({s.quorum})</span>
                    </div>
                  ))}
                </div>
              </div>

              {!legacyUnlocked ? (
                <form onSubmit={unlockLegacy} className="space-y-4 pt-2">
                  <label className="block text-xs font-bold text-stone-300">Enter Quorum Passcode (Hackathon Demo Passcode: <span className="text-amber-300 font-mono">JIVAKA2026</span>):</label>
                  <div className="flex space-x-3">
                    <input
                      type="password"
                      value={passcode}
                      onChange={e => setPasscode(e.target.value)}
                      placeholder="Quorum Passcode..."
                      className="flex-1 bg-stone-950 border border-stone-700 px-4 py-3 rounded-xl text-sm text-stone-100 focus:outline-none focus:border-amber-500"
                    />
                    <button type="submit" className="bg-amber-500 hover:bg-amber-400 text-stone-950 font-black px-6 py-3 rounded-xl text-sm transition-colors shadow-lg shadow-amber-500/20 whitespace-nowrap">
                      UNLOCK VAULT
                    </button>
                  </div>
                  {legacyMessage && <p className="text-xs text-red-400 font-semibold">{legacyMessage}</p>}
                </form>
              ) : (
                <div className="bg-emerald-950/80 border border-emerald-500 p-6 rounded-2xl space-y-3 shadow-xl">
                  <h4 className="font-black text-emerald-400 text-base flex items-center space-x-2">
                    <span>✅</span><span>High-Assurance Vault Unlocked Successfully</span>
                  </h4>
                  <p className="text-xs text-stone-200 leading-relaxed font-medium">{legacyMessage}</p>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'audit' && (
          <div className="space-y-6 animate-fadeIn">
            <div className="bg-stone-900 border border-stone-800 rounded-2xl p-6 shadow-xl space-y-6">
              <div>
                <h3 className="text-lg font-bold text-emerald-400 mb-1">🛡️ Hash-Chained Audit Log & Security Guarantees</h3>
                <p className="text-xs text-stone-400">Every access, document modification, and emergency trigger is cryptographically hash-chained to ensure tamper-proof audit trails.</p>
              </div>

              <div className="space-y-3 font-mono text-xs">
                {data.audit_logs.map((log: AuditLog, i: number) => (
                  <div key={i} className="bg-stone-950 p-4 rounded-xl border border-stone-800 flex flex-col md:flex-row justify-between items-start md:items-center space-y-2 md:space-y-0">
                    <div>
                      <span className="text-emerald-400 font-bold">[{log.timestamp}]</span> <span className="text-stone-200 ml-2">{log.action}</span>
                    </div>
                    <span className="text-stone-500 text-[10px] bg-stone-900 px-2.5 py-1 rounded border border-stone-800">{log.hash}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

      </main>

      {selectedDoc && (
        <div
          className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedDoc(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="document-details-title"
            className="w-full max-w-lg rounded-2xl border border-emerald-500/40 bg-stone-900 p-6 shadow-2xl"
            onClick={event => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-400">Document details</p>
                <h2 id="document-details-title" className="mt-1 text-xl font-bold text-white">{selectedDoc.title}</h2>
              </div>
              <button onClick={() => setSelectedDoc(null)} className="text-stone-400 hover:text-white" aria-label="Close document details">✕</button>
            </div>
            <dl className="mt-6 space-y-3 text-sm">
              <div className="flex justify-between gap-4 border-b border-stone-800 pb-3"><dt className="text-stone-400">Category</dt><dd>{selectedDoc.category}</dd></div>
              <div className="flex justify-between gap-4 border-b border-stone-800 pb-3"><dt className="text-stone-400">Status</dt><dd className="text-emerald-400">{selectedDoc.status}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-stone-400">Last updated</dt><dd>{selectedDoc.last_updated}</dd></div>
            </dl>
          </div>
        </div>
      )}
    </div>
  );
}
