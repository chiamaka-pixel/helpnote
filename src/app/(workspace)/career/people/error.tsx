"use client";

import Link from "next/link";
import { Alert } from "@/components/ui/feedback";

export default function DirectoryError() {
  return <div className="ws-page"><Alert tone="error" title="Could not open this directory record" announce="assertive">
    <Link href="/career/people">Return to the directory</Link>
  </Alert></div>;
}
