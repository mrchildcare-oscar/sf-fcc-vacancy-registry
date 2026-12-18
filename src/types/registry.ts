// SF FCC Vacancy Registry Types

export interface Provider {
  id: string;

  // Auth
  email: string;
  created_at: string;
  last_login?: string;

  // License Info
  license_number: string;
  license_verified: boolean;
  license_verified_at?: string;

  // Program Info
  business_name: string;
  owner_name: string;
  program_type: 'small_family' | 'large_family';
  licensed_capacity: number;

  // Location
  address?: string;
  neighborhood?: string;
  zip_code: string;

  // Contact
  phone?: string;
  phone_accepts_text?: boolean;
  contact_email: string;
  website?: string;

  // ELFA Status
  is_elfa_network: boolean;
  elfa_verified_at?: string;

  // Languages
  languages: string[];

  // Status
  is_active: boolean;
  is_approved: boolean;
}

export interface Vacancy {
  id: string;
  provider_id: string;

  // Vacancy Info
  infant_spots: number;      // Under 2
  toddler_spots: number;     // 2-3 years (for display, though not regulated separately)
  preschool_spots: number;   // 3-5 years
  school_age_spots: number;  // 6+ (before/after school)

  // Availability
  available_date: string;    // When spots open (could be now or future)
  accepting_infants: boolean;
  accepting_toddlers: boolean;
  accepting_preschool: boolean;
  accepting_school_age: boolean;

  // Schedule
  full_time_available: boolean;
  part_time_available: boolean;

  // Non-traditional schedule
  weekend_available: boolean;
  evening_available: boolean;
  overnight_available: boolean;

  // Waitlist
  waitlist_available: boolean;

  // Additional Info
  notes?: string;

  // Timestamps
  reported_at: string;
  updated_at: string;
  expires_at: string;        // Auto-expire stale listings (45 days default, 90 for waitlist-only)
}

export interface PublicListing {
  // Provider Info (public-safe)
  provider_id: string;
  business_name: string;
  license_number: string;
  neighborhood?: string;
  zip_code: string;

  // Contact
  phone?: string;
  phone_accepts_text?: boolean;
  website?: string;

  // Program Info
  program_type: 'small_family' | 'large_family';
  is_elfa_network: boolean;
  languages: string[];

  // Vacancy Info
  total_spots_available: number;
  infant_spots: number;
  toddler_spots: number;
  preschool_spots: number;
  school_age_spots: number;

  accepting_infants: boolean;
  accepting_toddlers: boolean;
  accepting_preschool: boolean;
  accepting_school_age: boolean;

  full_time_available: boolean;
  part_time_available: boolean;
  waitlist_available: boolean;
  weekend_available: boolean;
  evening_available: boolean;
  overnight_available: boolean;
  notes?: string;

  available_date: string;
  last_updated: string;
  expires_at?: string;
}

// Monthly aggregate snapshot for the Community Insights trend view (community_snapshots table)
export interface CommunitySnapshot {
  /** 1 = old count (includes expired and later-opening); 2 = same rule as the live numbers. Absent means 1. */
  counting_rule?: number;
  snapshot_month: string;
  captured_at: string;
  programs_with_openings: number;
  open_spots: number;
  waitlist_only: number;
  elfa_programs: number;
  beyond_elfa_programs: number;
  spots_by_age: Record<string, number>;
  programs_by_neighborhood: Record<string, number>;
  programs_by_language: Record<string, number>;
  freshness: Record<string, number>;
}

// Search/Filter options
export interface SearchFilters {
  search?: string;
  neighborhood?: string;
  age_group?: 'infant' | 'toddler' | 'preschool' | 'school_age';
  elfa_only?: boolean;
  language?: string;
  schedule?: 'full_time' | 'part_time' | 'weekend' | 'evening' | 'overnight';
}

// SF Neighborhoods for filtering
export const SF_NEIGHBORHOODS = [
  'Bayview',
  'Bernal Heights',
  'Castro',
  'Chinatown',
  'Crocker Amazon',
  'Diamond Heights',
  'Excelsior',
  'Financial District',
  'Forest Hill',
  'Glen Park',
  'Haight-Ashbury',
  'Hayes Valley',
  'Ingleside',
  'Inner Richmond',
  'Inner Sunset',
  'Lake Merced',
  'Marina',
  'Mission',
  'Mission Bay',
  'Nob Hill',
  'Noe Valley',
  'North Beach',
  'Oceanview',
  'Outer Mission',
  'Outer Richmond',
  'Outer Sunset',
  'Pacific Heights',
  'Portola',
  'Potrero Hill',
  'Russian Hill',
  'SoMa',
  'Sunnyside',
  'Tenderloin',
  'Visitacion Valley',
  'West Portal',
  'Western Addition',
  'Other (not listed)',
] as const;

// Common languages in SF childcare
export const LANGUAGES = [
  'English',
  'Spanish',
  'Cantonese',
  'Mandarin',
  'Tagalog',
  'Vietnamese',
  'Russian',
  'Arabic',
  'Korean',
  'Japanese',
  'French',
  'Other',
] as const;

// Parent Inquiry
export type AgeGroupInterested = 'infant' | 'toddler' | 'preschool' | 'school_age' | 'multiple';
export type InquiryStatus = 'new' | 'read' | 'replied' | 'archived';

export interface ParentInquiry {
  id: string;
  provider_id: string;

  // Parent info
  parent_name: string;
  parent_email: string;
  parent_phone?: string;

  // Inquiry
  message: string;
  age_group_interested: AgeGroupInterested;

  // Status
  status: InquiryStatus;
  created_at: string;
  read_at?: string;
  replied_at?: string;
}

export interface ParentInquiryFormData {
  parent_name: string;
  parent_email: string;
  parent_phone?: string;
  message: string;
  age_group_interested: AgeGroupInterested;
}
