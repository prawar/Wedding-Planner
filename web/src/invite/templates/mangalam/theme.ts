import type { Lang } from "../../schema";

/** "Mangalam": ivory paper, maroon ink, gold line-work, marigold accents. */
export const colors = {
  ivory: "#FBF6EC",
  paper: "#F4EBDA",
  maroon: "#6B1D2A",
  maroonDeep: "#4A1019",
  gold: "#B0843A",
  goldLight: "#E3C283",
  marigold: "#E8A23A",
  saffron: "#D9712B",
  leaf: "#5E7B4A",
  rose: "#D98A94",
  ink: "#3B2A26",
  inkSoft: "#6A5650",
};

export const fonts = {
  display: (lang: Lang) => (lang === "hi" ? '"Tiro Devanagari Hindi", serif' : '"Cormorant Garamond", serif'),
  deva: '"Tiro Devanagari Hindi", serif',
  body: '"Mukta", sans-serif',
};

/** Fixed labels for the template, in both languages. */
export const labels = {
  invocation: { en: "॥ श्री गणेशाय नमः ॥", hi: "॥ श्री गणेशाय नमः ॥" },
  open: { en: "Open invitation", hi: "निमंत्रण खोलें" },
  weddingInvitation: { en: "Wedding Invitation", hi: "शुभ विवाह निमंत्रण" },
  together: { en: "Together with their families", hi: "दोनों परिवारों की ओर से" },
  weds: { en: "weds", hi: "संग" },
  invite: { en: "request the honour of your presence at the wedding of", hi: "के शुभ विवाह में आप सादर आमंत्रित हैं" },
  celebrations: { en: "The Celebrations", hi: "मांगलिक कार्यक्रम" },
  directions: { en: "Directions", hi: "रास्ता देखें" },
  countdown: { en: "The auspicious day arrives in", hi: "शुभ घड़ी आने में शेष" },
  days: { en: "days", hi: "दिन" },
  hours: { en: "hours", hi: "घंटे" },
  minutes: { en: "minutes", hi: "मिनट" },
  seconds: { en: "seconds", hi: "सेकंड" },
  awaiting: { en: "We await your presence", hi: "आपकी उपस्थिति की प्रतीक्षा में" },
  rsvp: { en: "RSVP", hi: "संपर्क" },
  withLove: { en: "With love", hi: "सप्रेम" },
  share: { en: "Share on WhatsApp", hi: "व्हाट्सऐप पर भेजें" },
  scroll: { en: "Scroll", hi: "नीचे देखें" },
} as const;
