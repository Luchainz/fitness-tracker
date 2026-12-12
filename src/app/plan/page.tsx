"use client";

// Build my week was folded into Ask Giddit (owner, Dec 12: one way to do one thing). Old links land here and open it.
import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function Moved() {
  const router = useRouter();
  useEffect(() => { router.replace(`/train?ask=${encodeURIComponent("Plan my week of workouts")}`); }, [router]);
  return <div className="screen" aria-busy="true" />;
}
