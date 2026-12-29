import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} from "@firebase/rules-unit-testing";
import {
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  query,
  orderBy,
  limit,
  serverTimestamp,
} from "firebase/firestore";

const PROJECT_ID = "manade-2542a";

describe("Verve&Co Firestore Security Rules", () => {
  let testEnv;

  before(async () => {
    testEnv = await initializeTestEnvironment({
      projectId: PROJECT_ID,
      firestore: {
        rules: fs.readFileSync("firestore.rules", "utf8"),
      },
    });
  });

  after(async () => {
    await testEnv?.cleanup();
  });

  const validInquiry = () => ({
    stage: "launch",
    name: "Wanjiku Mwangi",
    emailOrPhone: "wanjiku@clinic.example",
    business: "Clinic in Nakuru CBD",
    details: "Looking for a mobile website and opening-hours poster set.",
    source: "contact-form",
    status: "new",
    internalNotes: "",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  it("allows unauthenticated prospects to create a valid inquiry", async () => {
    const anonDb = testEnv.unauthenticatedContext().firestore();
    await assertSucceeds(setDoc(doc(anonDb, "inquiries", "inq_001"), validInquiry()));
  });

  it("denies unauthenticated read, list, update, and delete on inquiries", async () => {
    const anonDb = testEnv.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(anonDb, "inquiries", "inq_001")));
    await assertFails(getDocs(query(collection(anonDb, "inquiries"), orderBy("createdAt", "desc"), limit(25))));
    await assertFails(updateDoc(doc(anonDb, "inquiries", "inq_001"), { status: "closed" }));
    await assertFails(deleteDoc(doc(anonDb, "inquiries", "inq_001")));
  });

  it("denies spoofed status, extra fields, or forged timestamps on create", async () => {
    const anonDb = testEnv.unauthenticatedContext().firestore();
    await assertFails(
      setDoc(doc(anonDb, "inquiries", "inq_bad_status"), { ...validInquiry(), status: "closed" })
    );
    await assertFails(
      setDoc(doc(anonDb, "inquiries", "inq_extra"), { ...validInquiry(), role: "admin" })
    );
    await assertFails(
      setDoc(doc(anonDb, "inquiries", "inq_bad_time"), {
        ...validInquiry(),
        createdAt: new Date("2020-01-01T00:00:00Z"),
      })
    );
  });

  it("denies non-admin and unverified founder emails from reading leads", async () => {
    const otherDb = testEnv
      .authenticatedContext("user_1", { email: "other@example.com", email_verified: true })
      .firestore();
    const unverifiedDb = testEnv
      .authenticatedContext("user_2", { email: "verve.n.co.ke@gmail.com", email_verified: false })
      .firestore();

    await assertFails(getDoc(doc(otherDb, "inquiries", "inq_001")));
    await assertFails(getDocs(collection(otherDb, "inquiries")));
    await assertFails(getDoc(doc(unverifiedDb, "inquiries", "inq_001")));
    await assertFails(setDoc(doc(otherDb, "admins", "user_1"), {
      email: "other@example.com",
      role: "admin",
      createdAt: serverTimestamp(),
    }));
  });

  it("allows verified primary founder to list and update status/notes only", async () => {
    const founderDb = testEnv
      .authenticatedContext("founder_1", { email: "verve.n.co.ke@gmail.com", email_verified: true })
      .firestore();

    await assertSucceeds(getDoc(doc(founderDb, "inquiries", "inq_001")));
    await assertSucceeds(
      getDocs(query(collection(founderDb, "inquiries"), orderBy("createdAt", "desc"), limit(25)))
    );
    await assertSucceeds(
      updateDoc(doc(founderDb, "inquiries", "inq_001"), {
        status: "contacted",
        internalNotes: "Replied via email with scoping questions.",
        updatedAt: serverTimestamp(),
      })
    );
    await assertFails(
      updateDoc(doc(founderDb, "inquiries", "inq_001"), {
        emailOrPhone: "tampered@example.com",
        updatedAt: serverTimestamp(),
      })
    );
    await assertSucceeds(
      updateDoc(doc(founderDb, "inquiries", "inq_001"), {
        followUpDate: "2027-01-10",
        calendarEventId: "evt_abc123",
        updatedAt: serverTimestamp(),
      })
    );
  });

  it("allows public bookingRequests create with requested status and denies reads", async () => {
    const anonDb = testEnv.unauthenticatedContext().firestore();
    const validBooking = {
      name: "Amina Otieno",
      emailOrPhone: "amina@shop.example",
      preferredDate: "2027-01-12",
      preferredSlot: "10:00-10:30",
      format: "google-meet",
      topic: "Launch Pack scoping",
      status: "requested",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await assertSucceeds(setDoc(doc(anonDb, "bookingRequests", "bk_001"), validBooking));
    await assertFails(
      setDoc(doc(anonDb, "bookingRequests", "bk_bad"), { ...validBooking, status: "confirmed" })
    );
    await assertFails(getDoc(doc(anonDb, "bookingRequests", "bk_001")));
  });

  it("restricts Gmail followUps strictly to verified admins", async () => {
    const anonDb = testEnv.unauthenticatedContext().firestore();
    const founderDb = testEnv
      .authenticatedContext("founder_1", { email: "verve.n.co.ke@gmail.com", email_verified: true })
      .firestore();
    const followUp = {
      ownerUid: "founder_1",
      messageId: "msg_123",
      threadId: "thr_123",
      subject: "Re: Quote confirmation",
      counterparty: "client@example.com",
      dueDate: "2027-01-08",
      status: "pending",
      note: "Follow up on scope approval",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await assertFails(setDoc(doc(anonDb, "followUps", "fu_001"), followUp));
    await assertSucceeds(setDoc(doc(founderDb, "followUps", "fu_001"), followUp));
  });
});
