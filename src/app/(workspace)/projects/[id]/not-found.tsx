import Link from "next/link";
import { PageIntro } from "@/components/workspace/shared";

export default function ProjectNotFound() {
  return <div className="ws-page">
    <PageIntro title="Project unavailable" description="This project could not be found in your workspace." />
    <Link className="hn-button" data-variant="outline" href="/projects">Back to projects</Link>
  </div>;
}
