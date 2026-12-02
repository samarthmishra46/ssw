import type { Centre, Programme } from "./types";

export type { Centre, IamCentreSettings, Programme, Practitioner, Proof } from "./types";

// ---------------------------------------------------------------------------
// Centres
// ---------------------------------------------------------------------------

export const centres: Record<string, Centre> = {
  ahmedabad: {
    slug: "ahmedabad",
    code: "AHM",
    name: "Sri Sri Wellbeing Ahmedabad",
    city: "Ahmedabad",
    shortAddress: "Shivranjani Cross Road, Ambawadi",
    fullAddress:
      "Sri Sri Wellbeing Centre, Shivranjani Cross Road, Near Pintu Garment, Ambawadi, Ahmedabad, Gujarat 380015",
    hours: "Open 9:30 am to 6:30 pm · Closed on Tuesdays",
    receptionPhone: "8511606276",
    // TODO: brand WhatsApp number (connected in Slixta).
    whatsappNumber: "918511606276",
    mapUrl: "https://www.google.com/maps/search/?api=1&query=Sri+Sri+Wellbeing+Shivranjani+Cross+Road+Ambawadi+Ahmedabad",
    feeInr: 500,
    languages: ["Gujarati", "Hindi", "English"],
    slixtaOwnerId: null,
    calendarService: "nadi-pariksha",
    bookingWindowDays: 14,
    // Doctors, fees and slots come from I AM. Code confirmed on the staging key (GET /centres/).
    // In-centre doctors only (client, 27 Nov). IAM_MODES_AHM=offline,online brings online back, e.g. on staging.
    iam: {
      centreCode: "ssw_ahmedabad",
      modes: ["offline"],
      expertType: "doctor",
      preferredDurationMinutes: 30,
    },
  },
};

export function getCentre(slug: string): Centre | undefined {
  return centres[slug];
}

export function getCentreByCode(code: string): Centre | undefined {
  return Object.values(centres).find((c) => c.code === code.toUpperCase());
}

// ---------------------------------------------------------------------------
// Shared copy
// ---------------------------------------------------------------------------

/** FAQ answer and the top of the refund policy page. Wording confirmed with SSW (2 Dec). */
export const REFUND_POLICY_SHORT =
  "The ₹500 fee is non-refundable once your appointment is confirmed. You can move your slot by calling reception on 8511606276.";

/** Shown wherever the consultation fee is named. The guest still pays the doctor's fee from I AM. */
export const FEE_LINE = "Nadi Pariksha consultation: ₹500";

export const commonFaq: [string, string][] = [
  [
    "What is Nadi Pariksha?",
    "A traditional Ayurvedic pulse reading. Our Ayurveda doctors use it to understand your body's constitution and balance.",
  ],
  ["Do I have to start a treatment that day?", "No. You leave with a plan and decide in your own time."],
  [
    "Should I stop my current medicines?",
    "No. Please continue anything your own doctor has prescribed, and bring the list with you. Any change should be discussed with your physician.",
  ],
  ["What if I need to change my time?", "Call reception on 8511606276 and they'll move your slot."],
  ["Is the fee refundable?", REFUND_POLICY_SHORT],
  [
    "Can I come for a long-standing concern?",
    "Yes. Many guests come with concerns they've had for a long time. The vaidya first understands your body through Nadi Pariksha, then suggests a plan that suits you. Every person's experience is different.",
  ],
  [
    "Who can come for a consultation?",
    "Adults and elders of any age. Every plan is made after the vaidya's assessment. For anyone under 18, a parent or guardian stays with them.",
  ],
];

export const disclaimer =
  "All services at Sri Sri Wellbeing are provided based on a qualified doctor's assessment and recommendation. Individual experiences vary. These are traditional Ayurvedic wellness services and are not a substitute for medical treatment. For any diagnosed medical condition, please consult your physician.";

export const availabilityNote =
  "Some therapies may not be available at every centre. The therapies offered vary by location. Please check directly with your chosen centre for availability.";

// ---------------------------------------------------------------------------
// Programmes (ported from SSW_Ahmedabad_NadiPariksha_MASTER.html)
// ---------------------------------------------------------------------------

const HOURS = "Open 9:30 am to 6:30 pm · Closed on Tuesdays";

export const programmes: Record<string, Programme> = {
  joints: {
    slug: "joints",
    concern: "joints",
    label: "Knees · Back · Joints",
    concernLabel: "Knees, back & joints",
    navLabel: "Joints & back",
    summary:
      "Discomfort in your knees, back or joints? The doctor listens to how you sit, walk and work, reads your pulse, and explains a plan in plain words.",
    metaTitle: "Nadi Pariksha for knees, back and joints · Sri Sri Wellbeing Ahmedabad",
    metaDescription:
      "Meet our Ayurveda vaidya about what's troubling your knees, back or joints. Book a Nadi Pariksha consultation, Ambawadi, Ahmedabad.",
    head: "When the stairs make you stop and think, it's worth a meet with our Ayurveda expert.",
    sub: "Meet our Ayurveda vaidya, who listens first. Share what's troubling your knees, back or joints, and get a clear plan in simple words.",
    small: `${HOURS} · Consult in Gujarati, Hindi or English`,
    bullets: [
      FEE_LINE,
      // "About [__] minutes with our Ayurveda vaidya": hidden until SSW confirms the duration.
      "No pressure to start any treatment",
      "Sri Sri Wellbeing Ahmedabad, Shivranjani Cross Road, Ambawadi",
    ],
    who: ["Myself", "My parent", "Someone else"],
    moment: [
      "Holding the railing before the first step. Getting up from the floor after puja with a hand on one knee. Rubbing balm on the same knee, night after night.",
      "Most people learn to live around it. Our doctors start by listening: how you sit, walk and work, and when the discomfort shows up.",
    ],
    momentImage: {
      src: "/images/moment-joints.jpg",
      position: "55% 40%",
      alt: "A hand resting on a wooden stair railing in morning light",
    },
    steps: [
      ["We listen first.", "The doctor asks about your day, how you sit, walk and work, and when the discomfort shows up."],
      [
        "Nadi Pariksha and a movement check.",
        "A traditional pulse reading, then a look at how your knees, back and joints move.",
      ],
      [
        "Your plan, explained.",
        "What the doctor sees, in plain words, and what to do next: therapies, osteopathy where it fits, food and routine.",
      ],
      ["You decide.", "No pressure to start anything that day."],
    ],
    aside: {
      heading: "Booking for a parent?",
      body: "Many guests are booked by a son or daughter. Book in your name and add your parent's name in the form. Women therapists look after women guests.",
      button: "Book for my parent",
      pick: "My parent",
    },
    why: [
      "Every plan starts with a doctor's assessment",
      "Ayurveda and osteopathy under one roof, under a doctor's guidance",
      "Women therapists for women guests",
    ],
    faq: [
      [
        "What happens in the consultation?",
        `The doctor talks with you about your concern and routine, does a Nadi Pariksha (pulse reading), and explains a plan.`,
      ],
      ["Can I book for my parent?", "Yes. Choose who the consultation is for in the form."],
    ],
    safety:
      "If your pain is sudden and severe, follows an injury, or comes with fever, numbness, weakness or chest pain, please see a doctor or visit a hospital first.",
    showAvailabilityNote: true,
  },

  sleep: {
    slug: "sleep",
    concern: "sleep",
    label: "Sleep · Stress · Relaxation",
    concernLabel: "Sleep, stress & relaxation",
    navLabel: "Sleep & stress",
    summary:
      "Body tired, mind still running? A look at your food, routine and stress, with relaxation therapy if the doctor feels it suits you.",
    metaTitle: "Nadi Pariksha for sleep and stress · Sri Sri Wellbeing Ahmedabad",
    metaDescription:
      "Body tired, but the mind keeps running? Meet our Ayurveda vaidya for a Nadi Pariksha and a daily routine that suits you. Book online, Ambawadi, Ahmedabad.",
    head: "Body tired, but the mind keeps running? Time to meet your Ayurveda vaidya.",
    sub: "Meet our Ayurveda vaidya for a Nadi Pariksha, a daily routine that suits you, and relaxation therapy if the vaidya feels it is right for you.",
    small: `${HOURS} · Consult in Gujarati, Hindi or English`,
    bullets: [
      FEE_LINE,
      // "About [__] minutes with our Ayurveda vaidya": hidden until SSW confirms the duration.
      "Relaxation therapy on the doctor's advice",
      "Sri Sri Wellbeing Ahmedabad, Shivranjani Cross Road, Ambawadi",
    ],
    who: ["Myself", "Someone else"],
    moment: [
      "Lying awake at 2 or 3 am, thinking about tomorrow. The body is tired, but the mind doesn't stop. Waking up feeling like you never slept.",
      "Good sleep keeps you going, for work and for family. In Ayurveda, your daily routine (dinacharya), food and stress all affect your sleep. Our vaidya looks at all of them, not just the hours you sleep.",
    ],
    momentImage: {
      src: "/images/moment-sleep.jpg",
      position: "40% 60%",
      alt: "A bedside at night with a lamp and tomorrow's to-do list on the bed",
    },
    steps: [
      ["We understand your routine.", "When you eat, when you put the phone down, and how your day and evening go."],
      ["Nadi Pariksha.", "A traditional pulse reading to understand your constitution."],
      ["A routine that fits your life.", "Simple changes for the evening and the morning that a busy week can hold."],
      [
        "Relaxation therapy, if it suits you.",
        "Abhyanga (a full-body warm oil massage) or Shirodhara (warm oil poured in a slow stream over the forehead), as the doctor advises. How many sittings suit your body is decided with the doctor.",
      ],
    ],
    aside: null,
    why: [
      "Every plan starts with a doctor's assessment",
      "A routine you can follow on a busy day, not just a list of rules",
      "Women therapists for women guests",
    ],
    faq: [
      [
        "What happens in the consultation?",
        `The doctor talks with you about your sleep, food and routine, does a Nadi Pariksha (pulse reading), and explains a plan.`,
      ],
      // "Can I have a relaxation therapy on the same visit?": hidden until SSW sends the answer.
      [
        "What is Shirodhara?",
        "A traditional therapy in which warm oil is poured in a slow, steady stream over the forehead while you lie down in a quiet room.",
      ],
    ],
    safety:
      "This consultation supports rest and daily routine. It is not a replacement for mental health care. If you are feeling persistently low or finding it hard to cope, please speak to a doctor or a mental health professional.",
    showAvailabilityNote: true,
  },

  women: {
    slug: "women",
    concern: "women",
    label: "Women's wellness",
    concernLabel: "Women's wellness",
    navLabel: "Women's wellness",
    summary: "Your food, sleep, stress and routine, looked at together in one private consultation with our Ayurveda vaidya.",
    metaTitle: "Women's wellness consultation · Sri Sri Wellbeing Ahmedabad",
    metaDescription:
      "Confused by advice online? Meet our Ayurveda vaidya about your food, sleep, stress and routine. Private Nadi Pariksha consultation, Ahmedabad.",
    head: "Confused by advice online? Meet our Ayurveda vaidya for a plan made for you.",
    sub: "A private consultation. Your food, sleep, stress and routine, looked at together.",
    small: "Women vaidyas and women therapists · Open 9:30 am to 6:30 pm, closed on Tuesdays · Gujarati, Hindi or English",
    bullets: [
      FEE_LINE,
      // "About [__] minutes with our Ayurveda vaidya": hidden until SSW confirms the duration.
      "Private, with no pressure",
      "Sri Sri Wellbeing Ahmedabad, Shivranjani Cross Road, Ambawadi",
    ],
    who: ["Myself", "My daughter", "Someone else"],
    moment: [
      "Searching online late at night. One website says eat this, another says never. Skipped breakfasts, late nights, and a body that feels tired in a way that's hard to explain.",
      "One meeting with an Ayurveda vaidya is clearer than ten websites.",
    ],
    momentImage: {
      src: "/images/moment-women.jpg",
      position: "55% 50%",
      alt: "Hands holding a phone in bed late at night beside a cup of herbal tea",
    },
    steps: [
      ["Time to meet your vaidya.", "The doctor listens to how your days, meals and sleep really go."],
      ["Nadi Pariksha.", "A traditional pulse reading to understand your constitution (prakriti)."],
      [
        "A plan built around your day.",
        "Food, routine and rest guidance you can actually follow, and therapies if the doctor recommends them.",
      ],
      [
        "In private.",
        "Your consultation takes place in private, and your details are handled as set out in our Privacy Policy.",
      ],
    ],
    aside: {
      heading: "Booking for your daughter?",
      body: "Book in your name and add hers in the form. If she is 18 or older, she can see the doctor on her own if she prefers, and you're welcome to wait with us. If she is under 18, a parent or guardian stays with her throughout the consultation.",
      button: "Book for my daughter",
      pick: "My daughter",
    },
    why: [
      "Every plan starts with a doctor's assessment",
      "Private consultations, with time to talk",
      "Women therapists for women guests",
      "A plan built around your day, not someone else's",
    ],
    faq: [
      [
        "Will I see a woman doctor?",
        "Yes. Our Ahmedabad centre has women Nadi Pariksha vaidyas. You can mention your preference when you book.",
      ],
      [
        "What happens in the consultation?",
        `The doctor talks with you about your food, sleep, stress and routine, does a Nadi Pariksha (pulse reading), and explains a plan.`,
      ],
      ["Can someone come with me?", "Yes. Family can sit in with you or wait with us, as you prefer."],
    ],
    safety:
      "This consultation focuses on lifestyle, food and routine through Ayurveda, and is not a replacement for gynaecological care. Please continue any treatment your own doctor has prescribed.",
    showAvailabilityNote: false,
  },
};

/** Which programmes each centre offers. */
export const centreProgrammes: Record<string, string[]> = {
  ahmedabad: ["joints", "sleep", "women"],
};

export function getProgramme(slug: string): Programme | undefined {
  return programmes[slug];
}

/** Programmes offered at a centre, in display order. */
export function programmesFor(centreSlug: string): Programme[] {
  return (centreProgrammes[centreSlug] ?? []).map((slug) => programmes[slug]).filter((p): p is Programme => !!p);
}

/**
 * "Other" in the centre page's Concern dropdown: a consultation at the centre with no concern
 * page of its own. Stored as the booking's programme; its links go to the centre page.
 */
export const GENERAL_CONCERN = "general";

/** One choice in the booking form's Concern dropdown. */
export type ConcernOption = { slug: string; label: string; who: string[] };

/** The centre page's Concern dropdown: each concern page, then "Other". */
export function concernOptions(centreSlug: string): ConcernOption[] {
  return [
    ...programmesFor(centreSlug).map((p) => ({ slug: p.slug, label: p.concernLabel, who: p.who })),
    { slug: GENERAL_CONCERN, label: "Other", who: ["Myself", "My parent", "Someone else"] },
  ];
}

/** Can this centre take a booking for this programme (a concern page, or "Other")? */
export function isBookable(centreSlug: string, programme: string): boolean {
  return programme === GENERAL_CONCERN ? !!centreProgrammes[centreSlug] : !!centreProgrammes[centreSlug]?.includes(programme);
}

/** Name of a booking's programme for staff and the CRM, e.g. "Knees · Back · Joints". */
export function programmeLabel(slug: string): string {
  return getProgramme(slug)?.label ?? (slug === GENERAL_CONCERN ? "General consultation" : slug);
}

/** Page that holds a booking's form: the concern page, or the centre page for "Other". */
export function programmePath(centreSlug: string, programme: string): string {
  return programme === GENERAL_CONCERN || !getProgramme(programme) ? `/${centreSlug}` : `/${centreSlug}/${programme}`;
}

/** Where unknown addresses are sent until other cities have pages. */
export const DEFAULT_CENTRE = "ahmedabad";

/** Copy for a centre's own page (/ahmedabad), which links to its programme pages. */
export const centreHub = {
  tag: "Ayurveda consultations",
  head: (city: string) => `Meet an Ayurveda vaidya in ${city} who listens first.`,
  sub: "Every consultation starts with a Nadi Pariksha (pulse reading). The vaidya understands your concern and explains a clear plan in simple words. Nadi Pariksha consultation: ₹500.",
  concernsHeading: "What would you like help with?",
  concernsIntro: "Pick the one closest to what you're feeling, or read more about each.",
  bullets: (c: Centre) => [FEE_LINE, "No pressure to start any treatment", `${c.name}, ${c.shortAddress}`],
  steps: [
    ["We listen first.", "The doctor asks about your concern, your day and your routine."],
    ["Nadi Pariksha.", "A traditional pulse reading, at the heart of an Ayurvedic assessment."],
    ["Your plan, explained.", "What the doctor sees, in plain words, and what to do next."],
    ["You decide.", "No pressure to start anything that day."],
  ] as [string, string][],
  why: [
    "Every plan starts with a doctor's assessment",
    "Nadi Pariksha consultation: ₹500, shown before you pay",
    "Consult in Gujarati, Hindi or English",
  ],
};

export function allCentres(): { centre: string }[] {
  return Object.keys(centreProgrammes).map((centre) => ({ centre }));
}

export function allLandingPages(): { centre: string; programme: string }[] {
  return Object.entries(centreProgrammes).flatMap(([centre, list]) => list.map((programme) => ({ centre, programme })));
}

export const shared = {
  hero: {
    src: "/images/hero.jpg",
    alt: "Nadi Pariksha: an Ayurvedic doctor's fingertips reading the pulse at a guest's wrist",
    position: "50% 45%",
    positionMobile: "72% 0%",
  },
  journeyImage: "/images/journey.jpg",
  whyImage: "/images/why.jpg",
  // Registered office address: added when SSW sends it.
  company: "Sri Sri Wellbeing is operated by Sriveda Sattva Private Limited.",
  tagline: "Ayurveda care, guided by a vaidya.",
};
