import { inviteSchema, type Invite } from "./schema";

// Sample data only. Names, venues and phone numbers are made up.
export const sampleInvite: Invite = inviteSchema.parse({
  slug: "sample",
  templateId: "mangalam",
  bride: {
    name: { en: "Meera Sharma", hi: "मीरा शर्मा" },
    parents: { en: "Daughter of Smt. Sunita & Shri Rajesh Sharma", hi: "सुपुत्री श्रीमती सुनीता एवं श्री राजेश शर्मा" },
  },
  groom: {
    name: { en: "Aarav Verma", hi: "आरव वर्मा" },
    parents: { en: "Son of Smt. Kavita & Shri Anil Verma", hi: "सुपुत्र श्रीमती कविता एवं श्री अनिल वर्मा" },
  },
  blessings: {
    en: "With the blessings of Smt. Shanti Devi & Late Shri Hari Prasad Sharma",
    hi: "श्रीमती शांति देवी एवं स्व. श्री हरि प्रसाद शर्मा के आशीर्वाद से",
  },
  city: { en: "Jaipur", hi: "जयपुर" },
  weddingDate: "2027-02-14T19:30:00+05:30",
  events: [
    { id: "mehendi", kind: "mehendi", name: { en: "Mehendi", hi: "मेहंदी" }, startsAt: "2027-02-12T16:00:00+05:30", venue: { en: "Sharma Residence, Jaipur", hi: "शर्मा निवास, जयपुर" }, mapsUrl: "https://maps.google.com/?q=Jaipur" },
    { id: "haldi", kind: "haldi", name: { en: "Haldi", hi: "हल्दी" }, startsAt: "2027-02-13T10:00:00+05:30", venue: { en: "Sharma Residence, Jaipur", hi: "शर्मा निवास, जयपुर" }, mapsUrl: "https://maps.google.com/?q=Jaipur" },
    { id: "sangeet", kind: "sangeet", name: { en: "Sangeet", hi: "संगीत" }, startsAt: "2027-02-13T19:00:00+05:30", venue: { en: "Royal Garden Lawns, Jaipur", hi: "रॉयल गार्डन लॉन्स, जयपुर" }, mapsUrl: "https://maps.google.com/?q=Jaipur" },
    { id: "wedding", kind: "wedding", name: { en: "Wedding", hi: "शुभ विवाह" }, startsAt: "2027-02-14T19:30:00+05:30", venue: { en: "Royal Garden Lawns, Jaipur", hi: "रॉयल गार्डन लॉन्स, जयपुर" }, mapsUrl: "https://maps.google.com/?q=Jaipur" },
  ],
  contacts: [
    { name: { en: "Rajesh Sharma", hi: "राजेश शर्मा" }, phone: "+91 90000 00001" },
    { name: { en: "Anil Verma", hi: "अनिल वर्मा" }, phone: "+91 90000 00002" },
  ],
  withLove: { en: "The Sharma & Verma families", hi: "समस्त शर्मा एवं वर्मा परिवार" },
});
