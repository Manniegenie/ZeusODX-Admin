export interface CryptoFee {
  currency: string;
  network: string;
  networkName: string;
  networkFee: number;
  /** Our margin in dollars over Obiex's fee; null = the default. */
  marginUsd?: number | null;
  effectiveMarginUsd?: number;
  offeredByObiex?: boolean;
  obiexFee?: number;
  /** What a customer pays now: Obiex's live fee + the margin, in the coin. */
  liveFee?: number;
  liveFeeUsd?: number;
}

export interface CryptoFeesResponse {
  message: string;
  data: CryptoFee[];
  count: number;
  defaultMarginUsd?: number;
}

export interface CryptoFeeResponse {
  message: string;
  data: CryptoFee;
}

export interface CryptoFeeUpdateResponse {
  message: string;
  data: CryptoFee & { createdAt?: string; updatedAt?: string };
}