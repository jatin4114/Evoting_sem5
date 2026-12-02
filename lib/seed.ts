import type { Election, Voter } from "./types";

export const ELECTION_ID = "stu-council-2026";

const R = (day: number, h: number, m = 0) => Date.UTC(2026, 10, day, h, m);

export const seedElection: Election = {
  id: ELECTION_ID,
  title: "Student Council President 2026",
  description: "Elect the student council president for the 2026–27 academic year. One verified student, one vote.",
  candidates: [
    { id: "c-ananya", name: "Ananya Rao", tagline: "Open budgets, open doors", hue: 172 },
    { id: "c-kabir", name: "Kabir Singh", tagline: "Better labs, longer library hours", hue: 262 },
    { id: "c-ishita", name: "Ishita Verma", tagline: "Mental health first", hue: 330 },
    { id: "c-rohan", name: "Rohan Das", tagline: "More clubs, more events", hue: 32 },
  ],
  status: "live",
  startedAt: R(30, 9),
};

const NAMES = [
  "Aditi Sharma", "Arjun Nair", "Bhavya Jain", "Dev Malhotra", "Esha Kapoor", "Farhan Ali", "Gauri Iyer", "Harsh Patel",
  "Ira Menon", "Jay Kulkarni", "Kavya Reddy", "Laksh Bansal", "Meera Pillai", "Nikhil Joshi", "Ojas Gupta", "Pooja Shetty",
  "Rhea Thomas", "Sahil Khan", "Tara Bose", "Uday Mishra",
];

export const seedVoters: Voter[] = NAMES.map((name, i) => ({
  id: `v-${i + 1}`,
  name,
  studentId: `CS${String(2301 + i)}`,
  // a few still await verification so the admin queue isn't empty
  status: i >= 17 ? "pending" : "verified",
  registeredAt: R(29, 10 + Math.floor(i / 4), (i * 7) % 60),
}));

/** first 11 verified voters have already voted in the seeded chain */
export const SEED_VOTES: { voterId: string; candidateId: string }[] = [
  ["v-1", "c-ananya"], ["v-2", "c-kabir"], ["v-3", "c-ananya"], ["v-4", "c-ishita"], ["v-5", "c-ananya"], ["v-6", "c-rohan"],
  ["v-7", "c-kabir"], ["v-8", "c-ishita"], ["v-9", "c-ananya"], ["v-10", "c-kabir"], ["v-11", "c-ishita"],
].map(([voterId, candidateId]) => ({ voterId, candidateId }));
