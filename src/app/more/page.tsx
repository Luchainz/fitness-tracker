"use client";

// More lives at the bottom of the You tab (owner, Dec 12). Old links land here there.
import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function Moved() {
  const router = useRouter();
  useEffect(() => { router.replace("/you#more"); }, [router]);
  return <div className="screen" aria-busy="true" />;
}
