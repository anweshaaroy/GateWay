import React, { useState, useEffect } from "react";
import LoginModal from "./components/LoginModal";
import ResidentPortal from "./components/ResidentPortal";
import AdminDesk from "./components/AdminDesk";
import GuardTerminal from "./components/GuardTerminal";
import { LargeDocModal, QrGeneratedModal } from "./components/Modals";
import { usePwaInstall } from "./components/InstallPrompt";
import { ShieldCheck, LogOut, Clock, Download } from "lucide-react";

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:5000/api";
const SESSION_DURATION_MS = 10 * 60 * 1000; // 10 minutes session limit

export default function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [activeTab, setActiveTab] = useState("resident");
  const [activePass, setActivePass] = useState(null);
  const [visitors, setVisitors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [timeLeft, setTimeLeft] = useState(SESSION_DURATION_MS);

  const [inspectDoc, setInspectDoc] = useState(null);
  const [approvedQrPass, setApprovedQrPass] = useState(null);
  const { isInstallable, directInstall } = usePwaInstall();

  // Helper method to resolve available authentication token
  const getAuthToken = () => {
    return (
      localStorage.getItem("gateway_token") ||
      localStorage.getItem("token") ||
      localStorage.getItem("authToken") ||
      ""
    );
  };

  // Complete sign out and clean up session tokens
  const handleSignOut = () => {
    localStorage.removeItem("gateway_token");
    localStorage.removeItem("token");
    localStorage.removeItem("authToken");
    localStorage.removeItem("gateway_user");
    localStorage.removeItem("gateway_session_start");
    setCurrentUser(null);
    setActivePass(null);
    setActiveTab("resident");
    setVisitors([]);
    setTimeLeft(SESSION_DURATION_MS);
  };

  // Handle portal routing based on user role and record session start
  const handleLogin = (user, isNewSession = true) => {
    setCurrentUser(user);
    localStorage.setItem("gateway_user", JSON.stringify(user));
    if (isNewSession) {
      localStorage.setItem("gateway_session_start", String(Date.now()));
    }

    const role = user.mainRole || user.role;
    if (
      role === "resident" ||
      role === "student" ||
      role === "faculty" ||
      role === "official"
    ) {
      setActiveTab("resident");
    } else if (role === "admin") {
      setActiveTab("admin");
    } else {
      setActiveTab("guard");
    }
  };

  // Restore authenticated session from localStorage on page refresh
  useEffect(() => {
    const token = getAuthToken();
    const sessionStart = Number(localStorage.getItem("gateway_session_start") || 0);
    const storedUser = localStorage.getItem("gateway_user");

    if (!token || !sessionStart) return;

    const elapsed = Date.now() - sessionStart;
    if (elapsed >= SESSION_DURATION_MS) {
      // 10-minute session has expired
      handleSignOut();
      return;
    }

    // Optimistically restore session so page does not flash login modal
    if (storedUser) {
      try {
        const parsed = JSON.parse(storedUser);
        handleLogin(parsed, false);
      } catch (err) {
        console.error("Failed to parse stored user session:", err);
      }
    }

    // Verify token validity with backend API
    fetch(`${BACKEND_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => {
        if (!res.ok) throw new Error("Session expired or invalid");
        return res.json();
      })
      .then((data) => {
        if (data?.success && data?.user) {
          handleLogin(data.user, false);
        } else {
          handleSignOut();
        }
      })
      .catch(() => {
        // If server cannot authenticate token, log out
        handleSignOut();
      });
  }, []);

  // 10-minute session timer: count down and auto-logout on expiration
  useEffect(() => {
    if (!currentUser) return;

    const tick = () => {
      const sessionStart = Number(localStorage.getItem("gateway_session_start") || Date.now());
      const elapsed = Date.now() - sessionStart;
      const remaining = Math.max(0, SESSION_DURATION_MS - elapsed);
      setTimeLeft(remaining);

      if (remaining <= 0) {
        alert("Your 10-minute session has expired. Please sign in again.");
        handleSignOut();
      }
    };

    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [currentUser]);

  const formatSessionTime = (ms) => {
    const totalSecs = Math.floor(ms / 1000);
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  // Fetch all registered passes from backend API with authentication headers
  const fetchVisitors = async () => {
    try {
      setLoading(true);
      const token = getAuthToken();

      let res = await fetch(`${BACKEND_URL}/passes`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!res.ok) {
        res = await fetch(`${BACKEND_URL}/visitors`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
      }

      const data = await res.json();
      let list = [];
      if (data.success && Array.isArray(data.passes)) {
        list = data.passes;
      } else if (data.success && Array.isArray(data.visitors)) {
        list = data.visitors;
      } else if (Array.isArray(data)) {
        list = data;
      }
      setVisitors(list);

      // Keep activePass synchronized with latest backend status
      if (list.length > 0) {
        setActivePass((prev) => {
          if (!prev) return list[0];
          const match = list.find((v) => (v.id || v._id) === (prev.id || prev._id));
          return match || prev;
        });
      }
    } catch (err) {
      console.error("Failed to load visitors or passes from backend:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (currentUser) {
      fetchVisitors();
    }
  }, [currentUser]);

  // Pre-registration pass creation handler
  const handlePassCreated = (newPass) => {
    setVisitors((prev) => [newPass, ...prev]);
    setActivePass(newPass);
    fetchVisitors();
  };

  // Spot registration handler issued by security guard
  const handleAddVisitor = (newVisitor) => {
    setVisitors((prev) => [newVisitor, ...prev]);
    fetchVisitors();
  };

  // Pass approval status sync
  const handleApprove = (id) => {
    setVisitors((prev) =>
      prev.map((v) => {
        const vid = v.id || v._id;
        return vid === id ? { ...v, approvalStatus: "Approved" } : v;
      })
    );
    const pass = visitors.find((v) => (v.id || v._id) === id);
    if (pass) {
      setApprovedQrPass({ ...pass, approvalStatus: "Approved" });
    }
    fetchVisitors();
  };

  // Pass rejection status sync
  const handleReject = (id) => {
    setVisitors((prev) =>
      prev.map((v) => {
        const vid = v.id || v._id;
        return vid === id ? { ...v, approvalStatus: "Rejected" } : v;
      })
    );
    fetchVisitors();
  };

  // Blacklist and security flag status sync
  const handleToggleBlacklist = (id) => {
    setVisitors((prev) =>
      prev.map((v) => {
        const vid = v.id || v._id;
        return vid === id ? { ...v, blacklisted: !v.blacklisted } : v;
      })
    );
    fetchVisitors();
  };

  // Campus entry and exit tracking
  const handleStatusChange = (id, newStatus, timestamp) => {
    const defaultTime =
      new Date().toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }) +
      ", " +
      new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

    const recordTime = timestamp || defaultTime;

    setVisitors((prev) =>
      prev.map((v) => {
        const vid = v.id || v._id;
        if (vid !== id) return v;
        if (newStatus === "Inside Campus") {
          return { ...v, status: newStatus, checkInTime: recordTime };
        } else if (newStatus === "Completed") {
          return { ...v, status: newStatus, checkOutTime: recordTime };
        }
        return { ...v, status: newStatus };
      })
    );
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800 flex flex-col font-sans overflow-x-hidden w-full max-w-full">
      <LoginModal isOpen={!currentUser} onLogin={handleLogin} />

      {currentUser && (
        <>
          <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-xs">
            <div className="w-full max-w-[1720px] 2xl:max-w-[1920px] mx-auto px-3 sm:px-6 lg:px-8 min-h-[58px] sm:min-h-[72px] py-2 sm:py-3.5 flex items-center justify-between gap-2 sm:gap-4">
              <div className="flex items-center space-x-2.5 sm:space-x-3 shrink-0">
                <div className="w-9 h-9 sm:w-11 sm:h-11 bg-sky-600 text-white rounded-lg sm:rounded-xl shadow-xs flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5 sm:w-6 sm:h-6" />
                </div>
                <div>
                  <h1 className="font-black text-lg sm:text-2xl leading-none text-slate-900 tracking-tight">GateWay</h1>
                  <p className="hidden sm:block text-xs sm:text-sm text-slate-500 font-medium">Smart Campus Access &amp; Pre-Approval System</p>
                </div>
              </div>

              <div className="flex items-center space-x-2 sm:space-x-3 shrink-0">
                <div className="hidden lg:inline-flex items-center space-x-2 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200 text-xs sm:text-sm shadow-2xs">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0"></span>
                  <span className="text-slate-500 font-medium">Signed in as:</span>
                  <strong className="text-slate-900 font-bold tracking-tight truncate max-w-[150px] xl:max-w-xs">
                    {currentUser.email}
                  </strong>
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-sky-100 text-sky-800 border border-sky-200 shadow-2xs shrink-0">
                    {currentUser.role?.toUpperCase()}
                  </span>
                </div>

                <div
                  className="hidden md:inline-flex items-center space-x-1.5 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200 text-xs sm:text-sm shadow-2xs"
                  title="Session will expire after 10 minutes"
                >
                  <Clock className="w-4 h-4 text-amber-500 shrink-0" />
                  <span className="text-slate-500 font-medium">Session:</span>
                  <strong className="font-mono font-bold text-amber-800 bg-amber-100/80 border border-amber-200/90 px-1.5 py-0.5 rounded-md text-xs sm:text-sm shadow-2xs">
                    {formatSessionTime(timeLeft)}
                  </strong>
                </div>

                {isInstallable && (
                  <button
                    onClick={directInstall}
                    className="hidden sm:inline-flex items-center space-x-1.5 bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 px-3 py-1.5 rounded-xl text-xs sm:text-sm font-bold shadow-2xs transition cursor-pointer shrink-0"
                    title="Install GateWay as a Progressive Web App"
                  >
                    <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                    <span>Install App</span>
                  </button>
                )}

                <button
                  onClick={handleSignOut}
                  className="inline-flex items-center space-x-1.5 sm:space-x-2 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg sm:rounded-xl text-xs sm:text-sm font-bold bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 shadow-2xs transition cursor-pointer shrink-0"
                  title="Sign out of current terminal"
                >
                  <LogOut className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                  <span className="whitespace-nowrap">Sign Out</span>
                </button>
              </div>
            </div>
          </header>

          <main className="w-full max-w-[1720px] 2xl:max-w-[1920px] mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-6 flex-1">
            {activeTab === "resident" && (
              <ResidentPortal
                activeUser={currentUser}
                onPassCreated={handlePassCreated}
                activePass={activePass}
                onRefresh={fetchVisitors}
              />
            )}
            {activeTab === "admin" && (
              <AdminDesk
                visitors={visitors}
                onApprove={handleApprove}
                onReject={handleReject}
                onToggleBlacklist={handleToggleBlacklist}
                onOpenDocModal={(docType, fileName, entityName, fileUrl) =>
                  setInspectDoc({ docType, fileName, entityName, fileUrl })
                }
              />
            )}
            {activeTab === "guard" && (
              <GuardTerminal
                visitors={visitors}
                onStatusChange={handleStatusChange}
                onAddVisitor={handleAddVisitor}
                onRefresh={fetchVisitors}
              />
            )}
          </main>

          {/* Institutional Campus Security Footer — Responsive Single Line on Desktop, Clean Wrap on Mobile */}
          <footer className="mt-8 border-t border-slate-200/90 bg-white py-3.5 px-4 sm:px-6 shadow-2xs w-full overflow-hidden">
            <div className="w-full max-w-[1720px] 2xl:max-w-[1920px] mx-auto flex flex-col md:flex-row items-center justify-between gap-3 text-xs text-slate-500 text-center md:text-left">
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-x-2.5 gap-y-1">
                <span className="font-bold text-slate-800">
                  © 2026 IIT Ropar GateWay
                </span>
                <span className="text-slate-300">•</span>
                <span className="text-slate-600 font-medium">
                  Campus Security &amp; Access System
                </span>
                <span className="text-slate-300 hidden sm:inline">|</span>
                <span className="text-sky-700 font-semibold block sm:inline">
                  CS509 PG Software Lab
                </span>
              </div>

              <div className="flex items-center justify-center space-x-3.5 sm:space-x-4 text-xs">
                <span className="text-slate-600">
                  Main Gate: <strong className="text-slate-800 font-mono font-bold">+911881242112</strong>
                </span>
                <span className="text-slate-300">•</span>
                {isInstallable && (
                  <>
                    <button
                      onClick={directInstall}
                      className="inline-flex items-center space-x-1 font-bold text-sky-600 hover:text-sky-800 transition cursor-pointer"
                      title="Install GateWay as a Progressive Web App"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Install App (PWA)</span>
                    </button>
                    <span className="text-slate-300">•</span>
                  </>
                )}
                <span className="inline-flex items-center space-x-1.5 font-semibold text-emerald-700">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  <span>SSL Encrypted</span>
                </span>
              </div>
            </div>
          </footer>
        </>
      )}

      {/* Verification Modals */}
      <LargeDocModal
        isOpen={Boolean(inspectDoc)}
        onClose={() => setInspectDoc(null)}
        docData={inspectDoc}
      />

      <QrGeneratedModal
        isOpen={Boolean(approvedQrPass)}
        onClose={() => setApprovedQrPass(null)}
        passData={approvedQrPass}
      />
    </div>
  );
}