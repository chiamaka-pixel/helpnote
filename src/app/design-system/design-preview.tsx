import type { CSSProperties, ReactNode } from "react";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { AppearanceSelect } from "@/components/appearance-select";
import { BrandMark, Wordmark, brandStatement } from "@/components/brand";
import { FormSample, ButtonSamples, OverlaySamples, FeedbackSamples } from "./samples";
import styles from "./preview.module.css";

const sections = [
  ["colour", "Colour"],
  ["type", "Typography"],
  ["spacing", "Spacing"],
  ["controls", "Controls"],
  ["feedback", "Feedback"],
  ["overlays", "Overlays"],
] as const;

const neutrals = [
  ["Canvas", "canvas"], ["Surface", "surface"], ["Elevated", "elevated"], ["Hover", "hover"],
  ["Border", "border"], ["Strong border", "border-strong"], ["Primary text", "text"], ["Secondary text", "text-secondary"],
  ["Muted text", "text-muted"], ["Primary action", "primary"], ["Focus", "focus"], ["Selection", "selection"],
] as const;

const semantic = [
  ["Success", "success"], ["Warning", "warning"], ["Error", "error"],
  ["Recording", "recording"], ["Information", "information"],
] as const;

const typeSamples = [
  { label: "Display", size: "40–64 px", example: "Capture a thought.", className: styles.typeDisplay },
  { label: "Page title", size: "28–40 px", example: "Your workspace", className: styles.typePage },
  { label: "Section", size: "20–24 px", example: "Working notes", className: styles.typeSection },
  { label: "Body", size: "16 px", example: "A sentence with room to breathe.", className: styles.typeBody },
  { label: "Secondary", size: "14 px", example: "Last edited this morning", className: styles.typeSecondary },
  { label: "Label", size: "14 px", example: "Note title", className: styles.typeLabel },
  { label: "Caption", size: "12 px", example: "Example caption", className: styles.typeCaption },
  { label: "Monospace", size: "13 px", example: "00:02:48", className: styles.typeMono },
];

const spacing = [
  ["1", 4], ["2", 8], ["3", 12], ["4", 16], ["5", 20],
  ["6", 24], ["8", 32], ["10", 40], ["12", 48], ["16", 64],
] as const;

function Section({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className={styles.section} aria-labelledby={`${id}-title`}>
      <div className={styles.sectionIntro}>
        <h2 id={`${id}-title`}>{title}</h2>
        <p>{description}</p>
      </div>
      <div className={styles.sectionBody}>{children}</div>
    </section>
  );
}

export function DesignPreview() {
  return (
    <div className={styles.preview} id="top">
      <a className={styles.skipLink} href="#preview-content">Skip to content</a>
      <header className={styles.masthead}>
        <div className={styles.mastheadInner}>
          <div className={styles.brandLockup}>
            <BrandMark />
            <Wordmark />
          </div>
          <AppearanceSelect className={styles.appearance} />
        </div>
      </header>

      <main id="preview-content" className={styles.content} tabIndex={-1}>
        <div className={styles.intro}>
          <div>
            <p className={styles.eyebrow}>Development preview</p>
            <h1>Design system</h1>
            <p className={styles.introText}>Visual foundations and working component examples for the HelpNote workspace.</p>
          </div>
          <blockquote className={styles.statement}>{brandStatement}</blockquote>
        </div>

        <nav className={styles.index} aria-label="On this page">
          {sections.map(([id, label]) => <a href={`#${id}`} key={id}>{label}</a>)}
          <ArrowDown aria-hidden="true" size={17} />
        </nav>

        <Section id="colour" title="Colour" description="Quiet surfaces and crisp typography. Functional colour is reserved for status.">
          <h3 className={styles.subhead}>Neutrals</h3>
          <ul className={styles.swatches}>
            {neutrals.map(([label, token]) => (
              <li key={token}>
                <div className={styles.swatch} style={{ backgroundColor: `var(--${token})` }} aria-hidden="true" />
                <strong>{label}</strong>
                <code>--{token}</code>
              </li>
            ))}
          </ul>
          <h3 className={styles.subhead}>Status</h3>
          <ul className={styles.swatches}>
            {semantic.map(([label, token]) => (
              <li key={token}>
                <div className={styles.swatch} style={{ backgroundColor: `var(--${token}-surface)` }} aria-hidden="true">
                  <span style={{ backgroundColor: `var(--${token})` }} />
                </div>
                <strong>{label}</strong>
                <code>--{token}</code>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="type" title="Typography" description="A system sans for the interface and reading, with fixed-width numerals for durations.">
          <dl className={styles.typeList}>
            {typeSamples.map(({ label, size, example, className }) => (
              <div className={styles.typeRow} key={label}>
                <dt>{label}<span>{size}</span></dt>
                <dd className={className}>{example}</dd>
              </div>
            ))}
          </dl>
        </Section>

        <Section id="spacing" title="Spacing" description="A 4 px base keeps controls compact and gives sections a clear rhythm.">
          <ul className={styles.spacingList} aria-label="Spacing scale in pixels">
            {spacing.map(([step, pixels]) => (
              <li key={step}>
                <span style={{ "--sample-space": `var(--space-${step})` } as CSSProperties} aria-hidden="true" />
                <code>{pixels}<span className="sr-only"> pixels</span></code>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="controls" title="Controls" description="Try the button states, or submit the sample form to see its validation.">
          <h3 className={styles.subhead}>Buttons</h3>
          <ButtonSamples />
          <h3 className={styles.subhead}>Form controls</h3>
          <FormSample />
        </Section>

        <Section id="feedback" title="Feedback" description="Status, empty and loading states use different cues so their meaning is clear at a glance.">
          <FeedbackSamples />
        </Section>

        <Section id="overlays" title="Overlays" description="Menus, dialogs and tooltips support keyboard and pointer input.">
          <OverlaySamples />
        </Section>
      </main>

      <footer className={styles.footer}>
        <span>HelpNote design system</span>
        <a href="#top">Back to top <ArrowUpRight aria-hidden="true" size={16} /></a>
      </footer>
    </div>
  );
}
