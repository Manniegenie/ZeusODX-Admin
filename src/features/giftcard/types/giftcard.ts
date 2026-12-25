// Rate range for a specific value bracket
export interface RateRangeValues {
  rate: number | null;
  physicalRate: number | null;
  ecodeRate: number | null;
}

// The four backend-supported value brackets. Keys are fixed by the backend
// (GiftCardPrice model) and are not currently admin-configurable.
export type RateRangeKey = 'range25_100' | 'range100_200' | 'range200_500' | 'range500_1000';

// The ODD (odd number / custom amount) category uses its own distinct set of
// bucket keys in the backend GiftCardPrice model - confirmed via backend audit,
// these are NOT the same keys as VERTICAL/HORIZONTAL. See models/giftcardPrice.js.
export type OddRateRangeKey = 'rangeOdd1_25' | 'rangeOdd25_75' | 'rangeOdd75_150' | 'rangeOdd150_500';

// Bucket map shared by the flat (legacy/non-Apple) shape and the VERTICAL/HORIZONTAL categories.
export type CategoryRateBuckets = Partial<Record<RateRangeKey, RateRangeValues | null>>;

// Bucket map for the ODD category only - keyed by OddRateRangeKey, not RateRangeKey.
export type OddCategoryRateBuckets = Partial<Record<OddRateRangeKey, RateRangeValues | null>>;

// Category buckets the backend (GiftCardPrice model) supports for card types
// whose price depends on card layout/amount class - currently only Apple.
export type RateCategory = 'VERTICAL' | 'HORIZONTAL' | 'ODD';

// All rate ranges for a gift card. Non-Apple cards use the flat keys directly
// (range25_100, etc). Apple uses the VERTICAL/HORIZONTAL/ODD category buckets instead,
// with ODD using its own distinct range keys (OddRateRangeKey).
export interface RateRanges extends CategoryRateBuckets {
  VERTICAL?: CategoryRateBuckets | null;
  HORIZONTAL?: CategoryRateBuckets | null;
  ODD?: OddCategoryRateBuckets | null;
}

// Rate range configuration from backend
export interface RateRangeConfig {
  min: number;
  max: number;
  label: string;
}

export interface RateRangesConfig {
  range25_100: RateRangeConfig;
  range100_200: RateRangeConfig;
  range200_500: RateRangeConfig;
  range500_1000: RateRangeConfig;
}

export interface GiftCardRate {
  id: string;
  cardType: string;
  country: string;
  rate: number;
  rateDisplay: string;
  rateRanges?: RateRanges;
  physicalRate?: number;
  ecodeRate?: number;
  sourceCurrency: string;
  targetCurrency: string;
  minAmount: number;
  maxAmount: number;
  vanillaType?: string;
  isActive: boolean;
  lastUpdated?: string;
  notes?: string;
  createdAt: string;
}

export interface GiftCardRatesResponse {
  success: boolean;
  data: {
    rates: GiftCardRate[];
    rateRangesConfig?: RateRangesConfig;
    pagination: {
      currentPage: number;
      totalPages: number;
      totalRates: number;
      limit: number;
    };
  };
  message: string;
}

export interface RateRangesConfigResponse {
  success: boolean;
  data: {
    rateRanges: RateRangesConfig;
    rangeKeys: RateRangeKey[];
  };
  message: string;
}

export interface FilterParams {
  country?: string;
  cardType?: string;
  vanillaType?: string;
  isActive?: boolean;
  page?: number;
  limit?: number;
}

export interface CreateRateRequest {
  cardType: string;
  country: string;
  // Legacy fallback rate — no longer collected by the UI; null for new documents.
  rate: number | null;
  rateRanges?: RateRanges;
  physicalRate?: number;
  ecodeRate?: number;
  sourceCurrency?: string;
  targetCurrency?: string;
  minAmount?: number;
  maxAmount?: number;
  vanillaType?: string;
  notes?: string;
}

export interface UpdateRateRequest {
  rate?: number | null;
  rateRanges?: RateRanges;
  physicalRate?: number;
  ecodeRate?: number;
  minAmount?: number;
  maxAmount?: number;
  isActive?: boolean;
  notes?: string;
}

export interface BulkCreateRatesRequest {
  rates: CreateRateRequest[];
}

export interface CreateRateResponse {
  success: boolean;
  message: string;
  data: {
    id: string;
    cardType: string;
    country: string;
    rate: number;
    rateDisplay: string;
    rateRanges?: RateRanges;
    physicalRate?: number;
    ecodeRate?: number;
    minAmount: number;
    maxAmount: number;
    vanillaType?: string;
    isActive: boolean;
    createdAt: string;
  };
}

export interface BulkCreateRatesResponse {
  success: boolean;
  message: string;
  data: {
    totalCreated: number;
    rates: Array<{
      id: string;
      cardType: string;
      country: string;
      rate: number;
      rateDisplay: string;
      vanillaType?: string;
    }>;
  };
}

export interface DeleteRateResponse {
  success: boolean;
  message: string;
  data: {
    deletedRate: {
      cardType: string;
      country: string;
      rate: number;
      vanillaType?: string;
    };
  };
}

// Gift Card Submission Types
export type SubmissionStatus = 'PENDING' | 'REVIEWING' | 'APPROVED' | 'REJECTED' | 'PAID';
export type CardFormat = 'PHYSICAL' | 'E_CODE';
export type RejectionReason =
  | 'INVALID_IMAGE'
  | 'ALREADY_USED'
  | 'INSUFFICIENT_BALANCE'
  | 'FAKE_CARD'
  | 'UNREADABLE'
  | 'WRONG_TYPE'
  | 'EXPIRED'
  | 'INVALID_ECODE'
  | 'DUPLICATE_ECODE'
  | 'INFECTED_CARD'
  | 'OTHER';

export interface GiftCardSubmission {
  _id: string;
  // Backend returns userId as populated object in detail view or user object in list view
  userId: string | {
    _id: string;
    email: string;
    firstname: string;
    lastname: string;
    phonenumber: string;
    username?: string;
  };
  user?: {
    _id: string;
    email: string;
    firstname: string;
    lastname: string;
    phonenumber: string;
    username?: string;
  };
  cardType: string;
  cardFormat: CardFormat;
  country: string;
  cardValue: number;
  /** Cards of this same value in the submission (1 for older ones). */
  cardCount?: number;
  totalCardValue?: number;
  currency: string;
  eCode?: string;
  cardRange?: string;
  description?: string;
  imageUrls: string[];
  imagePublicIds: string[];
  totalImages: number;
  status: SubmissionStatus;
  expectedRate: number;
  expectedRateDisplay: string;
  expectedAmountToReceive: number;
  expectedSourceCurrency: string;
  expectedTargetCurrency: string;
  giftCardRateId?: string;
  approvedValue?: number;
  paymentRate?: number;
  paymentAmount?: number;
  paidAt?: string;
  transactionId?: string | { _id: string; [key: string]: unknown };
  reviewedBy?: string;
  reviewedAt?: string;
  reviewNotes?: string;
  rejectionReason?: RejectionReason;
  vanillaType?: string;
  metadata?: {
    submittedAt: string;
    userAgent?: string;
    ipAddress?: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface SubmissionFilterParams {
  page?: number;
  limit?: number;
  status?: SubmissionStatus;
  cardType?: string;
  country?: string;
  searchTerm?: string;
  dateFrom?: string;
  dateTo?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface SubmissionsResponse {
  success: boolean;
  data: {
    submissions: GiftCardSubmission[];
    pagination: {
      currentPage: number;
      totalPages: number;
      totalSubmissions: number;
      limit: number;
    };
  };
  message: string;
}

export interface SubmissionDetailResponse {
  success: boolean;
  data: GiftCardSubmission;
  message: string;
}

export interface ApproveSubmissionRequest {
  approvedValue: number;
  paymentRate: number;
  notes?: string;
}

export interface ApproveSubmissionResponse {
  success: boolean;
  message: string;
  data: {
    submissionId: string;
    status: SubmissionStatus;
    paymentAmount: number;
    transactionId: string;
    userBalance: number;
  };
}

export interface RejectSubmissionRequest {
  rejectionReason: RejectionReason;
  notes?: string;
}

export interface RejectSubmissionResponse {
  success: boolean;
  message: string;
  data: {
    submissionId: string;
    status: SubmissionStatus;
    rejectionReason: RejectionReason;
  };
}

export interface ReviewSubmissionResponse {
  success: boolean;
  message: string;
  data: {
    submissionId: string;
    status: SubmissionStatus;
  };
}
