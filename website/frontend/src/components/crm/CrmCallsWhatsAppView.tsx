import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Bell,
  CheckCheck,
  CheckCircle2,
  Loader2,
  LogOut,
  MessageCircle,
  PhoneCall,
  PhoneIncoming,
  PhoneMissed,
  QrCode,
  RefreshCw,
  Send,
  ShieldCheck,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";

import {
  ADMIN_KEY,
  API_BASE,
  buildAdminHeaders,
} from "../../data/apiConfig";

function authHeaders(): HeadersInit {
  return buildAdminHeaders(undefined, true);
}

interface AgentStatus {
  ok: boolean;
  reachable: boolean;
  engine?: string;
  status?: string;
  phoneNumber?: string | null;
  queueSize?: number;
  sentLastHour?: number;
  sentToday?: number;
  maxPerHour?: number;
  maxPerDay?: number;
  hasQr?: boolean;
  ownerAlertPhoneConfigured?: boolean;
  error?: string;
}

interface CallLogItem {
  id: string;
  callerPhone: string;
  callerName: string | null;
  calledNumber: string | null;
  status: "MISSED" | "ANSWERED" | "REJECTED";
  source: string;
  durationSec: number;
  needsCallback: boolean;
  callbackDone: boolean;
  occurredAt: string;
}

interface MessageLogItem {
  id: string;
  toPhone: string;
  category: string;
  body: string;
  status: string;
  errorMessage: string | null;
  createdAt: string;
}

interface NotificationItem {
  id: string;
  type: string;
  title: string;
  message: string;
  callerPhone: string | null;
  read: boolean;
  createdAt: string;
}

export function CrmCallsWhatsAppView() {
  const [agent, setAgent] = useState<AgentStatus | null>(null);
  const [calls, setCalls] = useState<CallLogItem[]>([]);
  const [messages, setMessages] = useState<MessageLogItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [backendError, setBackendError] = useState<string | null>(null);
  const [callFilter, setCallFilter] = useState<"all" | "pending" | "missed" | "answered">("all");

  // QR modal
  const [qrOpen, setQrOpen] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [qrStatus, setQrStatus] = useState<string>("");
  const [qrLoading, setQrLoading] = useState(false);

  // Simulator
  const [simPhone, setSimPhone] = useState("9876543210");
  const [simName, setSimName] = useState("Test Customer");
  const [simBusy, setSimBusy] = useState(false);
  const [simFeedback, setSimFeedback] = useState<string | null>(null);

  // Manual test WA message
  const [testTo, setTestTo] = useState("");
  const [testMsg, setTestMsg] = useState("Hello from Radha Travels CRM! Your booking desk is online.");
  const [testBusy, setTestBusy] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      setBackendError(null);
      const [statusRes, callsRes, msgsRes, notifRes] = await Promise.all([
        fetch(`${API_BASE}/api/whatsapp/status`, { headers: authHeaders() }),
        fetch(`${API_BASE}/api/calls?limit=60`, { headers: authHeaders() }),
        fetch(`${API_BASE}/api/whatsapp/messages?limit=60`, { headers: authHeaders() }),
        fetch(`${API_BASE}/api/notifications?limit=30`, { headers: authHeaders() }),
      ]);

      if (!callsRes.ok) {
        throw new Error(`Backend responded HTTP ${callsRes.status}`);
      }

      const [statusJson, callsJson, msgsJson, notifJson] = await Promise.all([
        statusRes.json(),
        callsRes.json(),
        msgsRes.json(),
        notifRes.json(),
      ]);

      setAgent(statusJson as AgentStatus);
      setCalls(Array.isArray(callsJson.items) ? callsJson.items : []);
      setMessages(Array.isArray(msgsJson.items) ? msgsJson.items : []);
      setNotifications(Array.isArray(notifJson.items) ? notifJson.items : []);
      setUnreadCount(Number(notifJson.unreadCount || 0));
    } catch (err) {
      setBackendError(
        err instanceof Error
          ? `${err.message}. Check VITE_API_URL (${API_BASE}) and make sure website/backend is running.`
          : "Unable to reach backend API."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
    const timer = window.setInterval(() => {
      void loadAll();
    }, 15000);
    return () => window.clearInterval(timer);
  }, [loadAll]);

  // Real-time SSE updates for missed calls & notifications
  useEffect(() => {
    const query = ADMIN_KEY ? `?adminKey=${encodeURIComponent(ADMIN_KEY)}` : "";
    const es = new EventSource(`${API_BASE}/api/notifications/stream${query}`);
    const onRefresh = () => {
      void loadAll();
    };
    es.addEventListener("notification", onRefresh);
    es.addEventListener("call", onRefresh);
    es.addEventListener("message", onRefresh);
    return () => es.close();
  }, [loadAll]);

  const filteredCalls = useMemo(() => {
    if (callFilter === "pending") {
      return calls.filter((c) => c.needsCallback && !c.callbackDone);
    }
    if (callFilter === "missed") {
      return calls.filter((c) => c.status === "MISSED" || c.status === "REJECTED");
    }
    if (callFilter === "answered") {
      return calls.filter((c) => c.status === "ANSWERED");
    }
    return calls;
  }, [calls, callFilter]);

  const handleOpenQr = async () => {
    setQrOpen(true);
    setQrLoading(true);
    setQrDataUrl(null);
    setQrStatus("Fetching QR from WhatsApp agent...");
    try {
      const res = await fetch(`${API_BASE}/api/whatsapp/qr`, { headers: authHeaders() });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setQrStatus(data.error || "Agent did not return a QR code.");
        return;
      }
      setQrDataUrl(data.qrDataUrl || null);
      setQrStatus(
        data.status === "connected"
          ? "WhatsApp is already connected."
          : data.qrDataUrl
            ? "Scan with WhatsApp → Linked Devices."
            : `Current status: ${data.status || "waiting"}. Try refreshing in a few seconds.`
      );
    } catch {
      setQrStatus("Failed to reach backend QR endpoint.");
    } finally {
      setQrLoading(false);
    }
  };

  const handleSimulateCall = async (status: "MISSED" | "ANSWERED") => {
    setSimBusy(true);
    setSimFeedback(null);
    try {
      const res = await fetch(`${API_BASE}/api/webhooks/calls/simulate`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({
          callerPhone: simPhone,
          callerName: simName,
          calledNumber: "XYZ-PREDEFINED-SIM",
          status,
          durationSec: status === "ANSWERED" ? 42 : 0,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setSimFeedback(data.reason || data.error || "Simulation failed.");
      } else if (data.skipped) {
        setSimFeedback(`Skipped: ${data.reason}`);
      } else {
        setSimFeedback(
          status === "MISSED"
            ? "Missed call simulated: CRM alert created + Owner & Customer WA queued."
            : "Answered call simulated: Customer Thank-You WA queued."
        );
      }
      await loadAll();
    } catch {
      setSimFeedback("Backend unreachable. Start website/backend first.");
    } finally {
      setSimBusy(false);
    }
  };

  const handleMarkCallback = async (callId: string, done: boolean) => {
    await fetch(`${API_BASE}/api/calls/${callId}/callback`, {
      method: "PATCH",
      headers: authHeaders(),
      body: JSON.stringify({ done }),
    });
    await loadAll();
  };

  const handleReadAllNotifications = async () => {
    await fetch(`${API_BASE}/api/notifications/read-all`, {
      method: "POST",
      headers: authHeaders(),
    });
    await loadAll();
  };

  const handleSendTest = async (e: FormEvent) => {
    e.preventDefault();
    if (!testTo.trim() || !testMsg.trim()) return;
    setTestBusy(true);
    setSimFeedback(null);
    try {
      const res = await fetch(`${API_BASE}/api/whatsapp/send-test`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ to: testTo.trim(), message: testMsg.trim() }),
      });
      const data = await res.json();
      setSimFeedback(
        data.ok
          ? `Test WhatsApp message queued (${data.result?.status || "QUEUED"}).`
          : data.result?.error || data.error || "Failed to send test message."
      );
      await loadAll();
    } finally {
      setTestBusy(false);
    }
  };

  const handleLogoutWa = async () => {
    if (!window.confirm("Reset WhatsApp session on Render #2 and generate a fresh QR?")) return;
    await fetch(`${API_BASE}/api/whatsapp/logout`, {
      method: "POST",
      headers: authHeaders(),
    });
    await loadAll();
  };

  const isConnected = agent?.reachable && agent?.status === "connected";

  return (
    <div className="w-full min-w-0 space-y-4 sm:space-y-6">
      {backendError && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm text-amber-900 break-words">
          <strong>Backend not connected:</strong> {backendError}
        </div>
      )}

      {/* Top Status Strip */}
      <div className="grid gap-3 sm:gap-4 md:grid-cols-3">
        <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm">
          <div className="flex items-start justify-between gap-2.5">
            <div className="min-w-0 flex-1">
              <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-wide text-slate-500">
                WhatsApp Agent (Render #2)
              </p>
              <div className="mt-2 flex items-center gap-2">
                {isConnected ? (
                  <Wifi className="h-5 w-5 text-emerald-600 shrink-0" />
                ) : (
                  <WifiOff className="h-5 w-5 text-rose-500 shrink-0" />
                )}
                <span className="text-base sm:text-lg font-bold text-[#06214c] capitalize truncate">
                  {agent?.status || (loading ? "Checking..." : "Offline")}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500 break-words">
                Engine: <span className="font-semibold">{agent?.engine || "—"}</span>
                {agent?.phoneNumber ? ` • +${agent.phoneNumber}` : ""}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void loadAll()}
              className="shrink-0 rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 cursor-pointer"
              title="Refresh"
              aria-label="Refresh agent status"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void handleOpenQr()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#06214c] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0b326e] cursor-pointer"
            >
              <QrCode className="h-3.5 w-3.5" /> Pair QR
            </button>
            <button
              type="button"
              onClick={() => void handleLogoutWa()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" /> Reset Session
            </button>
          </div>
        </div>

        <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-wide text-slate-500">
              Anti-Ban Safety Queue
            </p>
            <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0" />
          </div>
          <div className="mt-2.5 grid grid-cols-3 gap-1.5 sm:gap-2 text-center">
            <div className="min-w-0 rounded-lg bg-slate-50 p-2">
              <div className="text-base sm:text-lg font-bold text-[#06214c]">{agent?.queueSize ?? 0}</div>
              <div className="text-[10.5px] sm:text-[11px] text-slate-500">Queued</div>
            </div>
            <div className="min-w-0 rounded-lg bg-slate-50 p-2">
              <div className="text-base sm:text-lg font-bold text-[#06214c]">
                {agent?.sentLastHour ?? 0}
                <span className="text-[11px] sm:text-xs font-normal text-slate-400">/{agent?.maxPerHour ?? 40}</span>
              </div>
              <div className="text-[10.5px] sm:text-[11px] text-slate-500">This Hour</div>
            </div>
            <div className="min-w-0 rounded-lg bg-slate-50 p-2">
              <div className="text-base sm:text-lg font-bold text-[#06214c]">
                {agent?.sentToday ?? 0}
                <span className="text-[11px] sm:text-xs font-normal text-slate-400">/{agent?.maxPerDay ?? 200}</span>
              </div>
              <div className="text-[10.5px] sm:text-[11px] text-slate-500">Today</div>
            </div>
          </div>
          <p className="mt-3 text-[11px] text-slate-500 leading-relaxed">
            Jittered delay + typing presence + per-caller cooldown active.
          </p>
        </div>

        <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-wide text-slate-500">
              CRM Missed-Call Alerts
            </p>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#fef7dc] px-2.5 py-0.5 text-xs font-bold text-[#06214c] shrink-0">
              <Bell className="h-3.5 w-3.5 text-[#c89100]" />
              {unreadCount} unread
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-[#06214c]">
            {calls.filter((c) => c.needsCallback && !c.callbackDone).length}
          </p>
          <p className="text-xs text-slate-500">Pending missed-call callbacks</p>
          <button
            type="button"
            onClick={() => void handleReadAllNotifications()}
            disabled={unreadCount === 0}
            className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
          >
            <CheckCheck className="h-3.5 w-3.5" /> Mark All Read
          </button>
        </div>
      </div>

      {/* Dev Call Simulator + Manual Test Message */}
      <div className="grid gap-3 sm:gap-4 lg:grid-cols-2">
        <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm">
          <h3 className="flex items-center gap-2 text-sm font-bold text-[#06214c]">
            <PhoneCall className="h-4 w-4 text-[#f5b700] shrink-0" />
            MacroDroid Call Simulator
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Test the full missed/answered workflow before wiring your Android phone.
          </p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <input
              type="text"
              value={simPhone}
              onChange={(e) => setSimPhone(e.target.value)}
              placeholder="Caller phone (e.g. 9876543210)"
              className="w-full min-w-0 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#06214c]"
            />
            <input
              type="text"
              value={simName}
              onChange={(e) => setSimName(e.target.value)}
              placeholder="Caller name (optional)"
              className="w-full min-w-0 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#06214c]"
            />
          </div>
          <div className="mt-3 grid grid-cols-1 sm:flex sm:flex-wrap gap-2">
            <button
              type="button"
              disabled={simBusy}
              onClick={() => void handleSimulateCall("MISSED")}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
            >
              {simBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <PhoneMissed className="h-3.5 w-3.5" />}
              Simulate Missed Call
            </button>
            <button
              type="button"
              disabled={simBusy}
              onClick={() => void handleSimulateCall("ANSWERED")}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
            >
              {simBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <PhoneIncoming className="h-3.5 w-3.5" />}
              Simulate Answered Call
            </button>
          </div>
          {simFeedback && (
            <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700 break-words">
              {simFeedback}
            </p>
          )}
        </div>

        <form
          onSubmit={(e) => void handleSendTest(e)}
          className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm"
        >
          <h3 className="flex items-center gap-2 text-sm font-bold text-[#06214c]">
            <MessageCircle className="h-4 w-4 text-emerald-600 shrink-0" />
            Send Test WhatsApp Message
          </h3>
          <div className="mt-3 space-y-2">
            <input
              type="text"
              value={testTo}
              onChange={(e) => setTestTo(e.target.value)}
              placeholder="Recipient number (e.g. 919876543210)"
              className="w-full min-w-0 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#06214c]"
            />
            <textarea
              rows={2}
              value={testMsg}
              onChange={(e) => setTestMsg(e.target.value)}
              className="w-full min-w-0 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#06214c]"
            />
          </div>
          <button
            type="submit"
            disabled={testBusy || !testTo.trim()}
            className="mt-2 w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#06214c] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0b326e] disabled:opacity-50 cursor-pointer"
          >
            {testBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
            Queue Message
          </button>
        </form>
      </div>

      {/* Call Logs & Missed Call Queue */}
      <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2.5 sm:gap-3">
          <h3 className="text-sm font-bold text-[#06214c]">
            Call Logs & Callback Queue
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {(["all", "pending", "missed", "answered"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setCallFilter(tab)}
                className={`rounded-full px-2.5 sm:px-3 py-1 text-[11px] sm:text-xs font-semibold capitalize cursor-pointer ${
                  callFilter === tab
                    ? "bg-[#06214c] text-[#f5b700]"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {tab === "pending" ? "Needs Callback" : tab}
              </button>
            ))}
          </div>
        </div>

        {/* Mobile Stacked Cards */}
        <div className="mt-3 space-y-2.5 sm:hidden">
          {filteredCalls.length === 0 ? (
            <p className="py-5 text-center text-xs text-slate-400">
              No calls recorded yet. Use the simulator above or trigger MacroDroid.
            </p>
          ) : (
            filteredCalls.map((call) => (
              <div
                key={call.id}
                className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold text-[#06214c] truncate">
                      {call.callerName || "Unknown Caller"}
                    </div>
                    <div className="text-[11px] text-slate-500">+{call.callerPhone}</div>
                  </div>
                  <span
                    className={`shrink-0 inline-flex rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${
                      call.status === "ANSWERED"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-rose-50 text-rose-700"
                    }`}
                  >
                    {call.status}
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                  <span>{call.source}</span>
                  <span>{new Date(call.occurredAt).toLocaleString("en-IN")}</span>
                </div>
                {call.needsCallback && (
                  <div className="pt-1">
                    {call.callbackDone ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Called Back
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void handleMarkCallback(call.id, true)}
                        className="w-full rounded-lg bg-[#fef7dc] px-3 py-1.5 text-[11px] font-bold text-[#06214c] hover:bg-[#f5b700]/40 cursor-pointer"
                      >
                        Mark Called Back
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        {/* Desktop & Tablet Table */}
        <div className="mt-4 hidden sm:block min-w-0 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-3 font-semibold">Caller</th>
                <th className="py-2 pr-3 font-semibold">Status</th>
                <th className="py-2 pr-3 font-semibold">Source</th>
                <th className="py-2 pr-3 font-semibold">Time</th>
                <th className="py-2 text-right font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCalls.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-slate-400">
                    No calls recorded yet. Use the simulator above or trigger MacroDroid.
                  </td>
                </tr>
              ) : (
                filteredCalls.map((call) => (
                  <tr key={call.id}>
                    <td className="py-2.5 pr-3">
                      <div className="font-semibold text-[#06214c]">
                        {call.callerName || "Unknown Caller"}
                      </div>
                      <div className="text-[11px] text-slate-500">+{call.callerPhone}</div>
                    </td>
                    <td className="py-2.5 pr-3">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          call.status === "ANSWERED"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        {call.status}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 text-slate-600">{call.source}</td>
                    <td className="py-2.5 pr-3 text-slate-500">
                      {new Date(call.occurredAt).toLocaleString("en-IN")}
                    </td>
                    <td className="py-2.5 text-right">
                      {call.needsCallback ? (
                        call.callbackDone ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Called Back
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void handleMarkCallback(call.id, true)}
                            className="rounded-lg bg-[#fef7dc] px-2.5 py-1 text-[11px] font-bold text-[#06214c] hover:bg-[#f5b700]/40 cursor-pointer"
                          >
                            Mark Called Back
                          </button>
                        )
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* WhatsApp Dispatch Logs & Recent Notifications */}
      <div className="grid gap-3 sm:gap-4 lg:grid-cols-2">
        <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm">
          <h3 className="text-sm font-bold text-[#06214c]">WhatsApp Dispatch Logs</h3>
          <div className="mt-3 max-h-80 space-y-2 overflow-y-auto pr-1">
            {messages.length === 0 ? (
              <p className="py-4 text-center text-xs text-slate-400">
                No WhatsApp messages logged yet.
              </p>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#06214c] truncate">+{m.toPhone}</span>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        m.status === "QUEUED" || m.status === "SENT"
                          ? "bg-emerald-100 text-emerald-800"
                          : m.status.startsWith("SKIPPED")
                            ? "bg-amber-100 text-amber-800"
                            : "bg-rose-100 text-rose-800"
                      }`}
                    >
                      {m.status}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[10px] font-medium text-slate-500">
                    {m.category} • {new Date(m.createdAt).toLocaleTimeString("en-IN")}
                  </div>
                  <p className="mt-1 line-clamp-2 text-slate-700 break-words">{m.body}</p>
                  {m.errorMessage && (
                    <p className="mt-1 text-[10px] text-rose-600 break-words">{m.errorMessage}</p>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm">
          <h3 className="text-sm font-bold text-[#06214c]">Recent CRM Notifications</h3>
          <div className="mt-3 max-h-80 space-y-2 overflow-y-auto pr-1">
            {notifications.length === 0 ? (
              <p className="py-4 text-center text-xs text-slate-400">
                No notifications yet.
              </p>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className={`rounded-xl border p-3 text-xs ${
                    n.read
                      ? "border-slate-100 bg-white"
                      : "border-[#f5b700]/70 bg-[#fef7dc]/50"
                  }`}
                >
                  <div className="font-bold text-[#06214c] break-words">{n.title}</div>
                  <p className="mt-0.5 text-slate-600 break-words">{n.message}</p>
                  <div className="mt-1 text-[10px] text-slate-400">
                    {new Date(n.createdAt).toLocaleString("en-IN")}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* QR Pairing Modal */}
      {qrOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#06214c]">
                Pair WhatsApp Agent
              </h3>
              <button
                type="button"
                onClick={() => setQrOpen(false)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 flex min-h-[240px] flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-4">
              {qrLoading ? (
                <Loader2 className="h-8 w-8 animate-spin text-[#06214c]" />
              ) : qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt="WhatsApp pairing QR code"
                  className="h-56 w-56 rounded-lg border border-slate-200 bg-white"
                />
              ) : (
                <QrCode className="h-12 w-12 text-slate-300" />
              )}
              <p className="mt-3 text-xs text-slate-600">{qrStatus}</p>
            </div>
            <button
              type="button"
              onClick={() => void handleOpenQr()}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#06214c] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0b326e]"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Refresh QR
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
