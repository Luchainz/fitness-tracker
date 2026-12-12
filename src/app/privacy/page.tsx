"use client";

// Privacy (owner, Dec 12): plain words on what GIDDIT keeps and where it goes. Linked from sign-up and Settings.
// This states what the app does today; the owner reviews the wording before a wider launch.
import Link from "next/link";
import { BackButton, Screen } from "@/components/Chrome";

export default function Privacy() {
  return <Screen tabs={false} needsProfile={false}>{() => <Body />}</Screen>;
}

const SECTIONS: [string, string][] = [
  ["On your phone", "Your workouts, food log, journal and settings are saved on this device. If you sign in, they're also saved to your GIDDIT account so they sync between your devices."],
  ["Friends", "Friends only see what you allow in Settings > Privacy: past workouts, badges and plans. You can turn each one off."],
  ["Giddit, your trainer", "When you talk to Giddit, what you say and the details he needs to answer (like your recent workouts, goals and food log) are sent to our AI provider to write his reply. Giddit only knows your own data. He never shares one person's details with another."],
  ["Help Giddit learn", "If you turn on Help Giddit learn in Settings, GIDDIT saves anonymous totals about plans (for example, level, plan length and days per week) to improve suggestions for everyone. These totals never include your name, email, weight, notes or anything that identifies you, and no one can see another person's details. You can turn it off any time in Settings."],
  ["Food numbers", "When you search or scan a food, the name or barcode is looked up in USDA FoodData Central and Open Food Facts. Nothing else about you is sent."],
  ["Deleting your data", "At the bottom of Settings, Delete my account removes your account and everything saved to it. Not signed in? Erase this device's data does the same on your phone."],
];

function Body() {
  return (
    <>
      <div className="head">
        <BackButton />
        <h1 className="title grow">Privacy</h1>
      </div>
      <p className="muted" style={{ margin: 0 }}>What GIDDIT keeps, and where it goes, in plain words.</p>
      {SECTIONS.map(([t, body]) => (
        <section key={t} className="card" style={{ gap: 6 }}>
          <b>{t}</b>
          <span className="small" style={{ lineHeight: 1.5 }}>{body}</span>
        </section>
      ))}
      <Link className="link small" href="/profile">Settings ›</Link>
    </>
  );
}
