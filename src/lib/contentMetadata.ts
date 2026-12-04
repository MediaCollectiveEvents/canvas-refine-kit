import type { TaxonomyMetadata } from "./taxonomy";

// Optional editorial metadata; existing records and rendering remain valid.
export interface SponsorProfileMetadata {
  id?: string;
  description?: string;
  website?: string;
  partnershipTypes?: string[];
  relatedEventIds?: number[];
  contribution?: string;
  linkedinUrl?: string;
  mediaPartnerVisible?: boolean;
  mediaPartnerOrder?: number;
  representativeIds?: string[];
}

export interface SponsorLogo extends SponsorProfileMetadata {
  src: string;
  name?: string;
  alt?: string;
}

export interface Contributor extends TaxonomyMetadata {
  id: string;
  displayName: string;
  role?: string;
  organisation?: string;
  biography?: string;
  image?: string;
  linkedinUrl?: string;
  teamGroup?: 'founder' | 'core' | 'collaborator';
  teamOrder?: number;
}

export interface ArticleMetadata extends TaxonomyMetadata {
  series?: string;
  featured?: boolean;
  writerId?: string;
  author?: string;
  organisation?: string;
  relatedEventIds?: number[];
  relatedPartnerIds?: string[];
}

export interface InsightPicture {
  src: string;
  alt: string;
  caption: string;
  credit: string;
  placement: 'cover' | 'inline' | 'end';
}

export interface Article extends ArticleMetadata {
  readingMinutes?: number;
  summary?: string;
  logo?: string;
  images?: InsightPicture[];
  profile?: import('./speakers/profiles').SpeakerBio;
  title: string;
  slug: string;
  date: string;
  category: string;
  excerpt: string;
  image?: string;
  imageKey?: string;
  body?: string;
}

export function articleParagraphs(body?: string): string[] {
  return (body ?? "").split(/\r?\n\s*\r?\n/).map(paragraph => paragraph.trim()).filter(Boolean);
}
