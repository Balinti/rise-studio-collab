// LocalStorage-first data management for anonymous users
import { v4 as uuidv4 } from 'uuid';

export interface LocalProject {
  id: string;
  name: string;
  isActive: boolean;
  createdAt: string;
  versions: LocalVersion[];
}

export interface LocalVersion {
  id: string;
  number: number;
  notes: string;
  bundlePath?: string;
  bouncePath?: string;
  createdAt: string;
  comments: LocalComment[];
  tasks: LocalTask[];
}

export interface LocalComment {
  id: string;
  authorName: string;
  timeStartMs?: number;
  timeEndMs?: number;
  body: string;
  createdAt: string;
}

export interface LocalTask {
  id: string;
  title: string;
  description?: string;
  timeStartMs?: number;
  timeEndMs?: number;
  status: 'open' | 'in_progress' | 'done';
  createdAt: string;
}

const STORAGE_KEY = 'rise-studio-collab-local';

export function getLocalData(): { projects: LocalProject[] } {
  if (typeof window === 'undefined') return { projects: [] };

  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) return { projects: [] };
    return JSON.parse(data);
  } catch {
    return { projects: [] };
  }
}

export function saveLocalData(data: { projects: LocalProject[] }): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function getLocalProjects(): LocalProject[] {
  return getLocalData().projects;
}

export function getLocalProject(id: string): LocalProject | undefined {
  return getLocalProjects().find(p => p.id === id);
}

export function createLocalProject(name: string): LocalProject {
  const projects = getLocalProjects();
  const newProject: LocalProject = {
    id: uuidv4(),
    name,
    isActive: true,
    createdAt: new Date().toISOString(),
    versions: [],
  };
  projects.push(newProject);
  saveLocalData({ projects });
  return newProject;
}

export function updateLocalProject(id: string, updates: Partial<LocalProject>): LocalProject | undefined {
  const projects = getLocalProjects();
  const index = projects.findIndex(p => p.id === id);
  if (index === -1) return undefined;

  projects[index] = { ...projects[index], ...updates };
  saveLocalData({ projects });
  return projects[index];
}

export function deleteLocalProject(id: string): boolean {
  const projects = getLocalProjects();
  const filtered = projects.filter(p => p.id !== id);
  if (filtered.length === projects.length) return false;
  saveLocalData({ projects: filtered });
  return true;
}

export function addLocalVersion(projectId: string, notes: string): LocalVersion | undefined {
  const projects = getLocalProjects();
  const project = projects.find(p => p.id === projectId);
  if (!project) return undefined;

  const nextNumber = project.versions.length > 0
    ? Math.max(...project.versions.map(v => v.number)) + 1
    : 1;

  const newVersion: LocalVersion = {
    id: uuidv4(),
    number: nextNumber,
    notes,
    createdAt: new Date().toISOString(),
    comments: [],
    tasks: [],
  };

  project.versions.push(newVersion);
  saveLocalData({ projects });
  return newVersion;
}

export function getLocalVersion(projectId: string, versionId: string): LocalVersion | undefined {
  const project = getLocalProject(projectId);
  if (!project) return undefined;
  return project.versions.find(v => v.id === versionId);
}

export function updateLocalVersion(projectId: string, versionId: string, updates: Partial<LocalVersion>): LocalVersion | undefined {
  const projects = getLocalProjects();
  const project = projects.find(p => p.id === projectId);
  if (!project) return undefined;

  const versionIndex = project.versions.findIndex(v => v.id === versionId);
  if (versionIndex === -1) return undefined;

  project.versions[versionIndex] = { ...project.versions[versionIndex], ...updates };
  saveLocalData({ projects });
  return project.versions[versionIndex];
}

export function addLocalComment(projectId: string, versionId: string, comment: Omit<LocalComment, 'id' | 'createdAt'>): LocalComment | undefined {
  const projects = getLocalProjects();
  const project = projects.find(p => p.id === projectId);
  if (!project) return undefined;

  const version = project.versions.find(v => v.id === versionId);
  if (!version) return undefined;

  const newComment: LocalComment = {
    id: uuidv4(),
    createdAt: new Date().toISOString(),
    ...comment,
  };

  version.comments.push(newComment);
  saveLocalData({ projects });
  return newComment;
}

export function addLocalTask(projectId: string, versionId: string, task: Omit<LocalTask, 'id' | 'createdAt' | 'status'>): LocalTask | undefined {
  const projects = getLocalProjects();
  const project = projects.find(p => p.id === projectId);
  if (!project) return undefined;

  const version = project.versions.find(v => v.id === versionId);
  if (!version) return undefined;

  const newTask: LocalTask = {
    id: uuidv4(),
    createdAt: new Date().toISOString(),
    status: 'open',
    ...task,
  };

  version.tasks.push(newTask);
  saveLocalData({ projects });
  return newTask;
}

export function updateLocalTask(projectId: string, versionId: string, taskId: string, updates: Partial<LocalTask>): LocalTask | undefined {
  const projects = getLocalProjects();
  const project = projects.find(p => p.id === projectId);
  if (!project) return undefined;

  const version = project.versions.find(v => v.id === versionId);
  if (!version) return undefined;

  const taskIndex = version.tasks.findIndex(t => t.id === taskId);
  if (taskIndex === -1) return undefined;

  version.tasks[taskIndex] = { ...version.tasks[taskIndex], ...updates };
  saveLocalData({ projects });
  return version.tasks[taskIndex];
}

export function clearLocalData(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(STORAGE_KEY);
}
