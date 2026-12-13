"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { AlignLeft, AlignJustify, FileText, Info, MoreHorizontal, Plus } from "lucide-react";
import { Button, IconButton } from "@/components/ui/button";
import { Alert, Badge, EmptyState, Separator, Skeleton } from "@/components/ui/feedback";
import { Checkbox, FieldDescription, FieldError, FormLabel, Select, Switch, Textarea, TextInput } from "@/components/ui/fields";
import { Dialog, DialogClose, DropdownItem, DropdownMenu, DropdownSeparator, Tooltip } from "@/components/ui/overlays";
import styles from "./preview.module.css";

export function ButtonSamples() {
  const [message, setMessage] = useState("Choose a button to preview its response.");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!busy) return;
    const timer = window.setTimeout(() => {
      setBusy(false);
      setMessage("Loading example complete.");
    }, 900);
    return () => window.clearTimeout(timer);
  }, [busy]);

  return (
    <div>
      <div className={styles.actions}>
        <Button onClick={() => setMessage("Primary action selected.")}><Plus aria-hidden="true" /> Primary</Button>
        <Button variant="secondary" onClick={() => setMessage("Secondary action selected.")}>Secondary</Button>
        <Button variant="outline" onClick={() => setMessage("Outline action selected.")}>Outline</Button>
        <Button variant="ghost" onClick={() => setMessage("Ghost action selected.")}>Ghost</Button>
        <Button variant="destructive" onClick={() => setMessage("Destructive action selected in the preview.")}>Destructive</Button>
        <Button variant="outline" disabled>Disabled</Button>
        <Button variant="secondary" loading={busy} onClick={() => { setMessage("Loading example…"); setBusy(true); }}>
          Show loading
        </Button>
      </div>
      <p className={styles.sampleStatus} role="status">{message}</p>
    </div>
  );
}

export function FormSample() {
  const titleRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState(false);
  const [message, setMessage] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = titleRef.current;
    if (title && !title.value.trim()) {
      setError(true);
      setMessage("");
      title.focus();
      return;
    }

    setError(false);
    setMessage("Example validated.");
  }

  return (
    <form className={styles.sampleForm} onSubmit={submit} onReset={() => { setError(false); setMessage(""); }} noValidate>
      <div className={styles.formField}>
        <FormLabel htmlFor="sample-title">Note title</FormLabel>
        <TextInput id="sample-title" name="title" ref={titleRef} placeholder="e.g. Reading notes" required
          aria-invalid={error || undefined} aria-describedby={error ? "sample-title-error sample-title-hint" : "sample-title-hint"}
          onChange={() => { setError(false); setMessage(""); }}
        />
        {error && <FieldError id="sample-title-error" role="alert">Enter a note title.</FieldError>}
        <FieldDescription id="sample-title-hint">This form demonstrates validation only.</FieldDescription>
      </div>
      <div className={styles.formField}>
        <FormLabel htmlFor="sample-format">Format</FormLabel>
        <Select id="sample-format" name="format" defaultValue="note">
          <option value="note">Note</option>
          <option value="checklist">Checklist</option>
        </Select>
      </div>
      <div className={`${styles.formField} ${styles.fullRow}`}>
        <FormLabel htmlFor="sample-description">Description</FormLabel>
        <Textarea id="sample-description" name="description" placeholder="Add a short description…" rows={3} />
      </div>
      <div className={styles.toggleRows}>
        <label className={styles.toggle}><Checkbox name="follow-up" /> Mark for follow-up</label>
        <label className={styles.toggle}><Switch name="reminder" /> Include reminder</label>
      </div>
      <div className={`${styles.actions} ${styles.fullRow}`}>
        <Button type="submit">Validate example</Button>
        <Button type="reset" variant="ghost">Reset</Button>
        <p className={styles.inlineStatus} role="status">{message}</p>
      </div>
    </form>
  );
}

export function FeedbackSamples() {
  return (
    <div className={styles.feedback}>
      <div className={styles.actions} role="group" aria-label="Badge examples">
        <Badge>Draft</Badge>
        <Badge tone="success">Complete</Badge>
        <Badge tone="warning">Needs review</Badge>
        <Badge tone="error">Failed</Badge>
        <Badge tone="recording">Recording</Badge>
        <Badge tone="information">Outline</Badge>
      </div>
      <div className={styles.feedbackStates}>
        <EmptyState icon={<FileText size={20} />} title="No notes yet">
          A saved note will appear here.
        </EmptyState>
        <div className={styles.skeletonDemo} role="status" aria-label="Loading preview">
          <Skeleton />
          <Skeleton />
          <Skeleton />
        </div>
      </div>
      <Separator />
      <div className={styles.alerts}>
        <Alert title="Offline example">Saved work becomes available when you reconnect.</Alert>
        <Alert tone="error" title="Upload interrupted">Check the connection before trying again.</Alert>
      </div>
    </div>
  );
}

export function OverlaySamples() {
  const [message, setMessage] = useState("Choose an overlay to try it.");
  const [compact, setCompact] = useState(false);

  return (
    <>
      <div className={styles.actions}>
        <Dialog
          trigger={<Button variant="outline">Open dialog</Button>}
          title="Dialog example"
          description="Confirm or dismiss this example. Press Escape to close it and return to the trigger."
          footer={
            <>
              <DialogClose asChild><Button variant="ghost">Cancel</Button></DialogClose>
              <DialogClose asChild><Button onClick={() => setMessage("Dialog confirmed.")}>Confirm</Button></DialogClose>
            </>
          }
        />
        <DropdownMenu trigger={<Button variant="secondary"><MoreHorizontal aria-hidden="true" /> View options</Button>}>
          <DropdownItem onSelect={() => { setCompact(false); setMessage("Comfortable spacing selected."); }}>
            <AlignJustify aria-hidden="true" size={16} /> Comfortable
          </DropdownItem>
          <DropdownItem onSelect={() => { setCompact(true); setMessage("Compact spacing selected."); }}>
            <AlignLeft aria-hidden="true" size={16} /> Compact
          </DropdownItem>
          <DropdownSeparator />
          <DropdownItem disabled>Workspace default</DropdownItem>
        </DropdownMenu>
        <Tooltip label="Show a preview hint">
          <IconButton aria-label="Preview hint" variant="outline" onClick={() => setMessage("You can use Tab to reach the overlay triggers.")}>
            <Info aria-hidden="true" />
          </IconButton>
        </Tooltip>
      </div>
      <div className={styles.densitySample} data-compact={compact || undefined}>
        <span>First example row</span>
        <span>Second example row</span>
      </div>
      <p className={styles.sampleStatus} role="status">{message}</p>
    </>
  );
}
