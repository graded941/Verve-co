// Verve&Co Google Workspace client module (Google Calendar, Gmail, templates, follow-ups & lead sync)
// Client-side OAuth access token is cached strictly in memory (never web storage).

import { initializeApp } from "https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from "https://www.gstatic.com/firebasejs/11.4.0/firebase-auth.js";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from "https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js";

export const SCOPES = [
  "https://www.googleapis.com/auth/calendar",
  "https://www.googleapis.com/auth/calendar.acls",
  "https://www.googleapis.com/auth/calendar.acls.readonly",
  "https://www.googleapis.com/auth/calendar.app.created",
  "https://www.googleapis.com/auth/calendar.calendarlist",
  "https://www.googleapis.com/auth/calendar.calendarlist.readonly",
  "https://www.googleapis.com/auth/calendar.calendars",
  "https://www.googleapis.com/auth/calendar.calendars.readonly",
  "https://www.googleapis.com/auth/calendar.events",
  "https://www.googleapis.com/auth/calendar.events.freebusy",
  "https://www.googleapis.com/auth/calendar.events.owned",
  "https://www.googleapis.com/auth/calendar.events.owned.readonly",
  "https://www.googleapis.com/auth/calendar.events.public.readonly",
  "https://www.googleapis.com/auth/calendar.events.readonly",
  "https://www.googleapis.com/auth/calendar.freebusy",
  "https://www.googleapis.com/auth/calendar.readonly",
  "https://www.googleapis.com/auth/calendar.settings.readonly",
  "https://mail.google.com/",
  "https://www.googleapis.com/auth/gmail.addons.current.action.compose",
  "https://www.googleapis.com/auth/gmail.addons.current.message.action",
  "https://www.googleapis.com/auth/gmail.addons.current.message.metadata",
  "https://www.googleapis.com/auth/gmail.addons.current.message.readonly",
  "https://www.googleapis.com/auth/gmail.compose",
  "https://www.googleapis.com/auth/gmail.insert",
  "https://www.googleapis.com/auth/gmail.labels",
  "https://www.googleapis.com/auth/gmail.metadata",
  "https://www.googleapis.com/auth/gmail.modify",
  "https://www.googleapis.com/auth/gmail.readonly",
  "https://www.googleapis.com/auth/gmail.send",
  "https://www.googleapis.com/auth/gmail.settings.basic",
  "https://www.googleapis.com/auth/gmail.settings.sharing",
];

const PRIMARY_FOUNDER_EMAIL = "verve.n.co.ke@gmail.com";
const CALENDAR_API = "https://www.googleapis.com/calendar/v3";
const GMAIL_API = "https://gmail.googleapis.com/gmail/v1/users/me";

const EMAIL_TEMPLATES = {
  scoping: {
    subject: "Re: Verve&Co project inquiry — quick scoping questions",
    body: [
      "Hi,",
      "",
      "Thank you for reaching out to Verve&Co. To prepare an accurate scope and tailored KES quote (confirmed before booking), could you share:",
      "1. What you want customers to do first (visit, call, WhatsApp, or book).",
      "2. Any existing logo, domain name, photos, or social accounts you already own.",
      "3. Your ideal timeline or campaign date.",
      "",
      "Reply here whenever ready—or request a 30-minute call slot on our contact page.",
      "",
      "Warm regards,",
      "Verve&Co · Nakuru, Kenya",
    ].join("\n"),
  },
  quote: {
    subject: "Verve&Co — written scope & KES quote confirmation",
    body: [
      "Hi,",
      "",
      "Thank you for discussing your project with us. Below is the proposed scope for confirmation before booking:",
      "- Package / work area: [Launch Pack / Monthly support / Scoping Blueprint]",
      "- Key deliverables: [list agreed outputs and revision limits]",
      "- Quoted amount (KES): [confirm current rate before sending]",
      "- Timeline & payment schedule: [confirm in writing before work starts]",
      "",
      "You keep full ownership of your domain, code, brand files, and business data upon handover. Please reply to confirm if you would like to proceed.",
      "",
      "Warm regards,",
      "Verve&Co · Nakuru, Kenya",
    ].join("\n"),
  },
  meeting: {
    subject: "Verve&Co discovery call — confirmed time",
    body: [
      "Hi,",
      "",
      "Your 30-minute discovery call with Verve&Co is confirmed:",
      "- Date: [YYYY-MM-DD]",
      "- Time: [HH:MM EAT]",
      "- Format: [Google Meet link / Phone / Nakuru CBD]",
      "",
      "If you need to adjust the time, simply reply to this email before the call.",
      "",
      "Warm regards,",
      "Verve&Co · Nakuru, Kenya",
    ].join("\n"),
  },
  followup: {
    subject: "Checking in — Verve&Co project notes",
    body: [
      "Hi,",
      "",
      "Following up on our recent message regarding your project. Let us know if you have any questions about scope, timeline, or next steps—we are happy to adjust the starting point to match what your business needs right now.",
      "",
      "Warm regards,",
      "Verve&Co · Nakuru, Kenya",
    ].join("\n"),
  },
  handover: {
    subject: "Verve&Co — final deliverables & handover checklist",
    body: [
      "Hi,",
      "",
      "Thank you for working with Verve&Co. Your final approved deliverables are ready for handover:",
      "- Brand / design files: [link or format]",
      "- Website / domain access: [confirm direct client ownership]",
      "- Video / photo exports: [link or format]",
      "",
      "Please confirm you have received and can open everything cleanly. Wishing your business strong momentum ahead.",
      "",
      "Warm regards,",
      "Verve&Co · Nakuru, Kenya",
    ].join("\n"),
  },
};

let app = null;
let auth = null;
let db = null;
let provider = null;
let initPromise = null;

// Strictly in-memory OAuth access token cache.
let isSigningIn = false;
let cachedAccessToken = null;

// UI State
let currentUser = null;
let isFounderAdmin = false;
let activeTab = "calendar";
let calendars = [];
let selectedCalendarId = "primary";
let eventsCache = [];
let editingEventId = null;
let linkedInquiryId = "";
let linkedBookingId = "";

let activeLabel = "INBOX";
let gmailSearchQuery = "";
let messagesCache = [];
let activeMessage = null;
let lastCreatedMeetingDraft = null;

function byId(id) {
  return document.getElementById(id);
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function setBanner(id, message, tone = "") {
  const node = byId(id);
  if (!node) return;
  node.textContent = message;
  node.hidden = !message;
  if (tone) node.setAttribute("data-tone", tone);
  else node.removeAttribute("data-tone");
}

function toLocalDateInputValue(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function getFollowUpState(dateStr, status) {
  if (!dateStr || status === "done") return "";
  const today = toLocalDateInputValue(new Date());
  if (dateStr < today) return "overdue";
  if (dateStr === today) return "due";
  return "upcoming";
}

function clearTokenAndRequireAuth(message) {
  cachedAccessToken = null;
  currentUser = null;
  isFounderAdmin = false;
  renderAuthGate(false, true, message || "Your Google session expired. Sign in again to continue.");
}

async function ensureFirebaseAuth() {
  if (initPromise) return initPromise;
  initPromise = (async () => {
    const res = await fetch("/firebase-applet-config.json", { cache: "no-store" });
    if (!res.ok) {
      throw new Error("Workspace configuration could not be loaded.");
    }
    const cfg = await res.json();
    app = initializeApp(cfg);
    auth = getAuth(app);
    db = cfg.firestoreDatabaseId ? getFirestore(app, cfg.firestoreDatabaseId) : null;
    provider = new GoogleAuthProvider();
    for (const scope of SCOPES) {
      provider.addScope(scope);
    }
    return { app, auth, db, provider };
  })();
  return initPromise;
}

async function checkIsAdmin(user) {
  if (!user || !user.emailVerified || !db) return false;
  if (user.email === PRIMARY_FOUNDER_EMAIL) return true;
  try {
    const snap = await getDoc(doc(db, "admins", user.uid));
    return snap.exists() && snap.data()?.role === "admin";
  } catch {
    return false;
  }
}

async function apiRequest(url, options = {}) {
  if (!cachedAccessToken) {
    clearTokenAndRequireAuth("Please sign in with Google to access Calendar and Gmail.");
    throw new Error("Missing access token");
  }
  const headers = new Headers(options.headers || {});
  headers.set("Authorization", `Bearer ${cachedAccessToken}`);
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(url, { ...options, headers });
  if (res.status === 401) {
    clearTokenAndRequireAuth("Your Google access expired. Please sign in again.");
    throw new Error("Unauthorized (401)");
  }
  if (res.status === 204) return null;

  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  if (!res.ok) {
    const detail = data?.error?.message || `Request failed (${res.status})`;
    throw new Error(detail);
  }
  return data;
}

function askConfirmation({ title, message, confirmLabel = "Confirm", tone = "default" }) {
  const dialog = byId("confirm-dialog");
  const titleEl = byId("confirm-dialog-title");
  const msgEl = byId("confirm-dialog-message");
  const confirmBtn = byId("confirm-dialog-ok");
  const cancelBtn = byId("confirm-dialog-cancel");

  if (!dialog || typeof dialog.showModal !== "function") {
    return Promise.resolve(false);
  }

  titleEl.textContent = title;
  msgEl.textContent = message;
  confirmBtn.textContent = confirmLabel;
  confirmBtn.setAttribute("data-tone", tone);

  return new Promise((resolve) => {
    const cleanup = (result) => {
      confirmBtn.removeEventListener("click", onConfirm);
      cancelBtn.removeEventListener("click", onCancel);
      dialog.removeEventListener("cancel", onCancelEvent);
      if (dialog.open) dialog.close();
      resolve(result);
    };
    const onConfirm = () => cleanup(true);
    const onCancel = () => cleanup(false);
    const onCancelEvent = (ev) => {
      ev.preventDefault();
      cleanup(false);
    };
    confirmBtn.addEventListener("click", onConfirm);
    cancelBtn.addEventListener("click", onCancel);
    dialog.addEventListener("cancel", onCancelEvent);
    dialog.showModal();
  });
}

// ------------------------------------------------------------------
// Auth Gate Rendering
// ------------------------------------------------------------------
function renderAuthGate(isChecking, needsAuth, notice = "") {
  const checkingView = byId("ws-checking");
  const signedOutView = byId("ws-signed-out");
  const appView = byId("ws-authenticated");
  const userEmailEl = byId("ws-user-email");

  if (checkingView) checkingView.hidden = !isChecking;
  if (signedOutView) signedOutView.hidden = isChecking || !needsAuth;
  if (appView) appView.hidden = isChecking || needsAuth;

  setBanner("ws-auth-notice", notice, notice ? "error" : "");

  if (userEmailEl) {
    userEmailEl.textContent = currentUser?.email || "";
  }
}

async function handleGoogleSignIn() {
  const btn = byId("ws-signin-btn");
  if (btn) btn.disabled = true;
  setBanner("ws-auth-notice", "");
  try {
    isSigningIn = true;
    const { auth: fbAuth, provider: fbProvider } = await ensureFirebaseAuth();
    const result = await signInWithPopup(fbAuth, fbProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error("Could not obtain Google access token. Please try signing in again.");
    }
    cachedAccessToken = credential.accessToken;
    currentUser = result.user;
    isFounderAdmin = await checkIsAdmin(result.user);
    renderAuthGate(false, false);
    applyUrlPresets();
    await Promise.all([loadCalendarsAndEvents(), loadGmailMessages(), loadFollowUps()]);
  } catch (err) {
    cachedAccessToken = null;
    const msg =
      err?.code === "auth/popup-closed-by-user"
        ? "Sign-in was cancelled. Select Sign in with Google whenever you are ready."
        : "Sign-in could not be completed. Allow pop-ups and try again.";
    renderAuthGate(false, true, msg);
  } finally {
    isSigningIn = false;
    if (btn) btn.disabled = false;
  }
}

async function handleGoogleSignOut() {
  if (!auth) return;
  try {
    await signOut(auth);
  } finally {
    cachedAccessToken = null;
    currentUser = null;
    isFounderAdmin = false;
    calendars = [];
    eventsCache = [];
    messagesCache = [];
    activeMessage = null;
    linkedInquiryId = "";
    linkedBookingId = "";
    lastCreatedMeetingDraft = null;
    const postBanner = byId("cal-post-create-banner");
    if (postBanner) postBanner.hidden = true;
    byId("cal-events-list")?.replaceChildren();
    byId("gmail-list")?.replaceChildren();
    byId("fu-list")?.replaceChildren();
    renderEmptyReader();
    renderAuthGate(false, true, "Signed out. Your Google access token has been cleared.");
  }
}

// ------------------------------------------------------------------
// Tabs & URL Prefill Handoff
// ------------------------------------------------------------------
function switchTab(tab) {
  activeTab = tab === "gmail" ? "gmail" : "calendar";
  const calTab = byId("tab-calendar");
  const gmailTab = byId("tab-gmail");
  const calPanel = byId("panel-calendar");
  const gmailPanel = byId("panel-gmail");

  const isCal = activeTab === "calendar";
  calTab?.setAttribute("aria-selected", String(isCal));
  gmailTab?.setAttribute("aria-selected", String(!isCal));
  if (calPanel) calPanel.hidden = !isCal;
  if (gmailPanel) gmailPanel.hidden = isCal;
}

function applyUrlPresets() {
  const params = new URLSearchParams(window.location.search);
  const tab = params.get("tab");
  if (tab === "gmail" || tab === "calendar") {
    switchTab(tab);
  }

  linkedInquiryId = params.get("inquiryId") || "";
  linkedBookingId = params.get("bookingId") || "";

  const title = params.get("title");
  const attendee = params.get("attendee");
  const notes = params.get("notes");
  const date = params.get("date");
  const time = params.get("time");
  const location = params.get("location");
  const to = params.get("to");
  const subject = params.get("subject");
  const body = params.get("body");

  if (title && byId("event-title")) byId("event-title").value = title;
  if (attendee && byId("event-attendee")) byId("event-attendee").value = attendee;
  if (date && /^\d{4}-\d{2}-\d{2}$/.test(date) && byId("event-date")) byId("event-date").value = date;
  if (time && /^\d{2}:\d{2}$/.test(time) && byId("event-time")) byId("event-time").value = time;
  if (location && byId("event-location")) byId("event-location").value = location;
  if (notes && byId("event-desc")) byId("event-desc").value = notes;

  if (to || subject || body) {
    switchTab("gmail");
    if (to && byId("compose-to")) byId("compose-to").value = to;
    if (subject && byId("compose-subject")) byId("compose-subject").value = subject;
    if (body && byId("compose-body")) byId("compose-body").value = body;
    byId("gmail-compose-details")?.setAttribute("open", "");
  }
}

// ------------------------------------------------------------------
// Google Calendar
// ------------------------------------------------------------------
function formatEventTime(ev) {
  const startRaw = ev.start?.dateTime || ev.start?.date;
  const endRaw = ev.end?.dateTime || ev.end?.date;
  if (!startRaw) return "Unscheduled";
  if (ev.start?.date && !ev.start?.dateTime) {
    return `${startRaw} (All day)`;
  }
  try {
    const start = new Date(startRaw);
    const end = endRaw ? new Date(endRaw) : null;
    const datePart = new Intl.DateTimeFormat("en-KE", {
      weekday: "short",
      month: "short",
      day: "numeric",
    }).format(start);
    const timeFmt = new Intl.DateTimeFormat("en-KE", {
      hour: "2-digit",
      minute: "2-digit",
    });
    return end ? `${datePart} · ${timeFmt.format(start)}–${timeFmt.format(end)}` : `${datePart} · ${timeFmt.format(start)}`;
  } catch {
    return startRaw;
  }
}

async function loadCalendarsAndEvents() {
  const selectEl = byId("cal-select");
  setBanner("cal-status", "Loading your calendars and upcoming meetings…");
  try {
    const calData = await apiRequest(`${CALENDAR_API}/users/me/calendarList`);
    calendars = (calData?.items || []).filter((c) => c.accessRole !== "freeBusyReader");
    if (selectEl) {
      selectEl.replaceChildren();
      for (const cal of calendars) {
        const opt = el("option", "", cal.summary + (cal.primary ? " (Primary)" : ""));
        opt.value = cal.id;
        if (cal.id === selectedCalendarId || (selectedCalendarId === "primary" && cal.primary)) {
          opt.selected = true;
          selectedCalendarId = cal.id;
        }
        selectEl.appendChild(opt);
      }
      if (!calendars.length) {
        const opt = el("option", "", "Primary calendar");
        opt.value = "primary";
        selectEl.appendChild(opt);
        selectedCalendarId = "primary";
      }
    }
    await loadCalendarEvents();
  } catch (err) {
    if (!String(err?.message).includes("401")) {
      setBanner("cal-status", `Could not load Google Calendar: ${err.message}`, "error");
    }
  }
}

async function loadCalendarEvents() {
  const listEl = byId("cal-events-list");
  if (!listEl) return;
  listEl.replaceChildren(el("p", "ws-empty", "Loading upcoming meetings…"));

  const nowIso = new Date().toISOString();
  const calId = encodeURIComponent(selectedCalendarId || "primary");
  try {
    const data = await apiRequest(
      `${CALENDAR_API}/calendars/${calId}/events?timeMin=${encodeURIComponent(nowIso)}&singleEvents=true&orderBy=startTime&maxResults=25`
    );
    eventsCache = data?.items || [];
    listEl.replaceChildren();
    if (!eventsCache.length) {
      listEl.appendChild(
        el("p", "ws-empty", "No upcoming meetings on this calendar yet. Use the form beside this list to schedule one.")
      );
      setBanner("cal-status", "Calendar synced (0 upcoming meetings).");
      return;
    }

    for (const ev of eventsCache) {
      listEl.appendChild(renderEventCard(ev));
    }
    setBanner(
      "cal-status",
      `Showing ${eventsCache.length} upcoming ${eventsCache.length === 1 ? "meeting" : "meetings"}.`
    );
  } catch (err) {
    listEl.replaceChildren();
    if (!String(err?.message).includes("401")) {
      setBanner("cal-status", `Could not load events: ${err.message}`, "error");
    }
  }
}

function renderEventCard(ev) {
  const card = el("article", "ws-item-card");
  const head = el("div", "ws-item-head");
  const info = el("div");
  info.appendChild(el("h4", "ws-item-title", ev.summary || "(No title)"));
  info.appendChild(el("p", "ws-item-meta", formatEventTime(ev)));
  head.appendChild(info);
  card.appendChild(head);

  if (ev.location) {
    card.appendChild(el("p", "ws-item-detail", `Location: ${ev.location}`));
  }
  if (ev.attendees?.length) {
    const list = ev.attendees.map((a) => a.email).filter(Boolean).join(", ");
    if (list) card.appendChild(el("p", "ws-item-detail", `Attendees: ${list}`));
  }
  if (ev.description) {
    card.appendChild(el("p", "ws-item-desc", ev.description));
  }

  const actions = el("div", "ws-item-actions");
  if (ev.hangoutLink && /^https:\/\//.test(ev.hangoutLink)) {
    const meetLink = el("a", "button button--ghost button--sm", "Open Meet");
    meetLink.href = ev.hangoutLink;
    meetLink.target = "_blank";
    meetLink.rel = "noopener noreferrer";
    actions.appendChild(meetLink);
  }
  if (ev.htmlLink && /^https:\/\//.test(ev.htmlLink)) {
    const openLink = el("a", "button button--ghost button--sm", "View in Calendar");
    openLink.href = ev.htmlLink;
    openLink.target = "_blank";
    openLink.rel = "noopener noreferrer";
    actions.appendChild(openLink);
  }

  const editBtn = el("button", "button button--ghost button--sm", "Edit");
  editBtn.type = "button";
  editBtn.addEventListener("click", () => populateEventForm(ev));

  const deleteBtn = el("button", "button button--ghost button--sm", "Delete");
  deleteBtn.type = "button";
  deleteBtn.addEventListener("click", () => handleDeleteEvent(ev));

  actions.append(editBtn, deleteBtn);
  card.appendChild(actions);
  return card;
}

function populateEventForm(ev) {
  editingEventId = ev.id;
  byId("event-form-title").textContent = "Edit meeting";
  byId("event-submit-btn").textContent = "Save changes";
  byId("event-cancel-edit").hidden = false;
  byId("event-title").value = ev.summary || "";
  byId("event-location").value = ev.location || "";
  byId("event-attendee").value = (ev.attendees || []).map((a) => a.email).filter(Boolean).join(", ");
  byId("event-desc").value = ev.description || "";
  if (ev.start?.dateTime) {
    const start = new Date(ev.start.dateTime);
    byId("event-date").value = toLocalDateInputValue(start);
    const pad = (n) => String(n).padStart(2, "0");
    byId("event-time").value = `${pad(start.getHours())}:${pad(start.getMinutes())}`;
    if (ev.end?.dateTime) {
      const mins = Math.round((new Date(ev.end.dateTime) - start) / 60000);
      const dur = byId("event-duration");
      if ([30, 45, 60, 90].includes(mins)) dur.value = String(mins);
    }
  }
  byId("event-title").focus();
}

function resetEventForm() {
  editingEventId = null;
  byId("event-form-title").textContent = "Schedule a meeting";
  byId("event-submit-btn").textContent = "Schedule meeting";
  byId("event-cancel-edit").hidden = true;
  byId("event-form").reset();
  const tomorrow = new Date(Date.now() + 86400000);
  byId("event-date").value = toLocalDateInputValue(tomorrow);
  byId("event-time").value = "10:00";
  byId("event-duration").value = "30";
}

async function handleCheckAvailability() {
  const dateVal = byId("event-date")?.value;
  const box = byId("cal-availability-box");
  if (!dateVal || !box) return;

  const dayStart = new Date(`${dateVal}T00:00:00`);
  const dayEnd = new Date(`${dateVal}T23:59:59`);
  box.textContent = "Checking busy slots…";
  box.hidden = false;

  try {
    const data = await apiRequest(`${CALENDAR_API}/freeBusy`, {
      method: "POST",
      body: JSON.stringify({
        timeMin: dayStart.toISOString(),
        timeMax: dayEnd.toISOString(),
        items: [{ id: selectedCalendarId || "primary" }],
      }),
    });
    const busy = data?.calendars?.[selectedCalendarId || "primary"]?.busy || [];
    if (!busy.length) {
      box.textContent = `No busy events found on ${dateVal}. The day looks open.`;
      return;
    }
    const fmt = new Intl.DateTimeFormat("en-KE", { hour: "2-digit", minute: "2-digit" });
    const ranges = busy
      .map((slot) => `${fmt.format(new Date(slot.start))}–${fmt.format(new Date(slot.end))}`)
      .join(", ");
    box.textContent = `Busy on ${dateVal}: ${ranges}.`;
  } catch (err) {
    box.textContent = `Could not check availability: ${err.message}`;
  }
}

async function syncCalendarEventToLead(createdEventId) {
  if (!createdEventId || !db || !isFounderAdmin) return "";
  const syncedParts = [];
  if (linkedInquiryId) {
    try {
      await updateDoc(doc(db, "inquiries", linkedInquiryId), {
        calendarEventId: String(createdEventId).slice(0, 200),
        updatedAt: serverTimestamp(),
      });
      syncedParts.push("inquiry");
      linkedInquiryId = "";
    } catch {
      // Keep event scheduled even if lead link failed.
    }
  }
  if (linkedBookingId) {
    try {
      await updateDoc(doc(db, "bookingRequests", linkedBookingId), {
        status: "confirmed",
        calendarEventId: String(createdEventId).slice(0, 200),
        updatedAt: serverTimestamp(),
      });
      syncedParts.push("call request");
      linkedBookingId = "";
    } catch {
      // Keep event scheduled even if booking link failed.
    }
  }
  return syncedParts.length ? ` Synced with ${syncedParts.join(" & ")}.` : "";
}

async function handleEventSubmit(ev) {
  ev.preventDefault();
  const title = byId("event-title").value.trim();
  const dateVal = byId("event-date").value;
  const timeVal = byId("event-time").value;
  const durationMins = Number(byId("event-duration").value) || 30;
  const location = byId("event-location").value.trim();
  const attendeeRaw = byId("event-attendee").value.trim();
  const description = byId("event-desc").value.trim();
  const addMeet = Boolean(byId("event-meet").checked);

  if (!title || !dateVal || !timeVal) {
    setBanner("cal-status", "Please enter a meeting title, date, and start time.", "error");
    return;
  }

  const start = new Date(`${dateVal}T${timeVal}:00`);
  if (Number.isNaN(start.getTime())) {
    setBanner("cal-status", "Please choose a valid date and time.", "error");
    return;
  }
  const end = new Date(start.getTime() + durationMins * 60000);
  const attendees = attendeeRaw
    ? attendeeRaw
        .split(",")
        .map((s) => s.trim())
        .filter((s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s))
        .map((email) => ({ email }))
    : [];

  if (attendeeRaw && !attendees.length) {
    setBanner("cal-status", "Enter a valid attendee email address (or leave it blank).", "error");
    return;
  }

  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "Africa/Nairobi";
  const payload = {
    summary: title,
    location: location || undefined,
    description: description || undefined,
    start: { dateTime: start.toISOString(), timeZone },
    end: { dateTime: end.toISOString(), timeZone },
    attendees: attendees.length ? attendees : undefined,
  };

  if (addMeet && !editingEventId) {
    payload.conferenceData = {
      createRequest: {
        requestId: `verve-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        conferenceSolutionKey: { type: "hangoutsMeet" },
      },
    };
  }

  const inviteNote = attendees.length
    ? ` Invitations will be emailed to ${attendees.map((a) => a.email).join(", ")}.`
    : "";
  const ok = await askConfirmation({
    title: editingEventId ? "Update this calendar meeting?" : "Schedule this calendar meeting?",
    message: `"${title}" on ${dateVal} at ${timeVal} (${durationMins} min).${inviteNote}`,
    confirmLabel: editingEventId ? "Update meeting" : "Create meeting",
  });
  if (!ok) return;

  const submitBtn = byId("event-submit-btn");
  submitBtn.disabled = true;
  const calId = encodeURIComponent(selectedCalendarId || "primary");
  const sendUpdates = attendees.length ? "all" : "none";
  const confParam = addMeet && !editingEventId ? "&conferenceDataVersion=1" : "";

  try {
    if (editingEventId) {
      await apiRequest(
        `${CALENDAR_API}/calendars/${calId}/events/${encodeURIComponent(editingEventId)}?sendUpdates=${sendUpdates}`,
        { method: "PATCH", body: JSON.stringify(payload) }
      );
      setBanner("cal-status", `Updated "${title}".`);
    } else {
      const created = await apiRequest(
        `${CALENDAR_API}/calendars/${calId}/events?sendUpdates=${sendUpdates}${confParam}`,
        { method: "POST", body: JSON.stringify(payload) }
      );
      const syncMsg = await syncCalendarEventToLead(created?.id);
      setBanner("cal-status", `Scheduled "${title}" on ${dateVal} at ${timeVal}.${syncMsg}`);

      if (attendees.length) {
        const meetUrl = created?.hangoutLink && /^https:\/\//.test(created.hangoutLink) ? created.hangoutLink : "";
        const formatLine = meetUrl
          ? `Google Meet (${meetUrl})`
          : location || "Details to follow";
        lastCreatedMeetingDraft = {
          to: attendees.map((a) => a.email).join(", "),
          subject: `Confirmed: ${title} (${dateVal} at ${timeVal})`,
          body: [
            "Hi,",
            "",
            `Your meeting "${title}" with Verve&Co is confirmed:`,
            `- Date: ${dateVal}`,
            `- Time: ${timeVal} (${durationMins} min, ${timeZone})`,
            `- Format / Location: ${formatLine}`,
            description ? `- Notes: ${description.slice(0, 300)}` : null,
            "",
            "If you need to adjust the time, simply reply to this email before the call.",
            "",
            "Warm regards,",
            "Verve&Co · Nakuru, Kenya",
          ]
            .filter((line) => line !== null)
            .join("\n"),
        };
        const banner = byId("cal-post-create-banner");
        const text = byId("cal-post-create-text");
        if (text) {
          text.textContent = `Meeting booked for ${lastCreatedMeetingDraft.to}. Want to send a confirmation note from Gmail?`;
        }
        if (banner) banner.hidden = false;
      }
    }
    resetEventForm();
    await loadCalendarEvents();
  } catch (err) {
    if (!String(err?.message).includes("401")) {
      setBanner("cal-status", `Could not save meeting: ${err.message}`, "error");
    }
  } finally {
    submitBtn.disabled = false;
  }
}

async function handleDeleteEvent(ev) {
  const ok = await askConfirmation({
    title: "Delete calendar meeting?",
    message: `Permanently delete "${ev.summary || "this meeting"}" (${formatEventTime(ev)})? This cannot be undone.`,
    confirmLabel: "Delete meeting",
    tone: "danger",
  });
  if (!ok) return;

  const calId = encodeURIComponent(selectedCalendarId || "primary");
  try {
    await apiRequest(`${CALENDAR_API}/calendars/${calId}/events/${encodeURIComponent(ev.id)}`, {
      method: "DELETE",
    });
    setBanner("cal-status", `Deleted "${ev.summary || "meeting"}".`);
    if (editingEventId === ev.id) resetEventForm();
    await loadCalendarEvents();
  } catch (err) {
    if (!String(err?.message).includes("401")) {
      setBanner("cal-status", `Could not delete meeting: ${err.message}`, "error");
    }
  }
}

// ------------------------------------------------------------------
// Gmail & Follow-Up Tracker
// ------------------------------------------------------------------
function getHeader(headers, name) {
  const lower = name.toLowerCase();
  return (headers || []).find((h) => h.name?.toLowerCase() === lower)?.value || "";
}

function decodeBase64Url(input) {
  if (!input) return "";
  try {
    const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
    const pad = normalized.length % 4 ? "=".repeat(4 - (normalized.length % 4)) : "";
    const binary = atob(normalized + pad);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return new TextDecoder("utf-8").decode(bytes);
  } catch {
    return "";
  }
}

function encodeBase64UrlUtf8(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function sanitizeHeaderValue(val) {
  return String(val || "").replace(/[\r\n]+/g, " ").trim();
}

function extractPlainTextBody(payload) {
  if (!payload) return "";
  if (payload.mimeType === "text/plain" && payload.body?.data) {
    return decodeBase64Url(payload.body.data);
  }
  if (Array.isArray(payload.parts)) {
    for (const part of payload.parts) {
      if (part.mimeType === "text/plain" && part.body?.data) {
        return decodeBase64Url(part.body.data);
      }
    }
    for (const part of payload.parts) {
      const nested = extractPlainTextBody(part);
      if (nested) return nested;
    }
    for (const part of payload.parts) {
      if (part.mimeType === "text/html" && part.body?.data) {
        const html = decodeBase64Url(part.body.data);
        const doc = new DOMParser().parseFromString(html, "text/html");
        return (doc.body?.textContent || "").trim();
      }
    }
  }
  if (payload.mimeType === "text/html" && payload.body?.data) {
    const html = decodeBase64Url(payload.body.data);
    const doc = new DOMParser().parseFromString(html, "text/html");
    return (doc.body?.textContent || "").trim();
  }
  if (payload.body?.data) {
    return decodeBase64Url(payload.body.data);
  }
  return "";
}

function renderEmptyReader() {
  const reader = byId("gmail-reader");
  if (!reader) return;
  reader.replaceChildren(el("p", "ws-empty", "Select an email to read it here."));
}

async function loadGmailMessages() {
  const listEl = byId("gmail-list");
  if (!listEl) return;
  listEl.replaceChildren(el("p", "ws-empty", "Loading messages…"));
  setBanner("gmail-status", `Loading ${activeLabel.toLowerCase()} messages…`);

  const params = new URLSearchParams({ maxResults: "15" });
  if (activeLabel) params.set("labelIds", activeLabel);
  if (gmailSearchQuery.trim()) params.set("q", gmailSearchQuery.trim());

  try {
    const listData = await apiRequest(`${GMAIL_API}/messages?${params.toString()}`);
    const ids = listData?.messages || [];
    if (!ids.length) {
      messagesCache = [];
      listEl.replaceChildren(el("p", "ws-empty", "No messages match this folder or search."));
      setBanner("gmail-status", "0 messages found.");
      renderEmptyReader();
      return;
    }

    const fetched = await Promise.all(
      ids.map((m) =>
        apiRequest(
          `${GMAIL_API}/messages/${encodeURIComponent(m.id)}?format=metadata&metadataHeaders=From&metadataHeaders=To&metadataHeaders=Subject&metadataHeaders=Date`
        )
      )
    );
    messagesCache = fetched.filter(Boolean);
    listEl.replaceChildren();
    for (const msg of messagesCache) {
      listEl.appendChild(renderMessageRow(msg));
    }
    setBanner("gmail-status", `Loaded ${messagesCache.length} messages from ${activeLabel}.`);
  } catch (err) {
    listEl.replaceChildren();
    if (!String(err?.message).includes("401")) {
      setBanner("gmail-status", `Could not load Gmail: ${err.message}`, "error");
    }
  }
}

function renderMessageRow(msg) {
  const headers = msg.payload?.headers || [];
  const from = getHeader(headers, "From") || "Unknown sender";
  const subject = getHeader(headers, "Subject") || "(No subject)";
  const date = getHeader(headers, "Date");
  const isUnread = (msg.labelIds || []).includes("UNREAD");
  const isStarred = (msg.labelIds || []).includes("STARRED");

  const btn = el("button", "gmail-row");
  btn.type = "button";
  if (isUnread) btn.setAttribute("data-unread", "true");
  if (activeMessage?.id === msg.id) btn.setAttribute("data-active", "true");

  const top = el("div", "gmail-row-top");
  top.appendChild(el("span", "gmail-from", (isStarred ? "★ " : "") + from));
  top.appendChild(el("span", "gmail-date", date ? date.slice(0, 16) : ""));
  btn.appendChild(top);
  btn.appendChild(el("span", "gmail-subject", subject));
  if (msg.snippet) btn.appendChild(el("span", "gmail-snippet", msg.snippet));

  btn.addEventListener("click", () => openMessage(msg.id));
  return btn;
}

async function openMessage(messageId) {
  const reader = byId("gmail-reader");
  if (!reader) return;
  reader.replaceChildren(el("p", "ws-empty", "Loading message…"));

  try {
    const full = await apiRequest(`${GMAIL_API}/messages/${encodeURIComponent(messageId)}?format=full`);
    activeMessage = full;
    renderMessageReader(full);
  } catch (err) {
    if (!String(err?.message).includes("401")) {
      reader.replaceChildren(el("p", "ws-empty", `Could not open message: ${err.message}`));
    }
  }
}

function renderMessageReader(msg) {
  const reader = byId("gmail-reader");
  if (!reader) return;
  const headers = msg.payload?.headers || [];
  const subject = getHeader(headers, "Subject") || "(No subject)";
  const from = getHeader(headers, "From") || "Unknown sender";
  const to = getHeader(headers, "To") || "";
  const date = getHeader(headers, "Date") || "";
  const messageIdHeader = getHeader(headers, "Message-ID");
  const isUnread = (msg.labelIds || []).includes("UNREAD");
  const isStarred = (msg.labelIds || []).includes("STARRED");
  const isInInbox = (msg.labelIds || []).includes("INBOX");

  reader.replaceChildren();
  reader.appendChild(el("h4", "reader-subject", subject));

  const meta = el("dl", "reader-meta");
  const addMeta = (k, v) => {
    if (!v) return;
    const row = el("div");
    row.appendChild(el("dt", "", k));
    row.appendChild(el("dd", "", v));
    meta.appendChild(row);
  };
  addMeta("From", from);
  addMeta("To", to);
  addMeta("Date", date);
  reader.appendChild(meta);

  const actions = el("div", "ws-item-actions");
  const replyBtn = el("button", "button button--gold button--sm", "Reply");
  replyBtn.type = "button";
  replyBtn.addEventListener("click", () => {
    const emailMatch = from.match(/<([^>]+)>/);
    byId("compose-to").value = emailMatch ? emailMatch[1] : from;
    byId("compose-subject").value = subject.startsWith("Re:") ? subject : `Re: ${subject}`;
    byId("compose-thread-id").value = msg.threadId || "";
    byId("compose-in-reply-to").value = messageIdHeader || "";
    byId("gmail-compose-details")?.setAttribute("open", "");
    byId("compose-body").focus();
  });

  const readBtn = el("button", "button button--ghost button--sm", isUnread ? "Mark read" : "Mark unread");
  readBtn.type = "button";
  readBtn.addEventListener("click", () =>
    modifyMessageLabels(
      msg.id,
      isUnread ? [] : ["UNREAD"],
      isUnread ? ["UNREAD"] : [],
      isUnread ? "Marked as read." : "Marked as unread."
    )
  );

  const starBtn = el("button", "button button--ghost button--sm", isStarred ? "Unstar" : "Star");
  starBtn.type = "button";
  starBtn.addEventListener("click", () =>
    modifyMessageLabels(
      msg.id,
      isStarred ? [] : ["STARRED"],
      isStarred ? ["STARRED"] : [],
      isStarred ? "Removed star." : "Starred message."
    )
  );

  actions.append(replyBtn, readBtn, starBtn);

  if (isInInbox) {
    const archiveBtn = el("button", "button button--ghost button--sm", "Archive");
    archiveBtn.type = "button";
    archiveBtn.addEventListener("click", async () => {
      const ok = await askConfirmation({
        title: "Archive email?",
        message: `Remove "${subject}" from your Inbox? You can still find it in All Mail or search.`,
        confirmLabel: "Archive",
      });
      if (!ok) return;
      await modifyMessageLabels(msg.id, [], ["INBOX"], "Message archived.");
    });
    actions.appendChild(archiveBtn);
  }

  const trashBtn = el("button", "button button--ghost button--sm", "Trash");
  trashBtn.type = "button";
  trashBtn.addEventListener("click", async () => {
    const ok = await askConfirmation({
      title: "Move email to Trash?",
      message: `Move "${subject}" from ${from} to Trash?`,
      confirmLabel: "Move to Trash",
      tone: "danger",
    });
    if (!ok) return;
    try {
      await apiRequest(`${GMAIL_API}/messages/${encodeURIComponent(msg.id)}/trash`, { method: "POST" });
      setBanner("gmail-status", "Moved email to Trash.");
      activeMessage = null;
      renderEmptyReader();
      await loadGmailMessages();
    } catch (err) {
      if (!String(err?.message).includes("401")) {
        setBanner("gmail-status", `Could not move email to Trash: ${err.message}`, "error");
      }
    }
  });
  actions.appendChild(trashBtn);
  const bodyText = extractPlainTextBody(msg.payload) || msg.snippet || "(Empty message body)";

  if (isFounderAdmin && db) {
    const convertBtn = el("button", "button button--ghost button--sm", "Convert to Lead");
    convertBtn.type = "button";
    convertBtn.addEventListener("click", () => handleConvertEmailToLead({ from, subject, bodyText }));
    actions.appendChild(convertBtn);
  }

  reader.appendChild(actions);
  reader.appendChild(el("pre", "reader-body", bodyText));

  // Founder-only follow-up tracker form inside reader pane
  if (isFounderAdmin && db) {
    const fuForm = el("form", "fu-inline-form");
    fuForm.appendChild(el("strong", "fu-inline-title", "Track follow-up"));

    const row = el("div", "fu-inline-row");
    const dateInput = el("input", "lead-date-input");
    dateInput.type = "date";
    dateInput.value = toLocalDateInputValue(new Date(Date.now() + 2 * 86400000));
    dateInput.setAttribute("aria-label", "Follow-up due date");

    const statusSelect = el("select", "lead-select");
    statusSelect.setAttribute("aria-label", "Follow-up status");
    for (const s of ["pending", "waiting", "done"]) {
      const opt = el("option", "", s.charAt(0).toUpperCase() + s.slice(1));
      opt.value = s;
      statusSelect.appendChild(opt);
    }

    const noteInput = el("input", "lead-notes-input");
    noteInput.type = "text";
    noteInput.maxLength = 500;
    noteInput.placeholder = "Short reminder note (e.g. confirm quote)";

    const addBtn = el("button", "button button--gold button--sm", "Save reminder");
    addBtn.type = "submit";

    row.append(dateInput, statusSelect, noteInput, addBtn);
    fuForm.appendChild(row);

    fuForm.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      addBtn.disabled = true;
      try {
        await addDoc(collection(db, "followUps"), {
          ownerUid: currentUser.uid,
          messageId: String(msg.id).slice(0, 160),
          threadId: String(msg.threadId || "").slice(0, 160),
          subject: subject.slice(0, 240),
          counterparty: from.slice(0, 200),
          dueDate: /^\d{4}-\d{2}-\d{2}$/.test(dateInput.value) ? dateInput.value : "",
          status: statusSelect.value,
          note: noteInput.value.trim().slice(0, 500),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        noteInput.value = "";
        setBanner("fu-status", `Added follow-up reminder for "${subject}".`);
        await loadFollowUps();
      } catch (err) {
        setBanner("fu-status", `Could not save follow-up: ${err.message}`, "error");
      } finally {
        addBtn.disabled = false;
      }
    });

    reader.appendChild(fuForm);
  }
}

function parseSenderForLead(fromHeader) {
  const raw = String(fromHeader || "").trim();
  const angle = raw.match(/<([^>]+)>/);
  const emailCandidate = (angle ? angle[1] : raw).trim();
  const validEmail = /^[A-Za-z0-9._%+\-@() ]{5,160}$/.test(emailCandidate) ? emailCandidate : "";
  const rawName = raw.replace(/<[^>]*>/g, "").replace(/["']/g, "").trim();
  const fallbackName = validEmail ? validEmail.split("@")[0].replace(/[._\-]+/g, " ").trim() : "Email inquiry";
  const cleanName = (rawName || fallbackName || "Email inquiry").slice(0, 120);
  const safeName = cleanName.length >= 2 ? cleanName : "Email inquiry";
  return { name: safeName, emailOrPhone: validEmail };
}

async function handleConvertEmailToLead({ from, subject, bodyText }) {
  if (!db || !isFounderAdmin) {
    setBanner("gmail-status", "Only verified founders can save leads to the inbox.", "error");
    return;
  }
  const { name, emailOrPhone } = parseSenderForLead(from);
  if (!emailOrPhone) {
    setBanner("gmail-status", "Could not extract a valid sender email address for this lead.", "error");
    return;
  }

  const ok = await askConfirmation({
    title: "Save this email as a Lead?",
    message: `Add "${name}" (${emailOrPhone}) with subject "${subject}" to the Founder Lead Inbox?`,
    confirmLabel: "Save as Lead",
  });
  if (!ok) return;

  const rawDetails = `Subject: ${sanitizeHeaderValue(subject) || "(No subject)"}\n\n${String(bodyText || "").trim()}`;
  const trimmedDetails = rawDetails.trim().slice(0, 2000);
  const details = trimmedDetails.length >= 10 ? trimmedDetails : `${trimmedDetails} (email inquiry)`;

  try {
    const docRef = await addDoc(collection(db, "inquiries"), {
      stage: "unsure",
      name,
      emailOrPhone,
      business: "",
      details,
      source: "contact-form",
      status: "new",
      internalNotes: "",
      followUpDate: "",
      calendarEventId: "",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const refCode = docRef.id.slice(0, 8).toUpperCase();
    const statusNode = byId("gmail-status");
    if (statusNode) {
      statusNode.replaceChildren();
      statusNode.appendChild(document.createTextNode(`Saved email as Lead (ref ${refCode}). `));
      const inboxLink = el("a", "text-link", "Open Lead Inbox");
      inboxLink.href = "contact.html#founder-inbox";
      statusNode.appendChild(inboxLink);
      statusNode.hidden = false;
      statusNode.removeAttribute("data-tone");
    }
  } catch (err) {
    setBanner("gmail-status", `Could not save lead: ${err.message}`, "error");
  }
}

async function loadFollowUps() {
  const listEl = byId("fu-list");
  if (!listEl) return;
  if (!db || !isFounderAdmin) {
    listEl.replaceChildren(
      el("p", "ws-empty", "Follow-up tracking is available when signed in with the verified founder account.")
    );
    return;
  }

  try {
    const snap = await getDocs(query(collection(db, "followUps"), orderBy("createdAt", "desc"), limit(25)));
    listEl.replaceChildren();
    if (snap.empty) {
      listEl.appendChild(el("p", "ws-empty", "No follow-up reminders saved yet. Open any email above to add one."));
      setBanner("fu-status", "");
      return;
    }

    let overdue = 0;
    let dueToday = 0;
    for (const d of snap.docs) {
      const data = d.data();
      const state = getFollowUpState(data.dueDate || "", data.status || "pending");
      if (state === "overdue") overdue += 1;
      if (state === "due") dueToday += 1;
      listEl.appendChild(renderFollowUpCard(d, state));
    }
    setBanner(
      "fu-status",
      overdue || dueToday
        ? `${snap.size} tracked · ${overdue} overdue · ${dueToday} due today.`
        : `${snap.size} tracked ${snap.size === 1 ? "follow-up" : "follow-ups"}.`
    );
  } catch (err) {
    setBanner("fu-status", `Could not load follow-ups: ${err.message}`, "error");
  }
}

function renderFollowUpCard(fuDoc, state) {
  const data = fuDoc.data();
  const card = el("article", "ws-item-card");
  if (state) card.setAttribute("data-followup", state);

  const head = el("div", "lead-card-head");
  const info = el("div");
  info.appendChild(el("h4", "ws-item-title", data.subject || "(No subject)"));
  info.appendChild(
    el("p", "ws-item-meta", `${data.counterparty || "Email"}${data.dueDate ? ` · Due ${data.dueDate}` : ""}`)
  );

  const badges = el("div", "lead-badges");
  badges.appendChild(el("span", "lead-status-badge", data.status || "pending"));
  if (state === "overdue") {
    badges.appendChild(el("span", "followup-pill followup-pill--overdue", "Overdue"));
  } else if (state === "due") {
    badges.appendChild(el("span", "followup-pill followup-pill--due", "Due today"));
  }
  head.append(info, badges);
  card.appendChild(head);

  if (data.note) {
    card.appendChild(el("p", "ws-item-detail", data.note));
  }

  const actions = el("div", "ws-item-actions");
  const openBtn = el("button", "button button--ghost button--sm", "Open email");
  openBtn.type = "button";
  openBtn.addEventListener("click", () => openMessage(data.messageId));

  if (data.status !== "done") {
    const doneBtn = el("button", "button button--gold button--sm", "Mark done");
    doneBtn.type = "button";
    doneBtn.addEventListener("click", async () => {
      try {
        await updateDoc(doc(db, "followUps", fuDoc.id), {
          status: "done",
          updatedAt: serverTimestamp(),
        });
        await loadFollowUps();
      } catch (err) {
        setBanner("fu-status", `Could not update follow-up: ${err.message}`, "error");
      }
    });
    actions.appendChild(doneBtn);
  }

  const delBtn = el("button", "button button--ghost button--sm", "Remove");
  delBtn.type = "button";
  delBtn.addEventListener("click", async () => {
    const ok = await askConfirmation({
      title: "Remove follow-up reminder?",
      message: `Remove the tracker reminder for "${data.subject || "this email"}"? The email itself will remain untouched in Gmail.`,
      confirmLabel: "Remove reminder",
      tone: "danger",
    });
    if (!ok) return;
    try {
      await deleteDoc(doc(db, "followUps", fuDoc.id));
      await loadFollowUps();
    } catch (err) {
      setBanner("fu-status", `Could not remove follow-up: ${err.message}`, "error");
    }
  });

  actions.append(openBtn, delBtn);
  card.appendChild(actions);
  return card;
}

async function modifyMessageLabels(id, addLabelIds, removeLabelIds, successMsg) {
  try {
    const updated = await apiRequest(`${GMAIL_API}/messages/${encodeURIComponent(id)}/modify`, {
      method: "POST",
      body: JSON.stringify({ addLabelIds, removeLabelIds }),
    });
    if (activeMessage?.id === id) {
      activeMessage.labelIds = updated.labelIds || [];
      renderMessageReader(activeMessage);
    }
    setBanner("gmail-status", successMsg);
    await loadGmailMessages();
  } catch (err) {
    if (!String(err?.message).includes("401")) {
      setBanner("gmail-status", `Could not update labels: ${err.message}`, "error");
    }
  }
}

function buildRawEmail({ to, cc, subject, body, inReplyTo }) {
  const lines = [
    `To: ${sanitizeHeaderValue(to)}`,
    cc ? `Cc: ${sanitizeHeaderValue(cc)}` : null,
    `Subject: ${sanitizeHeaderValue(subject)}`,
    inReplyTo ? `In-Reply-To: ${sanitizeHeaderValue(inReplyTo)}` : null,
    inReplyTo ? `References: ${sanitizeHeaderValue(inReplyTo)}` : null,
    "MIME-Version: 1.0",
    'Content-Type: text/plain; charset="UTF-8"',
    "",
    body || "",
  ].filter((line) => line !== null);
  return encodeBase64UrlUtf8(lines.join("\r\n"));
}

async function handleSaveDraft() {
  const to = byId("compose-to").value.trim();
  const cc = byId("compose-cc").value.trim();
  const subject = byId("compose-subject").value.trim();
  const body = byId("compose-body").value;
  const threadId = byId("compose-thread-id").value.trim();
  const inReplyTo = byId("compose-in-reply-to").value.trim();

  if (!to && !subject && !body.trim()) {
    setBanner("gmail-status", "Add a recipient, subject, or message before saving a draft.", "error");
    return;
  }

  try {
    const raw = buildRawEmail({ to, cc, subject, body, inReplyTo });
    const message = threadId ? { raw, threadId } : { raw };
    await apiRequest(`${GMAIL_API}/drafts`, {
      method: "POST",
      body: JSON.stringify({ message }),
    });
    setBanner("gmail-status", "Draft saved to your Gmail Drafts folder.");
  } catch (err) {
    if (!String(err?.message).includes("401")) {
      setBanner("gmail-status", `Could not save draft: ${err.message}`, "error");
    }
  }
}

async function handleSendEmail(ev) {
  ev.preventDefault();
  const to = byId("compose-to").value.trim();
  const cc = byId("compose-cc").value.trim();
  const subject = byId("compose-subject").value.trim();
  const body = byId("compose-body").value;
  const threadId = byId("compose-thread-id").value.trim();
  const inReplyTo = byId("compose-in-reply-to").value.trim();

  if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to.split(",")[0].trim())) {
    setBanner("gmail-status", "Please enter a valid recipient email address.", "error");
    byId("compose-to").focus();
    return;
  }
  if (!subject) {
    setBanner("gmail-status", "Please enter an email subject before sending.", "error");
    byId("compose-subject").focus();
    return;
  }

  const ok = await askConfirmation({
    title: "Send email from Gmail?",
    message: `To: ${to}${cc ? ` (Cc: ${cc})` : ""}\nSubject: ${subject}\n\n${body.slice(0, 220)}${body.length > 220 ? "…" : ""}`,
    confirmLabel: "Send email",
  });
  if (!ok) return;

  const sendBtn = byId("compose-send-btn");
  sendBtn.disabled = true;
  try {
    const raw = buildRawEmail({ to, cc, subject, body, inReplyTo });
    const payload = threadId ? { raw, threadId } : { raw };
    await apiRequest(`${GMAIL_API}/messages/send`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
    byId("compose-form").reset();
    byId("compose-thread-id").value = "";
    byId("compose-in-reply-to").value = "";
    setBanner("gmail-status", `Email sent to ${to}.`);
    if (activeLabel === "SENT") await loadGmailMessages();
  } catch (err) {
    if (!String(err?.message).includes("401")) {
      setBanner("gmail-status", `Could not send email: ${err.message}`, "error");
    }
  } finally {
    sendBtn.disabled = false;
  }
}

// ------------------------------------------------------------------
// Wire Events & Init
// ------------------------------------------------------------------
function initWorkspaceUI() {
  resetEventForm();

  byId("ws-signin-btn")?.addEventListener("click", handleGoogleSignIn);
  byId("ws-signout-btn")?.addEventListener("click", handleGoogleSignOut);
  byId("tab-calendar")?.addEventListener("click", () => switchTab("calendar"));
  byId("tab-gmail")?.addEventListener("click", () => switchTab("gmail"));

  byId("cal-select")?.addEventListener("change", (ev) => {
    selectedCalendarId = ev.target.value || "primary";
    loadCalendarEvents();
  });
  byId("cal-refresh-btn")?.addEventListener("click", loadCalendarEvents);
  byId("cal-check-freebusy")?.addEventListener("click", handleCheckAvailability);
  byId("event-form")?.addEventListener("submit", handleEventSubmit);
  byId("event-cancel-edit")?.addEventListener("click", resetEventForm);
  byId("cal-draft-confirm-btn")?.addEventListener("click", () => {
    if (!lastCreatedMeetingDraft) return;
    switchTab("gmail");
    if (byId("compose-to")) byId("compose-to").value = lastCreatedMeetingDraft.to;
    if (byId("compose-subject")) byId("compose-subject").value = lastCreatedMeetingDraft.subject;
    if (byId("compose-body")) byId("compose-body").value = lastCreatedMeetingDraft.body;
    if (byId("compose-thread-id")) byId("compose-thread-id").value = "";
    if (byId("compose-in-reply-to")) byId("compose-in-reply-to").value = "";
    byId("gmail-compose-details")?.setAttribute("open", "");
    byId("compose-body")?.focus();
    const banner = byId("cal-post-create-banner");
    if (banner) banner.hidden = true;
  });
  byId("cal-post-create-dismiss")?.addEventListener("click", () => {
    const banner = byId("cal-post-create-banner");
    if (banner) banner.hidden = true;
  });

  byId("gmail-label-select")?.addEventListener("change", (ev) => {
    activeLabel = ev.target.value;
    loadGmailMessages();
  });
  byId("gmail-search-form")?.addEventListener("submit", (ev) => {
    ev.preventDefault();
    gmailSearchQuery = byId("gmail-search-input")?.value || "";
    loadGmailMessages();
  });
  byId("gmail-refresh-btn")?.addEventListener("click", loadGmailMessages);
  byId("fu-refresh-btn")?.addEventListener("click", loadFollowUps);

  byId("compose-template")?.addEventListener("change", (ev) => {
    const tpl = EMAIL_TEMPLATES[ev.target.value];
    if (!tpl) return;
    if (!byId("compose-subject").value.trim()) {
      byId("compose-subject").value = tpl.subject;
    }
    byId("compose-body").value = tpl.body;
    byId("compose-body").focus();
  });

  byId("compose-form")?.addEventListener("submit", handleSendEmail);
  byId("compose-draft-btn")?.addEventListener("click", handleSaveDraft);

  ensureFirebaseAuth()
    .then(({ auth: fbAuth }) => {
      onAuthStateChanged(fbAuth, async (user) => {
        if (user && cachedAccessToken) {
          currentUser = user;
          isFounderAdmin = await checkIsAdmin(user);
          renderAuthGate(false, false);
        } else if (!isSigningIn) {
          cachedAccessToken = null;
          currentUser = null;
          isFounderAdmin = false;
          renderAuthGate(false, true);
        }
      });
    })
    .catch((err) => {
      renderAuthGate(false, true, err instanceof Error ? err.message : "Could not initialize Google sign-in.");
    });
}

initWorkspaceUI();
