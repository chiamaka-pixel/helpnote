# HelpNote

HelpNote is a private productivity workspace designed for a single owner. It brings notes, tasks, projects, voice recordings and scanned documents into one searchable workspace. The Luminous Monochrome interface adapts to mobile and desktop and supports light and dark modes.

## Features

- Write rich-text notes, manage interactive checklists and organize related work by project.
- Record voice notes in the browser. Request Groq transcription on demand, edit the result or turn it into a note.
- Extract text from images and PDFs in the browser using OCR. Review the result before saving it to the workspace.
- Search notes, tasks, projects, recordings and transcripts.
- Protect owner data with Supabase Auth, PostgreSQL row-level security and private Storage.

## Technology stack

Next.js App Router, React, TypeScript and Tailwind CSS power the interface. Supabase provides authentication, PostgreSQL and private audio storage. Tesseract.js and PDF.js process documents locally in the browser. Groq runs Whisper transcription after the owner requests it. Vercel hosts the application.

## Screenshot captions

- **Overview** shows the workspace summary and capture shortcuts.
- **Document Scanner** shows how a sample document becomes editable text.
- **Mobile sign-in** shows the responsive owner access screen.

Use a local fixture with sample content for portfolio images.
