import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createHmac } from "node:crypto";

process.env.DATABASE_URL = "pglite:memory";
process.env.LINK_SIGNING_SECRET = "test-secret";
process.env.RAZORPAY_WEBHOOK_SECRET = "rzp-webhook-secret";
process.env.RAZORPAY_KEY_SECRET = "rzp-key-secret";

import { and, appointments, closeDb, consents, contacts, eq, getDb, jobs, like, paymentIssues, payments } from "@ssw/db";
import { integrations, MockSlixtaClient, setIntegrations, type PaymentsClient, type RazorpayPayment } from "@ssw/integrations";
import {
  completeMockPayment,
  createPaymentOrder,
  getBookingStatus,
  getSlots,
  handlePaymentCaptured,
  handleRazorpayWebhook,
  holdSlot,
  onPaymentTimeout,
  runDueJobs,
  submitDetails,
  verifyCheckoutPayment,
} from "./index";

const details = (over: Record<string, unknown> = {}) => ({
  centre: "ahmedabad",
  programme: "joints",
  who: "My parent",
  name: "Asha Patel",
  theirName: "Ramesh Patel",
  isAdult: true,
  mobile: "9876543210",
  email: "asha@example.com",
  language: "Gujarati" as const,
  consent: true as const,
  attribution: { utm_source: "facebook", utm_campaign: "ahm-joints-nov" },
  ...over,
});

const slixta = () => integrations().slixta as MockSlixtaClient;

async function firstSlot(token: string, index = 0) {
  const { days } = await getSlots(token);
  const slots = days.flatMap((d) => d.slots);
  return slots[index]!.slotId;
}

beforeAll(async () => {
  await getDb();
});

afterAll(async () => {
  await closeDb();
});

describe("paid booking, happy path", () => {
  let token = "";
  let ref = "";

  it("step 1 creates the contact at Enquiry with consent and attribution", async () => {
    const res = await submitDetails(details(), { ip: "203.0.113.1", userAgent: "vitest" });
    token = res.token;
    ref = res.ref;
    expect(ref).toMatch(/^AHM-\d{6}$/);

    const db = await getDb();
    const [c] = await db.select().from(contacts).where(eq(contacts.phone, "+919876543210"));
    expect(c).toMatchObject({ stage: "enquiry", firstSource: "web_form", concern: "joints" });
    expect(c!.firstAttribution).toMatchObject({ utm_campaign: "ahm-joints-nov" });
    const cs = await db.select().from(consents).where(eq(consents.contactId, c!.id));
    expect(cs.map((x) => x.type)).toEqual(["booking_contact"]);
    expect(cs[0]!.text).toContain("permission to share their details");
    expect((await getBookingStatus(token)).screen).toBe("s2");
    const leadJobs = await db.select().from(jobs).where(and(eq(jobs.type, "slixta.lead"), like(jobs.dedupeKey, "slixta-lead:%")));
    expect(leadJobs.some((j) => (j.payload as { appointmentId: string }).appointmentId)).toBe(true);
  });

  it("step 2 holds a slot for 15 minutes and moves the stage to Payment Pending", async () => {
    const slotId = await firstSlot(token);
    const held = await holdSlot(token, slotId);
    const left = new Date(held.holdExpiresAt).getTime() - Date.now();
    expect(left).toBeGreaterThan(14 * 60_000);
    expect(left).toBeLessThanOrEqual(15 * 60_000);

    const db = await getDb();
    const [c] = await db.select().from(contacts).where(eq(contacts.phone, "+919876543210"));
    expect(c!.stage).toBe("payment_pending");
    const timers = await db.select().from(jobs).where(like(jobs.dedupeKey, `timeout:${ref}:%`));
    expect(timers).toHaveLength(1);
    expect((await getBookingStatus(token)).screen).toBe("s3");
  });

  it("a second visitor cannot hold the same slot", async () => {
    const other = await submitDetails(details({ mobile: "9123456780", name: "Neha Shah", who: "Myself", theirName: "" }));
    const takenSlot = (await getBookingStatus(token)).slotStart;
    const { days } = await getSlots(other.token);
    const available = days.flatMap((d) => d.slots.map((s) => s.start));
    expect(available).not.toContain(takenSlot);
    const db = await getDb();
    const [a] = await db.select().from(appointments).where(eq(appointments.ref, ref));
    await expect(holdSlot(other.token, a!.slotId!)).rejects.toMatchObject({ code: "slot_unavailable" });
  });

  it("step 3 creates a test-mode order, payment confirms the booking", async () => {
    const order = await createPaymentOrder(token, { promotional: true });
    expect(order).toMatchObject({ mode: "mock", amountPaise: 50000, currency: "INR" });

    const status = await completeMockPayment(token, "success");
    expect(status.screen).toBe("done");
    expect(status.status).toBe("paid");

    const db = await getDb();
    const [c] = await db.select().from(contacts).where(eq(contacts.phone, "+919876543210"));
    expect(c!.stage).toBe("confirmed_paid");
    expect(c!.promotionalConsent).toBe(true);
    const booked = await db.select().from(jobs).where(eq(jobs.dedupeKey, `slixta-booked:${ref}`));
    expect(booked).toHaveLength(1);
  });

  it("sends Slixta the lead and APPOINTMENT BOOKED, nothing else", async () => {
    const { failed } = await runDueJobs();
    expect(failed).toBe(0);
    const phone = "+919876543210";

    const [lead] = slixta().leads(phone);
    expect(lead).toMatchObject({
      name: "Asha Patel",
      email: "asha@example.com",
      pageLink: "http://localhost:3000/ahmedabad/joints",
      fields: { _bookingRef: ref, _who: "My parent", _patientName: "Ramesh Patel", _utm_campaign: "ahm-joints-nov", _source: "web_form" },
    });
    expect(String(lead!.fields._resumeUrl)).toContain("/ahmedabad/joints?t=");

    const sent = slixta().interactions(phone);
    expect(sent.map((i) => i.iType)).toEqual(["APPOINTMENT BOOKED"]);
    const db = await getDb();
    const [a] = await db.select().from(appointments).where(eq(appointments.ref, ref));
    expect(sent[0]!.payload).toMatchObject({
      _bookingRef: ref,
      _appointmentTime: a!.slotStart!.getTime(),
      _appointmentService: ["Consultation"],
      _amountInr: 500,
      _paymentId: expect.stringMatching(/^pay_mock_/),
    });
    expect(String(sent[0]!.payload._bookingUrl)).toContain(`/booking/${ref}?t=`);

    // A retry of the same job never sends the booking twice.
    await runDueJobs();
    expect(slixta().interactions(phone)).toHaveLength(1);
  });

  it("a later form submit never creates a second contact or moves the stage back", async () => {
    await submitDetails(details({ programme: "sleep", who: "Myself", theirName: "" }));
    const db = await getDb();
    const rows = await db.select().from(contacts).where(eq(contacts.phone, "+919876543210"));
    expect(rows).toHaveLength(1);
    expect(rows[0]!.stage).toBe("confirmed_paid");
    expect(rows[0]!.concern).toBe("sleep");
  });
});

describe("step 1 input", () => {
  it("accepts a lead from a long ad link, cutting tracking values to length", async () => {
    const long = "x".repeat(900);
    const res = await submitDetails(
      details({ mobile: "9876500011", attribution: { utm_source: "facebook", fbclid: long, landing_url: `/ahmedabad/joints?fbclid=${long}`, extra: 1 } }),
    );
    expect(res.ref).toMatch(/^AHM-\d{6}$/);
    const db = await getDb();
    const [c] = await db.select().from(contacts).where(eq(contacts.phone, "+919876500011"));
    expect(c!.firstAttribution.fbclid).toHaveLength(500);
    expect(c!.firstAttribution.landing_url).toHaveLength(500);
    expect(c!.firstAttribution).not.toHaveProperty("extra");
  });

  it("still accepts the lead when attribution is malformed", async () => {
    await expect(submitDetails(details({ mobile: "9876500012", attribution: "nonsense" }))).resolves.toMatchObject({ ref: expect.any(String) });
  });

  it("takes a lead without a language (the form no longer asks) and leaves it out of the doctor's note and Slixta", async () => {
    const { ref } = await submitDetails(details({ mobile: "9876500013", language: undefined }));
    const db = await getDb();
    const [a] = await db.select().from(appointments).where(eq(appointments.ref, ref));
    expect(a!.language).toBe("");
    await runDueJobs();
    const [lead] = slixta().leads("+919876500013");
    expect(lead!.fields._language ?? null).toBeNull();
  });

  it("books \"Other\" from the centre page: its links go back to the centre page", async () => {
    const { ref } = await submitDetails(
      details({ mobile: "9876500014", programme: "general", who: "Myself", theirName: "", language: undefined, attribution: { landing_url: "/ahmedabad?utm_source=meta" } }),
    );
    const db = await getDb();
    const [a] = await db.select().from(appointments).where(eq(appointments.ref, ref));
    expect(a!.programme).toBe("general");
    await runDueJobs();
    const [lead] = slixta().leads("+919876500014");
    expect(lead).toMatchObject({ pageLink: "http://localhost:3000/ahmedabad?utm_source=meta", fields: { _programme: "General consultation" } });
    expect(String(lead!.fields._resumeUrl)).toMatch(/\/ahmedabad\?t=/);

    await expect(submitDetails(details({ mobile: "9876500015", programme: "nope" }))).rejects.toMatchObject({ code: "unknown_programme" });
  });
});

describe("no payment within 15 minutes", () => {
  it("expires the hold, sets Checkout Abandoned and tells Slixta once; a late payment still books", async () => {
    const { token, ref } = await submitDetails(details({ mobile: "9000000001", who: "Myself", theirName: "" }));
    await holdSlot(token, await firstSlot(token));
    const db = await getDb();
    const [a] = await db.select().from(appointments).where(eq(appointments.ref, ref));
    await db.update(appointments).set({ holdExpiresAt: new Date(Date.now() - 1000) }).where(eq(appointments.id, a!.id));

    await onPaymentTimeout(ref, a!.reservationId!);

    const [after] = await db.select().from(appointments).where(eq(appointments.ref, ref));
    expect(after!.status).toBe("expired");
    const [c] = await db.select().from(contacts).where(eq(contacts.id, a!.contactId));
    expect(c!.stage).toBe("abandoned_failed");

    await onPaymentTimeout(ref, a!.reservationId!); // the calendar's expiry event, after our timer
    await runDueJobs();
    const abandoned = slixta().interactions("+919000000001");
    expect(abandoned.map((i) => i.iType)).toEqual(["CHECKOUT ABANDONED"]);
    expect(abandoned[0]!.payload).toMatchObject({ _bookingRef: ref, _slotTime: a!.slotStart!.getTime() });
    expect(String(abandoned[0]!.payload._resumeUrl)).toContain("/ahmedabad/joints?t=");
    expect((await getBookingStatus(token)).screen).toBe("expired");

    // Visitor opens the resume link, picks a new time and pays: Slixta hears APPOINTMENT BOOKED.
    await holdSlot(token, await firstSlot(token, 1));
    await createPaymentOrder(token, { promotional: false });
    await completeMockPayment(token, "success");
    await runDueJobs();
    expect(slixta().interactions("+919000000001").map((i) => i.iType)).toEqual(["CHECKOUT ABANDONED", "APPOINTMENT BOOKED"]);
  });
});

describe("payment verification", () => {
  it("opens a Payment Issue and pauses automation when the amount does not match", async () => {
    const { token, ref } = await submitDetails(details({ mobile: "9000000002", who: "Myself", theirName: "" }));
    await holdSlot(token, await firstSlot(token, 2));
    const order = await createPaymentOrder(token, { promotional: false });
    await handlePaymentCaptured({ orderId: order.orderId, paymentId: "pay_x", amountPaise: 100, currency: "INR", source: "webhook" });

    const db = await getDb();
    const [a] = await db.select().from(appointments).where(eq(appointments.ref, ref));
    expect(a!.status).toBe("payment_pending");
    const issues = await db.select().from(paymentIssues).where(eq(paymentIssues.appointmentId, a!.id));
    expect(issues.map((i) => i.type)).toEqual(["webhook_mismatch"]);
    const [c] = await db.select().from(contacts).where(eq(contacts.id, a!.contactId));
    expect(c!.automationPaused).toBe(true);
    await runDueJobs();
    expect(slixta().interactions("+919000000002")).toHaveLength(0);
  });

  it("accepts a signed Razorpay webhook once and ignores the duplicate", async () => {
    const { token, ref } = await submitDetails(details({ mobile: "9000000003", who: "Myself", theirName: "" }));
    await holdSlot(token, await firstSlot(token, 3));
    const order = await createPaymentOrder(token, { promotional: false });
    const db = await getDb();
    const [a] = await db.select().from(appointments).where(eq(appointments.ref, ref));
    const body = JSON.stringify({
      event: "payment.captured",
      payload: {
        payment: {
          entity: { id: "pay_W1", order_id: order.orderId, amount: 50000, currency: "INR", status: "captured", method: "upi", notes: { lead_id: a!.contactId } },
        },
      },
    });
    const sig = createHmac("sha256", "rzp-webhook-secret").update(body).digest("hex");

    await expect(handleRazorpayWebhook(body, "bad", "evt_1")).rejects.toMatchObject({ code: "bad_signature" });
    expect(await handleRazorpayWebhook(body, sig, "evt_1")).toEqual({ duplicate: false });
    expect(await handleRazorpayWebhook(body, sig, "evt_1")).toEqual({ duplicate: true });

    const [paid] = await db.select().from(appointments).where(eq(appointments.ref, ref));
    expect(paid!.status).toBe("paid");
    const [p] = await db.select().from(payments).where(eq(payments.orderId, order.orderId));
    expect(p).toMatchObject({ status: "captured", paymentId: "pay_W1", method: "upi" });
  });
});

/** Razorpay as it behaves on an account without automatic capture: payments stop at "authorized". */
class AuthorizeOnlyRazorpay implements PaymentsClient {
  readonly mode = "live" as const;
  readonly keyId = "rzp_test_fake";
  readonly captured: string[] = [];
  private readonly orders = new Map<string, number>();
  private readonly paymentsById = new Map<string, RazorpayPayment>();

  async createOrder(input: { amountPaise: number; receipt: string }) {
    const id = `order_fake${this.orders.size + 1}`;
    this.orders.set(id, input.amountPaise);
    return { id, amount: input.amountPaise, currency: "INR", receipt: input.receipt };
  }
  authorize(orderId: string, paymentId: string): RazorpayPayment {
    const p: RazorpayPayment = { id: paymentId, order_id: orderId, amount: this.orders.get(orderId)!, currency: "INR", status: "authorized", method: "card" };
    this.paymentsById.set(paymentId, p);
    return { ...p };
  }
  async fetchPayment(id: string) {
    return { ...this.paymentsById.get(id)! };
  }
  async capturePayment(id: string, amountPaise: number) {
    const p = this.paymentsById.get(id)!;
    if (p.status !== "authorized") throw new Error("This payment has already been captured");
    if (amountPaise !== p.amount) throw new Error("Capture amount must be equal to the amount authorized");
    p.status = "captured";
    this.captured.push(id);
    return { ...p };
  }
}

describe("authorized payments (no automatic capture)", () => {
  let rzp: AuthorizeOnlyRazorpay;
  beforeAll(() => {
    rzp = new AuthorizeOnlyRazorpay();
    setIntegrations({ ...integrations(), payments: rzp });
  });
  afterAll(() => setIntegrations(null));

  it("checkout verification captures the payment, books the slot and tells Slixta", async () => {
    const { token, ref } = await submitDetails(details({ mobile: "9000000004", who: "Myself", theirName: "" }));
    await holdSlot(token, await firstSlot(token, 4));
    const order = await createPaymentOrder(token, { promotional: false });
    const pay = rzp.authorize(order.orderId, "pay_A1");
    const signature = createHmac("sha256", "rzp-key-secret").update(`${order.orderId}|${pay.id}`).digest("hex");

    const status = await verifyCheckoutPayment({ token, orderId: order.orderId, paymentId: pay.id, signature });
    expect(status.screen).toBe("done");
    expect(rzp.captured).toEqual(["pay_A1"]);

    const db = await getDb();
    const [a] = await db.select().from(appointments).where(eq(appointments.ref, ref));
    expect(a!.status).toBe("paid");
    await runDueJobs();
    expect(slixta().interactions("+919000000004").map((i) => i.iType)).toEqual(["APPOINTMENT BOOKED"]);

    // A second verify (page reload) changes nothing.
    await verifyCheckoutPayment({ token, orderId: order.orderId, paymentId: pay.id, signature });
    expect(rzp.captured).toEqual(["pay_A1"]);
  });

  it("the payment.authorized webhook captures it when the guest closed the page", async () => {
    const { token, ref } = await submitDetails(details({ mobile: "9000000005", who: "Myself", theirName: "" }));
    await holdSlot(token, await firstSlot(token, 5));
    const order = await createPaymentOrder(token, { promotional: false });
    const pay = rzp.authorize(order.orderId, "pay_A2");
    const send = (event: string, status: string, eventId: string) => {
      const body = JSON.stringify({ event, payload: { payment: { entity: { ...pay, status } } } });
      return handleRazorpayWebhook(body, createHmac("sha256", "rzp-webhook-secret").update(body).digest("hex"), eventId);
    };

    await send("payment.authorized", "authorized", "evt_A2_auth");
    // Razorpay then sends payment.captured for the capture we made: no second booking.
    await send("payment.captured", "captured", "evt_A2_cap");
    expect(rzp.captured).toEqual(["pay_A1", "pay_A2"]);

    const db = await getDb();
    const [a] = await db.select().from(appointments).where(eq(appointments.ref, ref));
    expect(a!.status).toBe("paid");
    await runDueJobs();
    expect(slixta().interactions("+919000000005").map((i) => i.iType)).toEqual(["APPOINTMENT BOOKED"]);
  });
});
