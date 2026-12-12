"use client";

// Pick for me was folded into Ask Giddit (owner, Dec 12: one way to do one thing). Old links land here and open it.
import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function Moved() {
  const router = useRouter();
  useEffect(() => { router.replace("/train?ask="); }, [router]);
  return <div className="screen" aria-busy="true" />;
}
