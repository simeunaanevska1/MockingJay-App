/**
 * NEXORA Domain Types
 * Clean, backend-agnostic TypeScript interfaces designed so a future REST/GraphQL
 * or database layer can drop in seamlessly via src/services/storage.ts.
 */

export type PathId = string;

export type ViewRoute =
  | 'home'
  | 'dashboard'
  | 'paths'
  | 'roadmap'
  | 'lesson'
  | 'notes'
  | 'resources'
  | 'projects'
  | 'bookmarks'
  | 'tools'
  | 'settings';

export type ToolsTab =
  | 'stats'
  | 'journal'
  | 'glossary'
  | 'commands'
  | 'revision'
  | 'goals';

export type ProgressStatus = 'Not Started' | 'In Progress' | 'Completed';

export type NoteCategory =
  | 'Networking'
  | 'Linux'
  | 'Cybersecurity'
  | 'Cryptography'
  | 'Cloud Computing'
  | 'Docker and Kubernetes'
  | 'Programming'
  | 'Databases';

export type ResourceType =
  | 'PDF / Document'
  | 'Video Tutorial'
  | 'Documentation'
  | 'Online Course'
  | 'Article'
  | 'Website';

export type ProjectCategory =
  | 'Programming Project'
  | 'Virtual Machine Lab'
  | 'Linux Administration'
  | 'Cybersecurity Exercise'
  | 'CTF Challenge'
  | 'Docker & Kubernetes'
  | 'Cloud Infrastructure'
  | 'Technical Achievement';

export type ProjectStatus = 'Planned' | 'In Progress' | 'Completed' | 'Archived';

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface PracticeTask {
  id: string;
  title: string;
  instructions: string;
  commandHint?: string;
}

export interface ExternalLinkItem {
  label: string;
  url: string;
  type?: string;
}

export interface LessonDiagram {
  title: string;
  nodes: { label: string; detail: string }[];
  caption: string;
}

export interface Lesson {
  id: string;
  moduleId: string;
  pathId: PathId;
  title: string;
  durationMinutes: number;
  level: 'Foundation' | 'Intermediate' | 'Applied';
  summary: string;
  objectives: string[];
  sections: {
    heading: string;
    body: string;
    codeSnippet?: {
      language: string;
      caption?: string;
      code: string;
    };
  }[];
  diagram?: LessonDiagram;
  videoTutorial?: {
    title: string;
    duration: string;
    channel: string;
    url: string;
  };
  externalTutorials: ExternalLinkItem[];
  downloadableDocTitle: string;
  practiceTasks: PracticeTask[];
  challengePrompt: string;
  quiz: QuizQuestion[];
}

export interface Module {
  id: string;
  pathId: PathId;
  order: number;
  title: string;
  description: string;
  lessons: Lesson[];
}

export interface LearningPath {
  id: PathId;
  title: string;
  shortTitle: string;
  description: string;
  accentHex: string;
  accentName: string;
  imageUrl: string;
  modules: Module[];
}

export interface LessonUserState {
  completed: boolean;
  notes: string;
  whatILearned: string;
  completedTaskIds: string[];
  quizScore?: {
    correct: number;
    total: number;
    completedAt: string;
  };
  lastAccessedAt?: string;
}

export interface NoteItem {
  id: string;
  title: string;
  category: NoteCategory;
  description: string;
  content: string;
  codeSnippet?: {
    language: string;
    code: string;
  };
  links: ExternalLinkItem[];
  linkedPathId?: PathId;
  linkedModuleId?: string;
  linkedLessonId?: string;
  updatedAt: string;
  createdAt: string;
}

export interface ResourceItem {
  id: string;
  title: string;
  type: ResourceType;
  category: string;
  description: string;
  url?: string;
  fileName?: string;
  fileSize?: string;
  localFileDataUrl?: string;
  author?: string;
  durationOrPages?: string;
  bookmarked: boolean;
  addedAt: string;
}

export interface ProjectItem {
  id: string;
  title: string;
  category: ProjectCategory;
  status: ProjectStatus;
  description: string;
  technologies: string[];
  documentation: string;
  repoUrl?: string;
  attachmentName?: string;
  attachmentPreviewUrl?: string;
  updatedAt: string;
  createdAt: string;
}

export interface BookmarkItem {
  id: string;
  title: string;
  url: string;
  description: string;
  category: string;
  collection: string;
  comment: string;
  addedAt: string;
}

export interface JournalEntry {
  id: string;
  date: string;
  title: string;
  studyMinutes: number;
  focusArea: string;
  summary: string;
  discoveries: string;
}

export interface GlossaryTerm {
  id: string;
  term: string;
  category: string;
  definition: string;
  example?: string;
}

export interface CommandSnippet {
  id: string;
  title: string;
  category: 'Linux' | 'Networking' | 'Docker' | 'Kubernetes' | 'Git' | 'Cloud' | 'SQL';
  command: string;
  explanation: string;
  exampleOutput?: string;
}

export interface FlashcardItem {
  id: string;
  deck: string;
  front: string;
  back: string;
  mastered: boolean;
}

export interface StudyGoal {
  id: string;
  title: string;
  category: string;
  targetDate: string;
  progressPercent: number;
  completed: boolean;
  notes?: string;
}

export interface UserProfile {
  name: string;
  headline: string;
  location: string;
  university: string;
  bio: string;
  avatarUrl: string;
  interests: string[];
  hobbies: string[];
  favoriteTech: string[];
  learningPhilosophy: string;
  journeyMilestones: {
    year: string;
    title: string;
    detail: string;
  }[];
  socialLinks: {
    label: string;
    url: string;
  }[];
}

export interface AppSettings {
  theme: 'dark' | 'light';
  dailyGoalMinutes: number;
  todayMinutesLogged: number;
  streakDays: number;
  lastStudyDate: string;
  weeklyMinutes: { day: string; date: string; minutes: number }[];
}

export interface RecentActivityItem {
  id: string;
  kind: 'lesson' | 'note' | 'resource';
  targetId: string;
  title: string;
  subtitle: string;
  timestamp: string;
}

export interface NexoraState {
  version: number;
  pathModules: Record<PathId, Module[]>;
  lessonProgress: Record<string, LessonUserState>;
  notes: NoteItem[];
  resources: ResourceItem[];
  projects: ProjectItem[];
  bookmarks: BookmarkItem[];
  collections: string[];
  journal: JournalEntry[];
  glossary: GlossaryTerm[];
  commands: CommandSnippet[];
  flashcards: FlashcardItem[];
  goals: StudyGoal[];
  profile: UserProfile;
  settings: AppSettings;
  recentActivity: RecentActivityItem[];
  lastVisitedLessonId?: string;
  customPaths?: LearningPath[];
  deletedPathIds?: string[];
}
