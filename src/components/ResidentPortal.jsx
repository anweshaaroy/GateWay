import React, { useState } from "react";
import { TicketPlus, Send, QrCode, Lock, MailCheck, Printer, Loader2, RefreshCw, AlertCircle } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:5000/api";

export default function ResidentPortal({ activeUser, onPassCreated, activePass, onRefresh }) {
  const [visitorName, setVisitorName] = useState("");
  const [visitorEmail, setVisitorEmail] = useState("");
  const [idType, setIdType] = useState("Aadhaar Card");
  const [idNumber, setIdNumber] = useState("");
  const [visitorFile, setVisitorFile] = useState(null);
  const [accompanyingCount, setAccompanyingCount] = useState(0);

  // Normalize role check (case-insensitive)
  const isStudent = activeUser?.role?.toLowerCase() === "student";

  const [hostName, setHostName] = useState("");
  const [selectedHostel, setSelectedHostel] = useState(
    isStudent ? "Satluj (Boys Hostel)" : "Faculty Residential Enclave"
  );
  const [roomNumber, setRoomNumber] = useState("");
  const [hostIdDocType, setHostIdDocType] = useState(
    isStudent ? "Student ID Card" : "Faculty Official ID"
  );
  const [hostFile, setHostFile] = useState(null);

  const today = new Date().toISOString().split("T")[0];
  const [arrivalDate, setArrivalDate] = useState(today);
  const [exitDate, setExitDate] = useState(today);
  const [purpose, setPurpose] = useState("Personal / Guest");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleVisitorFile = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const ext = file.name.split(".").pop().toLowerCase();
      if (!["jpg", "jpeg", "pdf"].includes(ext)) {
        alert("Invalid file format! Please upload ONLY .jpg, .jpeg, or .pdf files.");
        e.target.value = "";
        return;
      }
      setVisitorFile(file);
    }
  };

  const handleHostFile = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const ext = file.name.split(".").pop().toLowerCase();
      if (!["jpg", "jpeg", "pdf"].includes(ext)) {
        alert("Invalid file format! Please upload ONLY .jpg, .jpeg, or .pdf files.");
        e.target.value = "";
        return;
      }
      setHostFile(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (idType === "Aadhaar Card" && !/^\d{12}$/.test(idNumber.trim())) {
      alert("Invalid Aadhaar Number: Must be exactly 12 numeric digits.");
      return;
    }
    if (idType === "Passport" && !/^[A-Za-z]\d{7}$/.test(idNumber.trim())) {
      alert("Invalid Passport Number: Must be exactly 8 characters (1 letter followed by 7 digits).");
      return;
    }
    if (exitDate < arrivalDate) {
      alert("Departure Date cannot be earlier than Arrival Date!");
      return;
    }

    // Retrieve active session token
    const token =
      activeUser?.token ||
      localStorage.getItem("token") ||
      localStorage.getItem("authToken");

    if (!token) {
      alert("Session expired or token missing. Please Sign Out and Sign In again with Google.");
      return;
    }

    setIsSubmitting(true);

    const formData = new FormData();
    formData.append("name", visitorName.trim());
    formData.append("email", visitorEmail.trim());
    formData.append("idType", idType);
    formData.append(
      "idNumber",
      idType === "Aadhaar Card" ? "[Aadhaar Redacted]" : idNumber.trim().toUpperCase()
    );
    formData.append("hostName", hostName.trim());
    const finalHostAddress = roomNumber.trim()
      ? `${selectedHostel}, Room ${roomNumber.trim()}`
      : selectedHostel;
    formData.append("hostAddress", finalHostAddress);
    formData.append("hostIdDocType", hostIdDocType);
    formData.append("arrivalDate", arrivalDate);
    formData.append("exitDate", exitDate);
    formData.append("purpose", purpose);

    formData.append("accompanyingCount", accompanyingCount);
    formData.append("totalVisitors", 1 + Number(accompanyingCount));
    if (visitorFile) formData.append("visitorFile", visitorFile);
    if (hostFile) formData.append("hostFile", hostFile);

    try {
      const res = await fetch(`${BACKEND_URL}/passes/create-request`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`, // REQUIRED by backend auth middleware
        },
        body: formData,
      });

      const data = await res.json();
      if (data.success) {
        if (onPassCreated) onPassCreated(data.pass);
        setVisitorName("");
        setVisitorEmail("");
        setIdNumber("");
        setHostName("");
        setRoomNumber("");
        setAccompanyingCount(0);
        setVisitorFile(null);
        setHostFile(null);
        alert("Gate pass request successfully submitted to security desk!");
      } else {
        alert("Submission failed: " + (data.message || "Unknown server response"));
      }
    } catch (err) {
      console.error("Submission failed:", err);
      alert("Cannot connect to backend server. Make sure your server is running.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSendPassEmail = async () => {
    if (!activePass || !activePass.email) return;
    const token =
      activeUser?.token ||
      localStorage.getItem("token") ||
      localStorage.getItem("authToken");

    try {
      const res = await fetch(`${BACKEND_URL}/passes/send-email/${activePass.id}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      const data = await res.json();
      if (data.success) {
        alert(`e-Pass successfully sent to ${activePass.email}!`);
      } else {
        alert("Failed to send email: " + (data.message || "Error"));
      }
    } catch (err) {
      console.error("Email error:", err);
      alert("Failed to contact email dispatch service.");
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Form Column */}
      <div className="lg:col-span-7 bg-white rounded-2xl p-4 sm:p-6 border border-slate-200 shadow-sm">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-5 border-b border-slate-100 pb-4 gap-3">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-sky-50 rounded-xl text-sky-600 border border-sky-100">
              <TicketPlus className="w-5 h-5 text-sky-600" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                Visitor Pre-Registration
              </h2>
            </div>
          </div>
          <span className="text-xs sm:text-sm font-bold text-sky-700 bg-sky-50 px-3 py-1.5 rounded-xl border border-sky-200 shadow-2xs">
            {activeUser?.role?.toUpperCase() || "RESIDENT"} PORTAL ACTIVE
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Section 1: Visitor Details */}
          <div className="space-y-3.5">
            <h3 className="text-base sm:text-lg font-black tracking-tight text-slate-900">
              1. Visitor Details
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-slate-800 mb-1.5">
                  Visitor Full Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Rahul Sharma"
                  value={visitorName}
                  onChange={(e) => setVisitorName(e.target.value)}
                  className="w-full text-sm sm:text-base font-medium px-4 py-3 sm:py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sky-500 outline-none transition bg-white text-slate-900 placeholder-slate-400 shadow-2xs"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-800 mb-1.5">
                  Visitor Email Address *
                </label>
                <input
                  type="email"
                  required
                  placeholder="e.g. rahul.sharma@example.com"
                  value={visitorEmail}
                  onChange={(e) => setVisitorEmail(e.target.value)}
                  className="w-full text-sm sm:text-base font-medium px-4 py-3 sm:py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sky-500 outline-none transition bg-white text-slate-900 placeholder-slate-400 shadow-2xs"
                />
              </div>
            </div>

            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/90 space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-slate-800 mb-1.5">
                    Visitor ID Type *
                  </label>
                  <select
                    value={idType}
                    onChange={(e) => setIdType(e.target.value)}
                    className="w-full text-sm sm:text-base font-semibold px-4 py-3 sm:py-2.5 rounded-xl border border-slate-300 bg-white focus:ring-2 focus:ring-sky-500 outline-none text-slate-900 shadow-2xs cursor-pointer"
                  >
                    <option value="Aadhaar Card">Aadhaar Card</option>
                    <option value="Passport">Passport</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-800 mb-1.5">
                    {idType === "Aadhaar Card" ? "Aadhaar Number *" : "Passport Number *"}
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={idType === "Aadhaar Card" ? "Enter 12-digit number" : "e.g. A1234567"}
                    maxLength={idType === "Aadhaar Card" ? 12 : 8}
                    value={idNumber}
                    onChange={(e) => setIdNumber(e.target.value)}
                    className="w-full text-sm sm:text-base font-semibold px-4 py-3 sm:py-2.5 rounded-xl border border-slate-300 bg-white font-mono focus:ring-2 focus:ring-sky-500 outline-none text-slate-900 shadow-2xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-800 mb-1.5">
                  Upload Visitor ID Proof *
                </label>
                <input
                  type="file"
                  accept=".jpg,.jpeg,.pdf"
                  onChange={handleVisitorFile}
                  className="w-full text-xs sm:text-sm font-medium text-slate-600 file:mr-3 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-xs sm:file:text-sm file:font-bold file:bg-sky-50 file:text-sky-700 hover:file:bg-sky-100 cursor-pointer"
                />
              </div>
            </div>

            {/* Accompanying Members / Headcount */}
            <div className="bg-sky-50/70 p-4 rounded-2xl border border-sky-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
              <div>
                <label className="block text-base font-black text-slate-900">
                  Additional Visitors
                </label>
                <p className="text-xs sm:text-sm text-slate-500 font-medium mt-0.5">
                  Number of additional guests accompanying the primary visitor.
                </p>
              </div>
              <div className="flex items-center space-x-2 shrink-0">
                <span className="text-sm font-bold text-slate-500">+</span>
                <input
                  type="number"
                  min="0"
                  max="30"
                  value={accompanyingCount}
                  onChange={(e) => setAccompanyingCount(Math.max(0, parseInt(e.target.value, 10) || 0))}
                  className="w-20 text-center text-sm sm:text-base font-black px-3 py-2.5 sm:py-2 rounded-xl border border-slate-300 bg-white focus:ring-2 focus:ring-sky-500 outline-none text-slate-900 shadow-2xs"
                />
                <span className="text-xs sm:text-sm font-bold px-3.5 py-2 rounded-xl bg-sky-100 text-sky-900 border border-sky-300 shadow-2xs">
                  Total: {1 + Number(accompanyingCount)} {1 + Number(accompanyingCount) === 1 ? "Guest" : "Guests"}
                </span>
              </div>
            </div>
          </div>

          {/* Section 2: Host Details */}
          <div className="space-y-3.5 pt-4 border-t border-slate-100">
            <h3 className="text-base sm:text-lg font-black tracking-tight text-slate-900">
              2. Host Verification (Resident Details)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-slate-800 mb-1.5">
                  Host Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Enter host full name"
                  value={hostName}
                  onChange={(e) => setHostName(e.target.value)}
                  className="w-full text-sm sm:text-base font-medium px-4 py-3 sm:py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sky-500 outline-none bg-white text-slate-900 placeholder-slate-400 shadow-2xs"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-800 mb-1.5">
                  Host Residence / Campus Address *
                </label>
                <div className="space-y-2">
                  <select
                    value={selectedHostel}
                    onChange={(e) => setSelectedHostel(e.target.value)}
                    className="w-full text-sm sm:text-base font-semibold px-4 py-3 sm:py-2.5 rounded-xl border border-slate-300 bg-white focus:ring-2 focus:ring-sky-500 outline-none cursor-pointer text-slate-900 shadow-2xs"
                  >
                    <option value="Satluj (Boys Hostel)">Satluj (Boys Hostel)</option>
                    <option value="Beas (Boys Hostel)">Beas (Boys Hostel)</option>
                    <option value="Chenab (Boys Hostel)">Chenab (Boys Hostel)</option>
                    <option value="Brahmaputra South (Boys Hostel)">Brahmaputra South (Boys Hostel)</option>
                    <option value="Brahmaputra North (Boys Hostel)">Brahmaputra North (Boys Hostel)</option>
                    <option value="Raavi (Girls Hostel)">Raavi (Girls Hostel)</option>
                    <option value="T6 (Girls Hostel)">T6 (Girls Hostel)</option>
                    <option value="Chintpurni (Girls Hostel)">Chintpurni (Girls Hostel)</option>
                    <option value="Faculty Residential Enclave">Faculty Residential Enclave</option>
                    <option value="Institute Guest House">Institute Guest House</option>
                  </select>

                  <input
                    type="text"
                    placeholder="Room / Block No. (Optional, e.g. Room 204)"
                    value={roomNumber}
                    onChange={(e) => setRoomNumber(e.target.value)}
                    className="w-full text-sm sm:text-base font-medium px-4 py-3 sm:py-2.5 rounded-xl border border-slate-300 bg-white focus:ring-2 focus:ring-sky-500 outline-none text-slate-900 shadow-2xs"
                  />
                </div>
              </div>
            </div>

            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/90 space-y-3.5">
              <div>
                <label className="block text-sm font-bold text-slate-800 mb-1.5">
                  Host ID Type *
                </label>
                <select
                  value={hostIdDocType}
                  onChange={(e) => setHostIdDocType(e.target.value)}
                  className="w-full text-sm sm:text-base font-semibold px-4 py-3 sm:py-2.5 rounded-xl border border-slate-300 bg-white focus:ring-2 focus:ring-sky-500 outline-none text-slate-900 shadow-2xs"
                >
                  <option value="Student ID Card">Student ID Card</option>
                  <option value="Faculty Official ID">Faculty Official ID</option>
                  <option value="Staff / Official Employee Card">Staff / Official Employee Card</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-800 mb-1.5">
                  Upload Host ID Proof *
                </label>
                <input
                  type="file"
                  accept=".jpg,.jpeg,.pdf"
                  onChange={handleHostFile}
                  className="w-full text-xs sm:text-sm font-medium text-slate-600 file:mr-3 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-xs sm:file:text-sm file:font-bold file:bg-sky-50 file:text-sky-700 hover:file:bg-sky-100 cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* Section 3: Visit Schedule & Purpose */}
          <div className="space-y-3.5 pt-4 border-t border-slate-100">
            <h3 className="text-base sm:text-lg font-black tracking-tight text-slate-900">
              3. Visit Schedule & Purpose
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-sky-50/50 p-4 rounded-2xl border border-sky-100 shadow-2xs">
              <div>
                <label className="block text-sm font-bold text-slate-800 mb-1.5">
                  Arrival Date *
                </label>
                <input
                  type="date"
                  required
                  value={arrivalDate}
                  onChange={(e) => setArrivalDate(e.target.value)}
                  className="w-full text-sm sm:text-base font-semibold px-4 py-3 sm:py-2.5 rounded-xl border border-slate-300 bg-white focus:ring-2 focus:ring-sky-500 outline-none text-slate-900 shadow-2xs"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-800 mb-1.5">
                  Expected Departure Date *
                </label>
                <input
                  type="date"
                  required
                  value={exitDate}
                  onChange={(e) => setExitDate(e.target.value)}
                  className="w-full text-sm sm:text-base font-semibold px-4 py-3 sm:py-2.5 rounded-xl border border-slate-300 bg-white focus:ring-2 focus:ring-sky-500 outline-none text-slate-900 shadow-2xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-800 mb-1.5">
                Purpose of Visit *
              </label>
              <select
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                className="w-full text-sm sm:text-base font-semibold px-4 py-3 sm:py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-sky-500 outline-none text-slate-900 bg-white shadow-2xs cursor-pointer"
              >
                <option value="Personal / Guest">Personal / Guest</option>
                <option value="Parents / Family Visit">Parents / Family Visit</option>
                <option value="Academic Collaboration">Academic Collaboration / Research</option>
                <option value="Seminar / Conference / Workshop">Seminar / Conference / Workshop</option>
                <option value="Official Campus Meeting">Official Campus Meeting</option>
                <option value="Job Interview / Placement">Job Interview / Placement</option>
                <option value="Courier / Delivery">Courier / Delivery</option>
                <option value="Facility Maintenance">Facility Maintenance / Repair</option>
                <option value="Vendor / Supplier">Vendor / Supplier</option>
                <option value="Campus Tour / Admissions">Campus Tour / Admissions</option>
                <option value="Medical / Emergency Support">Medical / Emergency Support</option>
                <option value="Other / Miscellaneous">Other / Miscellaneous</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full mt-3 bg-sky-600 hover:bg-sky-700 disabled:bg-slate-400 text-white font-extrabold py-3.5 px-5 rounded-xl text-base transition shadow-md flex items-center justify-center space-x-2 cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Submitting to Server...</span>
              </>
            ) : (
              <>
                <Send className="w-5 h-5" />
                <span>Submit for Security Approval</span>
              </>
            )}
          </button>
        </form>
      </div>

      {/* Right Column: Pass Preview Card */}
      <div className="lg:col-span-5 flex flex-col items-center justify-center">
        {activePass ? (
          <div className="w-full max-w-sm bg-gradient-to-b from-slate-900 to-slate-950 rounded-3xl p-4 sm:p-6 text-white shadow-xl border border-slate-700 relative overflow-hidden">
            <div className="flex justify-between items-center pb-3 border-b border-slate-700">
              <span className="text-xs font-bold uppercase tracking-wider text-sky-400">
                CAMPUS VISITOR PASS
              </span>
              <div className="flex items-center space-x-1.5">
                {onRefresh && (
                  <button
                    type="button"
                    onClick={onRefresh}
                    className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition cursor-pointer"
                    title="Refresh approval status from server"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                )}
                <span
                  className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                    activePass.approvalStatus === "Approved"
                      ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                      : activePass.approvalStatus === "Rejected"
                      ? "bg-rose-500/20 text-rose-300 border border-rose-500/30"
                      : "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                  }`}
                >
                  {activePass.approvalStatus.toUpperCase()}
                </span>
              </div>
            </div>

            <div className="my-4 text-center">
              {activePass.approvalStatus === "Approved" ? (
                <div className="qr-container bg-white p-3 rounded-2xl inline-block shadow-inner">
                  <QRCodeSVG value={activePass.passcode} size={130} level="H" />
                </div>
              ) : (
                <div className="bg-slate-800/90 p-5 rounded-2xl border border-dashed border-slate-600 text-center">
                  <Lock className="w-8 h-8 mx-auto text-amber-400 mb-1" />
                  <p className="text-xs font-semibold text-slate-300">QR Code Locked</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Activated only when Security Admin grants clearance.
                  </p>
                </div>
              )}
              <p className="text-xs text-slate-300 mt-2 font-mono">
                PASSCODE: <span className="font-bold text-emerald-400 text-base">{activePass.passcode}</span>
              </p>
            </div>

            <div className="bg-slate-800/80 rounded-xl p-3.5 space-y-1.5 text-xs border border-slate-700">
              <div className="flex justify-between">
                <span className="text-slate-400">Visitor:</span>
                <span className="font-semibold text-slate-200">{activePass.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Email:</span>
                <span className="font-semibold text-slate-200 truncate max-w-[180px]">{activePass.email}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Visitor ID:</span>
                <span className="font-mono text-emerald-400 font-semibold">
                  {activePass.idType === "Aadhaar Card"
                    ? "Aadhaar Card (Masked)"
                    : `${activePass.idType}: ${activePass.idNumber}`}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Total Visitors:</span>
                <span className="font-semibold text-emerald-300 flex items-center space-x-1.5">
                  <span>
                    {(activePass.totalVisitors || (1 + (Number(activePass.accompanyingCount) || 0))) === 1
                      ? "1 Person (Solo)"
                      : `${activePass.totalVisitors || (1 + (Number(activePass.accompanyingCount) || 0))} Persons`}
                  </span>
                  {(Number(activePass.accompanyingCount) || 0) > 0 && (
                    <span className="text-[10px] bg-sky-500/20 text-sky-300 px-1.5 py-0.5 rounded border border-sky-400/30">
                      👥 1+{activePass.accompanyingCount} Group
                    </span>
                  )}
                </span>
              </div>
              <div className="border-t border-slate-700/60 my-1 pt-1"></div>
              <div className="flex justify-between">
                <span className="text-slate-400">Host Name:</span>
                <span className="font-semibold text-slate-200">{activePass.hostName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Host Address:</span>
                <span className="font-semibold text-slate-300">{activePass.hostAddress}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Host ID:</span>
                <span className="font-semibold text-amber-300">{activePass.hostIdDocType}</span>
              </div>
              <div className="border-t border-slate-700/60 my-1 pt-1"></div>
              <div className="flex justify-between">
                <span className="text-slate-400">Validity Period:</span>
                <span className="font-semibold text-amber-300">
                  {activePass.arrivalDate === activePass.exitDate
                    ? `${activePass.arrivalDate} (Single Day)`
                    : `${activePass.arrivalDate} to ${activePass.exitDate}`}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Duration:</span>
                <span className="font-semibold text-slate-200">
                  {Number(activePass.durationDays) === 1 ? "1 Day" : `${activePass.durationDays} Days`}
                </span>
              </div>
            </div>

            {activePass.approvalStatus === "Rejected" ? (
              <div className="mt-3 p-3 bg-rose-500/15 border border-rose-500/30 rounded-xl text-left space-y-1">
                <div className="flex items-center space-x-1.5 text-xs font-bold text-rose-300">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                  <span>Pass Request Rejected</span>
                </div>
                <p className="text-[11px] text-rose-200 pl-5 leading-relaxed">
                  <span className="font-semibold text-rose-300">Reason: </span>
                  {activePass.rejectionReason || "Entry restricted as per campus security policy."}
                </p>
              </div>
            ) : activePass.approvalStatus !== "Approved" ? (
              <div className="mt-3 p-2 bg-amber-500/10 border border-amber-500/20 rounded-xl flex items-center space-x-2 text-[11px] text-amber-300 text-left">
                <AlertCircle className="w-4 h-4 shrink-0 text-amber-400" />
                <span>
                  Requires clearance from the Security Admin Desk before QR pass can be issued or emailed.
                </span>
              </div>
            ) : null}

            <div className="flex items-center space-x-2 mt-4">
              <button
                onClick={handleSendPassEmail}
                disabled={activePass.approvalStatus !== "Approved"}
                className={`flex-1 text-white text-xs font-semibold py-2 rounded-lg transition flex items-center justify-center space-x-1.5 shadow-sm ${
                  activePass.approvalStatus === "Approved"
                    ? "bg-sky-600 hover:bg-sky-500 cursor-pointer"
                    : "bg-slate-700 text-slate-400 cursor-not-allowed opacity-60"
                }`}
                title={
                  activePass.approvalStatus === "Approved"
                    ? "Send pass by email"
                    : activePass.approvalStatus === "Rejected"
                    ? "Pass request was rejected by Security Admin"
                    : "Pass must be approved by Security Admin before it can be sent"
                }
              >
                <MailCheck className="w-3.5 h-3.5" />
                <span>
                  {activePass.approvalStatus === "Approved"
                    ? "Email Digital Pass"
                    : activePass.approvalStatus === "Rejected"
                    ? "Request Rejected"
                    : "Awaiting Admin Clearance"}
                </span>
              </button>
              <button
                onClick={() => window.print()}
                className="px-3 bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-medium py-2 rounded-lg transition flex items-center justify-center cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ) : (
          <div className="w-full max-w-sm h-full min-h-[380px] border-2 border-dashed border-slate-300 rounded-3xl flex flex-col items-center justify-center p-6 text-center text-slate-400">
            <QrCode className="w-12 h-12 mb-3 text-slate-300" />
            <p className="font-medium text-slate-600 text-sm">No Active Pass Created Yet</p>
            <p className="text-xs text-slate-400 mt-1 max-w-[230px]">
              Pre-register a visitor with host verification details to preview their pass card.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}