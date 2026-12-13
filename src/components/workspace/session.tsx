"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { JSONContent } from "@tiptap/react";

export type Note = {
  id: string;
  title: string;
  category: string;
  document?: JSONContent;
  text: string;
  pinned: boolean;
  projectId: string;
  updatedAt: number;
};

export const priorities = ["Low", "Normal", "High"] as const;

export type Task = {
  id: string;
  title: string;
  date: string;
  priority: (typeof priorities)[number];
  projectId: string;
  completed: boolean;
};

export const projectStatuses = ["Active", "On hold", "Completed"] as const;

export type Project = {
  id: string;
  title: string;
  description: string;
  status: (typeof projectStatuses)[number];
};

export type Recording = {
  id: string;
  title: string;
  url: string;
  mimeType: string;
  duration: number;
  createdAt: number;
  transcript: string;
};

function sessionId() {
  return [...crypto.getRandomValues(new Uint32Array(4))].map((part) => part.toString(16).padStart(8, "0")).join("");
}

function useWorkspaceState() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const recordingUrls = useRef(new Map<string, string>());

  useEffect(() => {
    const urls = recordingUrls.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  function createNote(projectId = "") {
    const id = sessionId();
    const note = { id, title: "", category: "", text: "", pinned: false, projectId, updatedAt: Date.now() };
    setNotes((current) => [note, ...current]);
    return id;
  }

  function updateNote(id: string, changes: Partial<Omit<Note, "id" | "updatedAt">>) {
    const updatedAt = Date.now();
    setNotes((current) => current.map((note) => note.id === id ? { ...note, ...changes, updatedAt } : note));
  }

  function createTask(values: Omit<Task, "id" | "completed">) {
    const task = { ...values, id: sessionId(), completed: false };
    setTasks((current) => [task, ...current]);
  }

  function toggleTask(id: string) {
    setTasks((current) => current.map((task) => task.id === id ? { ...task, completed: !task.completed } : task));
  }

  function createProject(values: Omit<Project, "id">) {
    const project = { ...values, id: sessionId() };
    setProjects((current) => [project, ...current]);
    return project.id;
  }

  function addRecording(blob: Blob, duration: number) {
    const createdAt = Date.now();
    const stamp = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(createdAt);
    const id = sessionId();
    const url = URL.createObjectURL(blob);
    recordingUrls.current.set(id, url);
    const record = { id, title: `Recording · ${stamp}`, url, mimeType: blob.type, duration, createdAt, transcript: "" };
    setRecordings((current) => [record, ...current]);
    return record.id;
  }

  return {
    notes, tasks, projects, recordings, createNote, updateNote, createTask, toggleTask, createProject, addRecording,
    removeNote: (id: string) => setNotes((current) => current.filter((note) => note.id !== id)),
    updateProject: (id: string, status: Project["status"]) =>
      setProjects((current) => current.map((project) => project.id === id ? { ...project, status } : project)),
    removeRecording: (id: string) => {
      const url = recordingUrls.current.get(id);
      if (url) URL.revokeObjectURL(url);
      recordingUrls.current.delete(id);
      setRecordings((current) => current.filter((record) => record.id !== id));
    },
    updateRecording: (id: string, transcript: string) =>
      setRecordings((current) => current.map((record) => record.id === id ? { ...record, transcript } : record)),
  };
}

const WorkspaceContext = createContext<ReturnType<typeof useWorkspaceState> | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  return <WorkspaceContext.Provider value={useWorkspaceState()}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace() {
  const workspace = useContext(WorkspaceContext);
  if (!workspace) throw new Error("WorkspaceProvider is required.");
  return workspace;
}
