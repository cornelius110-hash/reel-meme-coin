import { NextResponse } from "next/server";

// Mock data for rounds - replace with actual contract calls
const ROUNDS = [
  {
    id: 3,
    status: "voting", // brief, lottery, submit, generate, voting, assemble, complete
    theme: "Cyberpunk Cafe",
    description: "A neon-lit dystopian coffee shop where androids serve espresso to time travelers.",
    startDate: "2026-02-14T00:00:00Z",
    endDate: "2026-02-21T00:00:00Z",
    submissions: 24,
    voters: 156,
    burned: 240000,
    clips: [
      { id: 1, cid: "Qm...", votes: 45, author: "0x1234..." },
      { id: 2, cid: "Qm...", votes: 38, author: "0x5678..." },
      { id: 3, cid: "Qm...", votes: 32, author: "0x9abc..." },
    ],
  },
  {
    id: 2,
    status: "complete",
    theme: "Space Diner",
    description: "An intergalactic roadside diner serving alien delicacies.",
    startDate: "2026-02-07T00:00:00Z",
    endDate: "2026-02-14T00:00:00Z",
    submissions: 31,
    voters: 203,
    burned: 310000,
    movieCid: "QmMovie2...",
  },
  {
    id: 1,
    status: "complete",
    theme: "Underwater Office",
    description: "A corporate office submerged beneath the ocean.",
    startDate: "2026-01-31T00:00:00Z",
    endDate: "2026-02-07T00:00:00Z",
    submissions: 18,
    voters: 89,
    burned: 180000,
    movieCid: "QmMovie1...",
  },
];

export async function GET() {
  const currentRound = ROUNDS.find((r) => r.status !== "complete");
  const completedRounds = ROUNDS.filter((r) => r.status === "complete");

  return NextResponse.json({
    current: currentRound || null,
    completed: completedRounds,
    totalBurned: ROUNDS.reduce((acc, r) => acc + r.burned, 0),
    totalSubmissions: ROUNDS.reduce((acc, r) => acc + r.submissions, 0),
    totalVoters: ROUNDS.reduce((acc, r) => acc + r.voters, 0),
  });
}
