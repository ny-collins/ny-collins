// The single source of the project list. Edit src/data/projects.json, never the copies:
// the home page reads it, and `npm run readme` writes the same facts into the README table.
import data from './projects.json';

export type ProjectStatus = 'live' | 'tool' | 'archived';

export interface Project {
  id: string;
  title: string;
  status: ProjectStatus;
  summary: string;
  stack: string[];
  learned: string;
  limits: string;
  demo?: string;
  repo: string;
  credit?: { label: string; name: string; url: string };
  featured?: boolean;
}

export const projects = data as unknown as Project[];

export const groups: { status: ProjectStatus; heading: string; badge: string }[] = [
  { status: 'live', heading: 'Live apps', badge: 'Live' },
  { status: 'tool', heading: 'Tools', badge: 'Tool' },
  { status: 'archived', heading: 'Archive', badge: 'Archived' },
];

export const byStatus = (status: ProjectStatus) => projects.filter((p) => p.status === status);

export const featured = projects.filter((p) => p.featured);
export const rest = projects.filter((p) => !p.featured);
