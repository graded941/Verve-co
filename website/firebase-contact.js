// Verve&Co direct inquiry submission, public call-slot requests & founder lead inbox
// Zero-build Firebase Modular CDN ESM (passes firestoreDatabaseId explicitly).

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
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js";

const PRIMARY_FOUNDER_EMAIL = "verve.n.co.ke@gmail.com";
const CONTACT_PATTERN = /^[A-Za-z0-9._%+\-@() ]{5,160}$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const LIMITS = {
  nameMin: 2,
  nameMax: 120,
  contactMin: 5,
  contactMax: 160,
  businessMax: 160,
  detailsMin: 10,
  detailsMax: 2000,
  topicMax: 500,
  notesMax: 1000,
};

const VALID_SLOTS = [
  "09:00-09:30",
  "10:00-10:30",
  "11:00-11:30",
  "14:00-14:30",
  "15:00-15:30",
  "16:00-16:30",
];

const FORMAT_LABELS = {
  "google-meet": "Google Meet",
  "phone-whatsapp": "Phone / WhatsApp",
  "nakuru-in-person": "In person (Nakuru CBD)",
};

const STAGE_MAP = {
  "stage-launch": "launch",
  "stage-monthly": "monthly",
  "stage-blueprint": "blueprint",
  "stage-unsure": "unsure",
};

const STAGE_LABELS = {
  launch: "Launch Pack",
  monthly: "Monthly support",
  blueprint: "Software blueprint",
  unsure: "Not sure yet",
};

const STATUS_OPTIONS = ["new", "contacted", "closed"];
const BOOKING_STATUS_OPTIONS = ["requested", "confirmed", "declined", "completed"];

const OperationType = {
  CREATE: "create",
  UPDATE: "update",
  DELETE: "delete",
  LIST: "list",
  GET: "get",
  WRITE: "write",
};

let app = null;
let auth = null;
let db = null;
let authReady = false;
let initPromise = null;
let activeUser = null;
let activeIsAdmin = false;

function handleFirestoreError(error, operationType, path) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid ?? null,
      email: auth?.currentUser?.email ?? null,
      emailVerified: auth?.currentUser?.emailVerified ?? false,
      isAnonymous: auth?.currentUser?.isAnonymous ?? true,
      tenantId: auth?.currentUser?.tenantId ?? null,
      providerInfo: (auth?.currentUser?.providerData || []).map((p) => ({
        providerId: p.providerId,
        displayName: p.displayName,
        email: p.email,
        photoUrl: p.photoURL,
      })),
    },
    operationType,
    path,
  };
  console.error("Firestore Error:", JSON.stringify(errInfo));
  return errInfo;
}

function isQuotaError(err) {
  const msg = String(err?.message || err || "");
  return msg.toLowerCase().includes("quota exceeded");
}

function toLocalDateStr(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

async function testConnection(database) {
  try {
    await getDocFromServer(doc(database, "test", "connection"));
  } catch (err) {
    const msg = String(err?.message || "");
    if (msg.includes("the client is offline")) {
      console.error("Please check your Firebase configuration: client is offline.");
    }
  }
}

async function ensureFirebase() {
  if (initPromise) return initPromise;
  initPromise = (async () => {
    const res = await fetch("/firebase-applet-config.json", { cache: "no-store" });
    if (!res.ok) {
      throw new Error("Direct submission is not configured on this server.");
    }
    const cfg = await res.json();
    if (!cfg?.projectId || !cfg?.firestoreDatabaseId) {
      throw new Error("Missing Firestore database configuration.");
    }
    app = initializeApp(cfg);
    db = getFirestore(app, cfg.firestoreDatabaseId);
    auth = getAuth(app);
    await testConnection(db);
    return { app, db, auth };
  })();
  return initPromise;
}

function readSelectedStage() {
  const checked = document.querySelector('input[name="stage"]:checked');
  return (checked && STAGE_MAP[checked.id]) || "launch";
}

function validateInquiryFields({ name, emailOrPhone, business, details }) {
  const cleanName = name.trim();
  const cleanContact = emailOrPhone.trim();
  const cleanBusiness = business.trim();
  const cleanDetails = details.trim();

  if (cleanName.length < LIMITS.nameMin || cleanName.length > LIMITS.nameMax) {
    return { error: "Please enter your name (2–120 characters) to submit directly." };
  }
  if (
    cleanContact.length < LIMITS.contactMin ||
    cleanContact.length > LIMITS.contactMax ||
    !CONTACT_PATTERN.test(cleanContact)
  ) {
    return { error: "Please enter a valid email address or phone/WhatsApp number to submit directly." };
  }
  if (cleanBusiness.length > LIMITS.businessMax) {
    return { error: "Business type and town must be 160 characters or fewer." };
  }
  if (cleanDetails.length < LIMITS.detailsMin || cleanDetails.length > LIMITS.detailsMax) {
    return { error: "Please add at least 10 characters describing what you need help with (max 2,000)." };
  }

  return {
    data: {
      stage: readSelectedStage(),
      name: cleanName,
      emailOrPhone: cleanContact,
      business: cleanBusiness,
      details: cleanDetails,
      source: "contact-form",
      status: "new",
      internalNotes: "",
      followUpDate: "",
      calendarEventId: "",
    },
  };
}

function setStatus(el, text, tone = "") {
  if (!el) return;
  el.textContent = text;
  if (tone) el.setAttribute("data-tone", tone);
  else el.removeAttribute("data-tone");
}

function formatDate(ts) {
  if (!ts || typeof ts.toDate !== "function") return "Just now";
  try {
    return new Intl.DateTimeFormat("en-KE", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(ts.toDate());
  } catch {
    return ts.toDate().toISOString().slice(0, 16).replace("T", " ");
  }
}

function getFollowUpState(dateStr, status) {
  if (!dateStr || status === "closed") return "";
  const today = toLocalDateStr(new Date());
  if (dateStr < today) return "overdue";
  if (dateStr === today) return "due";
  return "upcoming";
}

function createEl(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

function setupDirectSubmission() {
  const submitBtn = document.getElementById("submit-inquiry");
  const nameInput = document.getElementById("brief-name");
  const contactInput = document.getElementById("brief-contact");
  const businessInput = document.getElementById("brief-business");
  const needInput = document.getElementById("brief-need");
  const statusEl = document.getElementById("brief-status");
  const receiptEl = document.getElementById("inquiry-receipt");

  if (!submitBtn || !nameInput || !contactInput || !businessInput || !needInput) return;

  submitBtn.addEventListener("click", async () => {
    if (receiptEl) receiptEl.hidden = true;

    const checked = validateInquiryFields({
      name: nameInput.value,
      emailOrPhone: contactInput.value,
      business: businessInput.value,
      details: needInput.value,
    });

    if (checked.error) {
      setStatus(statusEl, checked.error, "error");
      if (nameInput.value.trim().length < LIMITS.nameMin) nameInput.focus();
      else if (
        contactInput.value.trim().length < LIMITS.contactMin ||
        !CONTACT_PATTERN.test(contactInput.value.trim())
      ) {
        contactInput.focus();
      } else {
        needInput.focus();
      }
      return;
    }

    const originalLabel = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = "Submitting…";
    setStatus(statusEl, "Saving your project inquiry…");

    try {
      const { db: database } = await ensureFirebase();
      const docRef = await addDoc(collection(database, "inquiries"), {
        ...checked.data,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const refCode = docRef.id.slice(0, 8).toUpperCase();
      setStatus(statusEl, `Inquiry saved (ref ${refCode}).`);
      if (receiptEl) {
        receiptEl.textContent = `Received — reference ${refCode}. We will reply using ${checked.data.emailOrPhone} to confirm scope, availability, and a KES quote.`;
        receiptEl.hidden = false;
      }

      nameInput.value = "";
      contactInput.value = "";
      businessInput.value = "";
      needInput.value = "";
      businessInput.dispatchEvent(new Event("input", { bubbles: true }));
      needInput.dispatchEvent(new Event("input", { bubbles: true }));

      if (activeIsAdmin) {
        await loadFounderData();
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, "inquiries");
      if (isQuotaError(err)) {
        setStatus(
          statusEl,
          "Daily inquiry quota reached. Please use Open email draft to reach verve.n.co.ke@gmail.com.",
          "error"
        );
      } else {
        setStatus(
          statusEl,
          "Could not save your inquiry right now. Your notes are still here—try again or use Open email draft.",
          "error"
        );
      }
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = originalLabel;
    }
  });
}

function setupBookingSlotRequest() {
  const form = document.getElementById("booking-form");
  const nameInput = document.getElementById("book-name");
  const contactInput = document.getElementById("book-contact");
  const dateInput = document.getElementById("book-date");
  const slotSelect = document.getElementById("book-slot");
  const formatSelect = document.getElementById("book-format");
  const topicInput = document.getElementById("book-topic");
  const submitBtn = document.getElementById("book-submit");
  const statusEl = document.getElementById("book-status");
  const receiptEl = document.getElementById("book-receipt");

  if (!form || !dateInput || !submitBtn) return;

  const tomorrow = new Date(Date.now() + 86400000);
  dateInput.min = toLocalDateStr(new Date());
  if (!dateInput.value) dateInput.value = toLocalDateStr(tomorrow);

  form.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    if (receiptEl) receiptEl.hidden = true;

    const cleanName = nameInput.value.trim();
    const cleanContact = contactInput.value.trim();
    const cleanDate = dateInput.value.trim();
    const cleanSlot = slotSelect.value;
    const cleanFormat = formatSelect.value;
    const cleanTopic = topicInput.value.trim().slice(0, LIMITS.topicMax);

    if (cleanName.length < LIMITS.nameMin || cleanName.length > LIMITS.nameMax) {
      setStatus(statusEl, "Please enter your name (2–120 characters).", "error");
      nameInput.focus();
      return;
    }
    if (
      cleanContact.length < LIMITS.contactMin ||
      cleanContact.length > LIMITS.contactMax ||
      !CONTACT_PATTERN.test(cleanContact)
    ) {
      setStatus(statusEl, "Please enter a valid email address or WhatsApp number.", "error");
      contactInput.focus();
      return;
    }
    if (!DATE_PATTERN.test(cleanDate)) {
      setStatus(statusEl, "Please choose a preferred date.", "error");
      dateInput.focus();
      return;
    }
    if (!VALID_SLOTS.includes(cleanSlot)) {
      setStatus(statusEl, "Please pick a listed time slot.", "error");
      slotSelect.focus();
      return;
    }

    const originalLabel = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = "Requesting…";
    setStatus(statusEl, "Saving your call-slot request…");

    try {
      const { db: database } = await ensureFirebase();
      const docRef = await addDoc(collection(database, "bookingRequests"), {
        name: cleanName,
        emailOrPhone: cleanContact,
        preferredDate: cleanDate,
        preferredSlot: cleanSlot,
        format: cleanFormat,
        topic: cleanTopic,
        status: "requested",
        calendarEventId: "",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const refCode = docRef.id.slice(0, 8).toUpperCase();
      setStatus(statusEl, `Slot request saved (ref ${refCode}).`);
      if (receiptEl) {
        receiptEl.textContent = `Requested (not confirmed yet) — reference ${refCode}. We will check availability for ${cleanDate} at ${cleanSlot} EAT (${FORMAT_LABELS[cleanFormat] || cleanFormat}) and confirm via ${cleanContact}.`;
        receiptEl.hidden = false;
      }

      form.reset();
      dateInput.value = toLocalDateStr(new Date(Date.now() + 86400000));
      if (activeIsAdmin) await loadFounderData();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, "bookingRequests");
      if (isQuotaError(err)) {
        setStatus(statusEl, "Daily request quota reached. Email verve.n.co.ke@gmail.com to arrange a call.", "error");
      } else {
        setStatus(statusEl, "Could not save your slot request right now. Try again or email us directly.", "error");
      }
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = originalLabel;
    }
  });
}

function isPrimaryFounder(user) {
  return Boolean(user && user.emailVerified && user.email === PRIMARY_FOUNDER_EMAIL);
}

async function checkIsAdmin(user, database) {
  if (!user || !user.emailVerified) return false;
  if (isPrimaryFounder(user)) return true;
  try {
    const snap = await getDoc(doc(database, "admins", user.uid));
    return snap.exists() && snap.data()?.role === "admin";
  } catch {
    return false;
  }
}

function renderLeadCard(leadDoc, listEl, statusEl, onUpdated) {
  const data = leadDoc.data();
  const followUpState = getFollowUpState(data.followUpDate || "", data.status || "new");
  const card = createEl("article", "lead-card");
  card.setAttribute("data-status", data.status || "new");
  if (followUpState) card.setAttribute("data-followup", followUpState);

  const header = createEl("div", "lead-card-head");
  const titleWrap = createEl("div");
  titleWrap.appendChild(createEl("h4", "lead-name", data.name || "Unnamed inquiry"));
  const metaParts = [
    STAGE_LABELS[data.stage] || data.stage || "Inquiry",
    formatDate(data.createdAt),
    `Ref ${leadDoc.id.slice(0, 8).toUpperCase()}`,
  ];
  titleWrap.appendChild(createEl("p", "lead-meta", metaParts.join(" · ")));

  const badges = createEl("div", "lead-badges");
  badges.appendChild(createEl("span", "lead-status-badge", data.status || "new"));
  if (followUpState === "overdue") {
    badges.appendChild(createEl("span", "followup-pill followup-pill--overdue", `Overdue: ${data.followUpDate}`));
  } else if (followUpState === "due") {
    badges.appendChild(createEl("span", "followup-pill followup-pill--due", "Follow up today"));
  } else if (followUpState === "upcoming") {
    badges.appendChild(createEl("span", "followup-pill", `Follow up: ${data.followUpDate}`));
  }
  if (data.calendarEventId) {
    badges.appendChild(createEl("span", "followup-pill followup-pill--synced", "Calendar synced"));
  }
  header.append(titleWrap, badges);
  card.appendChild(header);

  const facts = createEl("dl", "lead-facts");
  const addFact = (label, value) => {
    if (!value) return;
    const row = createEl("div");
    row.appendChild(createEl("dt", "", label));
    row.appendChild(createEl("dd", "", value));
    facts.appendChild(row);
  };
  addFact("Reply to", data.emailOrPhone);
  addFact("Business", data.business);
  addFact("Details", data.details);
  card.appendChild(facts);

  const controls = createEl("div", "lead-controls");
  const statusLabel = createEl("label", "lead-control-label", "Status");
  const statusSelect = createEl("select", "lead-select");
  statusSelect.setAttribute("aria-label", `Status for ${data.name || "inquiry"}`);
  for (const optVal of STATUS_OPTIONS) {
    const opt = createEl("option", "", optVal.charAt(0).toUpperCase() + optVal.slice(1));
    opt.value = optVal;
    if ((data.status || "new") === optVal) opt.selected = true;
    statusSelect.appendChild(opt);
  }
  statusLabel.appendChild(statusSelect);

  const followLabel = createEl("label", "lead-control-label", "Follow-up date");
  const followInput = createEl("input", "lead-date-input");
  followInput.type = "date";
  followInput.value = data.followUpDate || "";
  followLabel.appendChild(followInput);

  const notesLabel = createEl("label", "lead-control-label lead-control-label--wide", "Internal notes");
  const notesInput = createEl("input", "lead-notes-input");
  notesInput.type = "text";
  notesInput.maxLength = LIMITS.notesMax;
  notesInput.value = data.internalNotes || "";
  notesInput.placeholder = "Follow-up date, quote sent, or next step";
  notesLabel.appendChild(notesInput);

  const actions = createEl("div", "lead-card-actions");
  const saveBtn = createEl("button", "button button--gold button--sm", "Save");
  saveBtn.type = "button";

  const calParams = new URLSearchParams({
    tab: "calendar",
    inquiryId: leadDoc.id,
    title: `Verve&Co call — ${data.name || "Project inquiry"}`,
    attendee: (data.emailOrPhone || "").includes("@") ? data.emailOrPhone : "",
    date: data.followUpDate || "",
    notes: data.details || "",
  });
  const scheduleLink = createEl("a", "button button--ghost button--sm", data.calendarEventId ? "View scheduler" : "Add to Calendar");
  scheduleLink.href = `workspace.html?${calParams.toString()}`;

  const mailParams = new URLSearchParams({
    tab: "gmail",
    to: (data.emailOrPhone || "").includes("@") ? data.emailOrPhone : "",
    subject: `Re: Verve&Co project inquiry (${STAGE_LABELS[data.stage] || "Scoping"})`,
    body: `Hi ${data.name || ""},\n\nThank you for reaching out to Verve&Co regarding ${data.business || "your project"}.\n\n`,
  });
  const gmailLink = createEl("a", "button button--ghost button--sm", "Reply in Gmail");
  gmailLink.href = `workspace.html?${mailParams.toString()}`;

  const deleteBtn = createEl("button", "button button--ghost button--sm", "Delete");
  deleteBtn.type = "button";
  let confirmDelete = false;

  saveBtn.addEventListener("click", async () => {
    saveBtn.disabled = true;
    saveBtn.textContent = "Saving…";
    try {
      const nextFollowUp = followInput.value.trim();
      await updateDoc(doc(db, "inquiries", leadDoc.id), {
        status: statusSelect.value,
        internalNotes: notesInput.value.trim().slice(0, LIMITS.notesMax),
        followUpDate: DATE_PATTERN.test(nextFollowUp) ? nextFollowUp : "",
        updatedAt: serverTimestamp(),
      });
      setStatus(statusEl, `Updated inquiry ${leadDoc.id.slice(0, 8).toUpperCase()}.`);
      if (onUpdated) await onUpdated();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `inquiries/${leadDoc.id}`);
      setStatus(statusEl, "Could not update inquiry. Check permissions and retry.", "error");
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = "Save";
    }
  });

  deleteBtn.addEventListener("click", async () => {
    if (!confirmDelete) {
      confirmDelete = true;
      deleteBtn.textContent = "Confirm delete";
      return;
    }
    deleteBtn.disabled = true;
    try {
      await deleteDoc(doc(db, "inquiries", leadDoc.id));
      card.remove();
      setStatus(statusEl, `Deleted inquiry ${leadDoc.id.slice(0, 8).toUpperCase()}.`);
      if (!listEl.children.length) {
        listEl.appendChild(createEl("p", "inbox-empty", "No saved inquiries yet."));
      }
      if (onUpdated) await onUpdated();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `inquiries/${leadDoc.id}`);
      setStatus(statusEl, "Could not delete inquiry.", "error");
      deleteBtn.disabled = false;
      deleteBtn.textContent = "Delete";
      confirmDelete = false;
    }
  });

  actions.append(saveBtn, scheduleLink, gmailLink, deleteBtn);
  controls.append(statusLabel, followLabel, notesLabel, actions);
  card.appendChild(controls);
  return card;
}

function renderBookingCard(bookingDoc, listEl, statusEl) {
  const data = bookingDoc.data();
  const card = createEl("article", "lead-card");
  card.setAttribute("data-status", data.status || "requested");

  const header = createEl("div", "lead-card-head");
  const titleWrap = createEl("div");
  titleWrap.appendChild(createEl("h4", "lead-name", data.name || "Call request"));
  titleWrap.appendChild(
    createEl(
      "p",
      "lead-meta",
      `${data.preferredDate} · ${data.preferredSlot} EAT · ${FORMAT_LABELS[data.format] || data.format}`
    )
  );
  const badges = createEl("div", "lead-badges");
  badges.appendChild(createEl("span", "lead-status-badge", data.status || "requested"));
  if (data.calendarEventId) {
    badges.appendChild(createEl("span", "followup-pill followup-pill--synced", "Calendar synced"));
  }
  header.append(titleWrap, badges);
  card.appendChild(header);

  const facts = createEl("dl", "lead-facts");
  const addFact = (label, value) => {
    if (!value) return;
    const row = createEl("div");
    row.appendChild(createEl("dt", "", label));
    row.appendChild(createEl("dd", "", value));
    facts.appendChild(row);
  };
  addFact("Reply to", data.emailOrPhone);
  addFact("Topic", data.topic || "General discovery call");
  card.appendChild(facts);

  const controls = createEl("div", "lead-controls");
  const statusLabel = createEl("label", "lead-control-label", "Status");
  const statusSelect = createEl("select", "lead-select");
  for (const optVal of BOOKING_STATUS_OPTIONS) {
    const opt = createEl("option", "", optVal.charAt(0).toUpperCase() + optVal.slice(1));
    opt.value = optVal;
    if ((data.status || "requested") === optVal) opt.selected = true;
    statusSelect.appendChild(opt);
  }
  statusLabel.appendChild(statusSelect);

  const startTime = (data.preferredSlot || "10:00-10:30").split("-")[0];
  const calParams = new URLSearchParams({
    tab: "calendar",
    bookingId: bookingDoc.id,
    title: `Verve&Co discovery call — ${data.name || "Client"}`,
    attendee: (data.emailOrPhone || "").includes("@") ? data.emailOrPhone : "",
    date: data.preferredDate || "",
    time: startTime,
    location: FORMAT_LABELS[data.format] || "",
    notes: data.topic || "",
  });

  const actions = createEl("div", "lead-card-actions");
  const saveBtn = createEl("button", "button button--gold button--sm", "Save");
  saveBtn.type = "button";
  const confirmLink = createEl("a", "button button--ghost button--sm", data.calendarEventId ? "Open scheduler" : "Confirm in Calendar");
  confirmLink.href = `workspace.html?${calParams.toString()}`;
  const deleteBtn = createEl("button", "button button--ghost button--sm", "Delete");
  deleteBtn.type = "button";
  let confirmDelete = false;

  saveBtn.addEventListener("click", async () => {
    saveBtn.disabled = true;
    try {
      await updateDoc(doc(db, "bookingRequests", bookingDoc.id), {
        status: statusSelect.value,
        updatedAt: serverTimestamp(),
      });
      card.setAttribute("data-status", statusSelect.value);
      setStatus(statusEl, `Updated call request ${bookingDoc.id.slice(0, 8).toUpperCase()}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `bookingRequests/${bookingDoc.id}`);
      setStatus(statusEl, "Could not update call request.", "error");
    } finally {
      saveBtn.disabled = false;
    }
  });

  deleteBtn.addEventListener("click", async () => {
    if (!confirmDelete) {
      confirmDelete = true;
      deleteBtn.textContent = "Confirm delete";
      return;
    }
    deleteBtn.disabled = true;
    try {
      await deleteDoc(doc(db, "bookingRequests", bookingDoc.id));
      card.remove();
      if (!listEl.children.length) {
        listEl.appendChild(createEl("p", "inbox-empty", "No call-slot requests yet."));
      }
      setStatus(statusEl, `Deleted call request ${bookingDoc.id.slice(0, 8).toUpperCase()}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `bookingRequests/${bookingDoc.id}`);
      setStatus(statusEl, "Could not delete call request.", "error");
      deleteBtn.disabled = false;
      deleteBtn.textContent = "Delete";
      confirmDelete = false;
    }
  });

  actions.append(saveBtn, confirmLink, deleteBtn);
  controls.append(statusLabel, actions);
  card.appendChild(controls);
  return card;
}

async function loadFounderData() {
  const listEl = document.getElementById("inbox-list");
  const bookingsBlock = document.getElementById("bookings-block");
  const bookingsList = document.getElementById("inbox-bookings-list");
  const summaryEl = document.getElementById("inbox-followup-summary");
  const statusEl = document.getElementById("inbox-status");
  if (!listEl || !db || !activeIsAdmin) return;

  listEl.replaceChildren();
  if (bookingsList) bookingsList.replaceChildren();
  setStatus(statusEl, "Loading recent inquiries and call requests…");

  try {
    const [inqSnap, bookSnap] = await Promise.all([
      getDocs(query(collection(db, "inquiries"), orderBy("createdAt", "desc"), limit(25))),
      getDocs(query(collection(db, "bookingRequests"), orderBy("createdAt", "desc"), limit(25))),
    ]);

    let overdue = 0;
    let dueToday = 0;
    if (inqSnap.empty) {
      listEl.appendChild(createEl("p", "inbox-empty", "No saved inquiries yet."));
    } else {
      for (const d of inqSnap.docs) {
        const state = getFollowUpState(d.data().followUpDate || "", d.data().status || "new");
        if (state === "overdue") overdue += 1;
        if (state === "due") dueToday += 1;
        listEl.appendChild(renderLeadCard(d, listEl, statusEl, loadFounderData));
      }
    }

    if (summaryEl) {
      if (overdue || dueToday) {
        summaryEl.textContent = `Follow-up alerts: ${overdue} overdue · ${dueToday} due today.`;
        summaryEl.hidden = false;
      } else {
        summaryEl.hidden = true;
      }
    }

    if (bookingsBlock && bookingsList) {
      bookingsBlock.hidden = false;
      if (bookSnap.empty) {
        bookingsList.appendChild(createEl("p", "inbox-empty", "No call-slot requests yet."));
      } else {
        for (const d of bookSnap.docs) {
          bookingsList.appendChild(renderBookingCard(d, bookingsList, statusEl));
        }
      }
    }

    setStatus(statusEl, `Loaded ${inqSnap.size} inquiries and ${bookSnap.size} call requests.`);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, "inquiries");
    if (isQuotaError(err)) {
      setStatus(statusEl, "Daily read quota reached. Quota resets at midnight Pacific.", "error");
    } else {
      setStatus(statusEl, "Could not load inquiries for this account.", "error");
    }
  }
}

async function loadAdmins() {
  const adminsBlock = document.getElementById("admins-block");
  const adminsList = document.getElementById("admins-list");
  const adminStatus = document.getElementById("admin-status");
  if (!adminsBlock || !adminsList) return;

  if (!db || !isPrimaryFounder(activeUser)) {
    adminsBlock.hidden = true;
    adminsList.replaceChildren();
    return;
  }

  adminsBlock.hidden = false;
  adminsList.replaceChildren();
  setStatus(adminStatus, "Loading founder allowlist…");

  try {
    const snap = await getDocs(query(collection(db, "admins"), limit(25)));
    if (snap.empty) {
      adminsList.appendChild(
        createEl("p", "inbox-empty", "No additional founders added yet. Primary account always has access.")
      );
      setStatus(adminStatus, "Only the primary founder account currently has access.");
      return;
    }

    for (const d of snap.docs) {
      const data = d.data();
      const row = createEl("article", "lead-card admin-row");
      const info = createEl("div");
      info.appendChild(createEl("h4", "lead-name", data.email || "Founder account"));
      info.appendChild(createEl("p", "lead-meta", `UID: ${d.id} · Role: ${data.role || "admin"}`));

      const removeBtn = createEl("button", "button button--ghost button--sm", "Remove");
      removeBtn.type = "button";
      let confirmRemove = false;
      removeBtn.addEventListener("click", async () => {
        if (!confirmRemove) {
          confirmRemove = true;
          removeBtn.textContent = "Confirm remove";
          return;
        }
        removeBtn.disabled = true;
        try {
          await deleteDoc(doc(db, "admins", d.id));
          row.remove();
          setStatus(adminStatus, `Removed ${data.email || d.id} from founder access.`);
          if (!adminsList.children.length) {
            adminsList.appendChild(
              createEl("p", "inbox-empty", "No additional founders added yet. Primary account always has access.")
            );
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `admins/${d.id}`);
          setStatus(adminStatus, "Could not remove founder entry.", "error");
          removeBtn.disabled = false;
          removeBtn.textContent = "Remove";
          confirmRemove = false;
        }
      });

      row.append(info, removeBtn);
      adminsList.appendChild(row);
    }
    setStatus(adminStatus, `${snap.size} additional ${snap.size === 1 ? "founder" : "founders"} authorized.`);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, "admins");
    setStatus(adminStatus, "Could not load founder allowlist.", "error");
  }
}

function setupAdminManager() {
  const form = document.getElementById("admin-add-form");
  const uidInput = document.getElementById("admin-uid-input");
  const emailInput = document.getElementById("admin-email-input");
  const addBtn = document.getElementById("admin-add-btn");
  const adminStatus = document.getElementById("admin-status");
  if (!form || !uidInput || !emailInput || !addBtn) return;

  form.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    if (!db || !isPrimaryFounder(activeUser)) {
      setStatus(adminStatus, "Only the primary founder can manage team access.", "error");
      return;
    }

    const uid = uidInput.value.trim();
    const email = emailInput.value.trim().toLowerCase();

    if (!/^[a-zA-Z0-9_\-]{1,128}$/.test(uid)) {
      setStatus(adminStatus, "Enter a valid Firebase Auth UID (letters, numbers, _ or -).", "error");
      uidInput.focus();
      return;
    }
    if (email.length < 5 || email.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setStatus(adminStatus, "Enter a valid verified Google email address.", "error");
      emailInput.focus();
      return;
    }

    addBtn.disabled = true;
    addBtn.textContent = "Adding…";
    try {
      await setDoc(doc(db, "admins", uid), {
        email,
        role: "admin",
        createdAt: serverTimestamp(),
      });
      form.reset();
      setStatus(adminStatus, `Added ${email} to founder access.`);
      await loadAdmins();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `admins/${uid}`);
      setStatus(adminStatus, "Could not add founder. Verify UID format and permissions.", "error");
    } finally {
      addBtn.disabled = false;
      addBtn.textContent = "Add founder";
    }
  });
}

function setupFounderInbox() {
  const detailsEl = document.getElementById("founder-inbox");
  const signInBtn = document.getElementById("inbox-signin");
  const signOutBtn = document.getElementById("inbox-signout");
  const refreshBtn = document.getElementById("inbox-refresh");
  const workspaceLink = document.getElementById("inbox-workspace-link");
  const bookingsBlock = document.getElementById("bookings-block");
  const adminsBlock = document.getElementById("admins-block");
  const adminsList = document.getElementById("admins-list");
  const summaryEl = document.getElementById("inbox-followup-summary");
  const statusEl = document.getElementById("inbox-status");
  const listEl = document.getElementById("inbox-list");

  if (!detailsEl || !signInBtn || !signOutBtn || !refreshBtn || !listEl) return;

  const updateAuthUI = () => {
    if (!authReady) {
      signInBtn.hidden = true;
      signOutBtn.hidden = true;
      refreshBtn.hidden = true;
      if (workspaceLink) workspaceLink.hidden = true;
      if (bookingsBlock) bookingsBlock.hidden = true;
      if (adminsBlock) adminsBlock.hidden = true;
      if (adminsList) adminsList.replaceChildren();
      if (summaryEl) summaryEl.hidden = true;
      setStatus(statusEl, "Checking founder session…");
      return;
    }
    if (!activeUser) {
      signInBtn.hidden = false;
      signOutBtn.hidden = true;
      refreshBtn.hidden = true;
      if (workspaceLink) workspaceLink.hidden = true;
      if (bookingsBlock) bookingsBlock.hidden = true;
      if (adminsBlock) adminsBlock.hidden = true;
      if (adminsList) adminsList.replaceChildren();
      if (summaryEl) summaryEl.hidden = true;
      listEl.replaceChildren();
      setStatus(statusEl, "Sign in with the verified founder Google account to view inquiries and open Workspace.");
      return;
    }
    signInBtn.hidden = true;
    signOutBtn.hidden = false;
    if (!activeIsAdmin) {
      refreshBtn.hidden = true;
      if (workspaceLink) workspaceLink.hidden = true;
      if (bookingsBlock) bookingsBlock.hidden = true;
      if (adminsBlock) adminsBlock.hidden = true;
      if (adminsList) adminsList.replaceChildren();
      if (summaryEl) summaryEl.hidden = true;
      listEl.replaceChildren();
      setStatus(
        statusEl,
        `Signed in as ${activeUser.email || "unknown account"}, which is not authorized to view inquiries.`,
        "error"
      );
      return;
    }
    refreshBtn.hidden = false;
    if (workspaceLink) workspaceLink.hidden = false;
    loadFounderData();
    loadAdmins();
  };

  let authSubscribed = false;
  const attachAuthListener = async () => {
    if (authSubscribed) return;
    authSubscribed = true;
    try {
      const { auth: fbAuth, db: database } = await ensureFirebase();
      onAuthStateChanged(fbAuth, async (user) => {
        activeUser = user;
        activeIsAdmin = user ? await checkIsAdmin(user, database) : false;
        authReady = true;
        updateAuthUI();
      });
    } catch (err) {
      authReady = true;
      setStatus(statusEl, err instanceof Error ? err.message : "Could not initialize sign-in.", "error");
    }
  };

  detailsEl.addEventListener("toggle", () => {
    if (detailsEl.open) attachAuthListener();
  });

  if (window.location.hash === "#founder-inbox") {
    detailsEl.open = true;
    attachAuthListener();
  }

  signInBtn.addEventListener("click", async () => {
    signInBtn.disabled = true;
    try {
      const { auth: fbAuth } = await ensureFirebase();
      await attachAuthListener();
      await signInWithPopup(fbAuth, new GoogleAuthProvider());
    } catch (err) {
      setStatus(
        statusEl,
        err?.code === "auth/popup-closed-by-user"
          ? "Sign-in cancelled."
          : "Google sign-in failed. Please allow popups and try again.",
        "error"
      );
    } finally {
      signInBtn.disabled = false;
    }
  });

  signOutBtn.addEventListener("click", async () => {
    if (!auth) return;
    await signOut(auth);
  });

  refreshBtn.addEventListener("click", () => {
    loadFounderData();
    loadAdmins();
  });
}

setupDirectSubmission();
setupBookingSlotRequest();
setupAdminManager();
setupFounderInbox();
