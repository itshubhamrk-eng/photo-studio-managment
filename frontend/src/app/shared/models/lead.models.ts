export type LeadSource =
  | 'WEBSITE' | 'WHATSAPP' | 'INSTAGRAM' | 'FACEBOOK'
  | 'GOOGLE_ADS' | 'REFERRAL' | 'WALK_IN' | 'MANUAL';

export type LeadStatus =
  | 'NEW' | 'CONTACTED' | 'FOLLOW_UP' | 'QUOTATION_SENT'
  | 'NEGOTIATION' | 'CONFIRMED' | 'CONVERTED' | 'LOST';

export type LeadEventType =
  | 'WEDDING' | 'ENGAGEMENT' | 'PRE_WEDDING' | 'BIRTHDAY'
  | 'MATERNITY' | 'CORPORATE' | 'PORTRAIT' | 'OTHER';

export interface LeadSummary {
  id: number;
  name: string;
  mobile: string;
  email: string;
  source: LeadSource;
  eventType: LeadEventType;
  eventDate: string;
  location: string;
  budget: number;
  status: LeadStatus;
  assignedToName: string;
  followUpCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface LeadFollowUp {
  id: number;
  notes: string;
  statusAfter: LeadStatus;
  nextFollowUpDate: string;
  createdByName: string;
  createdAt: string;
}

export interface Lead extends LeadSummary {
  studioId: number;
  message: string;
  assignedToId: number;
  assignedAt: string;
  assignedByName: string;
  followUps: LeadFollowUp[];
  convertedOrderId: number;
  convertedClientId: number;
  convertedAt: string;
}

export interface LeadStats {
  total: number;
  newCount: number;
  contactedCount: number;
  followUpCount: number;
  quotationSentCount: number;
  confirmedCount: number;
  convertedCount: number;
  lostCount: number;
  todayInquiries: number;
  pendingFollowUps: number;
}

export interface ConvertResponse {
  leadId: number;
  clientId: number;
  orderId: number;
  message: string;
}

export interface WebsiteConfig {
  id: number;
  studioId: number;
  studioName: string;
  slug: string;
  tagline: string;
  aboutText: string;
  heroImagePath: string;
  city: string;
  whatsappNumber: string;
  instagramUrl: string;
  facebookUrl: string;
  youtubeUrl: string;
  servicesText: string;
  published: boolean;
  websiteUrl: string;
  createdAt: string;
  updatedAt: string;
}

export interface PublicWebsite {
  studioName: string;
  ownerName: string;
  logoPath: string;
  slug: string;
  tagline: string;
  aboutText: string;
  heroImagePath: string;
  city: string;
  whatsappNumber: string;
  instagramUrl: string;
  facebookUrl: string;
  youtubeUrl: string;
  servicesText: string;
  email: string;
  mobile: string;
}

export const SOURCE_LABELS: Record<LeadSource, string> = {
  WEBSITE:    'Website',
  WHATSAPP:   'WhatsApp',
  INSTAGRAM:  'Instagram',
  FACEBOOK:   'Facebook',
  GOOGLE_ADS: 'Google Ads',
  REFERRAL:   'Referral',
  WALK_IN:    'Walk-In',
  MANUAL:     'Manual Entry'
};

export const STATUS_LABELS: Record<LeadStatus, string> = {
  NEW:            'New Lead',
  CONTACTED:      'Contacted',
  FOLLOW_UP:      'Follow-Up',
  QUOTATION_SENT: 'Quotation Sent',
  NEGOTIATION:    'Negotiation',
  CONFIRMED:      'Confirmed',
  CONVERTED:      'Converted',
  LOST:           'Lost'
};

export const STATUS_COLORS: Record<LeadStatus, string> = {
  NEW:            '#6366f1',
  CONTACTED:      '#3b82f6',
  FOLLOW_UP:      '#f59e0b',
  QUOTATION_SENT: '#8b5cf6',
  NEGOTIATION:    '#f97316',
  CONFIRMED:      '#10b981',
  CONVERTED:      '#059669',
  LOST:           '#ef4444'
};

export const EVENT_LABELS: Record<LeadEventType, string> = {
  WEDDING:     'Wedding',
  ENGAGEMENT:  'Engagement',
  PRE_WEDDING: 'Pre-Wedding',
  BIRTHDAY:    'Birthday',
  MATERNITY:   'Maternity',
  CORPORATE:   'Corporate',
  PORTRAIT:    'Portrait',
  OTHER:       'Other'
};
