"use client";

// Calendar lives in You → History (owner, Dec 12: one way to do one thing). Old links land here there.
import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function Moved() {
  const router = useRouter();
  useEffect(() => { router.replace("/progress"); }, [router]);
  return <div className="screen" aria-busy="true" />;
}
