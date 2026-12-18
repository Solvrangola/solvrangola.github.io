export type MediaRef = {
  src: string;
  caption?: string;
};

export type Download = {
  id: string;
  label: string;
  href: string;
  meta?: string;
  size?: string;
};

export type Block =
  | { id: string; type: "text"; title?: string; body: string }
  | { id: string; type: "features"; title?: string; items: { title: string; text: string }[] }
  | { id: string; type: "gallery"; title?: string; images: MediaRef[] }
  | { id: string; type: "image"; title?: string; src: string; caption?: string }
  | { id: string; type: "video"; title?: string; url: string; poster?: string; caption?: string }
  | { id: string; type: "downloads"; title?: string; items: Download[] };

export type AppRecord = {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  category: string;
  summary: string;
  description: string;
  version: string;
  platforms: string[];
  cover: string;
  icon: string;
  accent: string;
  featured: boolean;
  published: boolean;
  tags: string[];
  gallery: MediaRef[];
  downloads: Download[];
  videoUrl: string;
  blocks: Block[];
  createdAt: string;
  updatedAt: string;
};

export type ProjectResult = { label: string; value: string };

export type ProjectRecord = {
  id: string;
  slug: string;
  title: string;
  client: string;
  clientType: string;
  sector: string;
  year: string;
  summary: string;
  description: string;
  cover: string;
  accent: string;
  tags: string[];
  results: ProjectResult[];
  services: string[];
  gallery: MediaRef[];
  url: string;
  document: string;
  documentLabel: string;
  published: boolean;
  featured: boolean;
  createdAt: string;
  updatedAt: string;
};

export type NewsRecord = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  category: string;
  image: string;
  author: string;
  published: boolean;
  date: string;
  createdAt: string;
  updatedAt: string;
};

export type MessageRecord = {
  id: string;
  name: string;
  email: string;
  company: string;
  subject: string;
  body: string;
  createdAt: string;
  read: boolean;
};

export type AdminRecord = {
  email: string;
  passwordHash: string;
  updatedAt: string;
};

export type Partner = {
  id: string;
  name: string;
  description: string;
  url: string;
  logo: string;
};

export type SocialLinks = {
  linkedin: string;
  x: string;
  youtube: string;
  facebook: string;
  instagram: string;
};

export type SiteSettings = {
  legalName: string;
  nif: string;
  email: string;
  salesEmail: string;
  supportEmail: string;
  phone: string;
  address: string;
  city: string;
  country: string;
  hours: string;
  timezone: string;
  social: SocialLinks;
  partners: Partner[];
  updatedAt: string;
};

export type GalleryPlacement = "galeria" | "carrossel" | "rodape" | "mascote";

export type GalleryItem = {
  id: string;
  title: string;
  caption: string;
  src: string;
  placement: GalleryPlacement;
  published: boolean;
  order: number;
  createdAt: string;
};

export type Database = {
  admin: AdminRecord;
  apps: AppRecord[];
  projects: ProjectRecord[];
  news: NewsRecord[];
  messages: MessageRecord[];
  settings: SiteSettings;
  gallery: GalleryItem[];
  meta: { createdAt: string };
};
