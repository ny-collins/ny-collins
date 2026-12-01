// Education and experience, in the order the home page prints them. Edit background.json.
import data from './background.json';

export interface BackgroundItem {
  id: string;
  /** Free text, for example "Feb – Aug 2025". */
  period: string;
  title: string;
  place: string;
  summary: string;
}

export const background = data as BackgroundItem[];
