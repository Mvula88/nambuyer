export type ListingStatus = "pending" | "active" | "rejected" | "sold" | "withdrawn";

export type BidStatus = "pending" | "accepted" | "declined" | "withdrawn";

export type DamageType =
  | "front"
  | "rear"
  | "side"
  | "rollover"
  | "flood"
  | "fire"
  | "hail"
  | "multiple";

export type VerificationStatus = "none" | "pending" | "verified" | "rejected";

export type NatisStatus = "new" | "used" | "rebuilt" | "deregistered" | "unknown";

export type WriteoffStatus ="not_written_off" | "repairable" | "parts_only" | "unknown";

export type PapersStatus ="none" | "submitted" | "verified" | "rejected";

export interface Profile {
  id: string;
  full_name: string;
  location: string | null;
  account_type: "buyer" | "seller";
  is_admin: boolean;
  verification_status: VerificationStatus;
  verified_at: string | null;
  email_notifications: boolean;
  created_at: string;
}

export interface ListingPhoto {
  id: string;
  listing_id: string;
  photo_url: string;
  photo_path: string;
  position: number;
  created_at: string;
}

export interface Listing {
  id: string;
  seller_id: string;
  make: string;
  model: string;
  year: number;
  mileage: number;
  color: string;
  transmission: "manual" | "automatic";
  fuel_type: "petrol" | "diesel";
  condition: "excellent" | "good" | "fair" | "poor";
  vehicle_status: "used" | "rebuilt" | "accident_damaged" | "mechanical" | "end_of_life";
  writeoff_status: WriteoffStatus | null;
  natis_status: NatisStatus | null;
  has_papers: boolean | null;
  damage_type: DamageType | null;
  is_drivable: boolean | null;
  damage_description: string | null;
  known_issues: string | null;
  description: string | null;
  location: string;
  asking_price: number;
  market_value: number | null;
  sale_type: "offers" | "auction";
  auction_days: number | null;
  auction_ends_at: string | null;
  status: ListingStatus;
  rejection_reason: string | null;
  highest_bid: number | null;
  bid_count: number;
  papers_status: PapersStatus;
  ownership_declared_at: string | null;
  featured_until: string | null;
  urgent_until: string | null;
  ranked_at: string;
  sold_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ListingWithPhotos extends Listing {
  listing_photos: ListingPhoto[];
}

export interface Bid {
  id: string;
  listing_id: string;
  bidder_id: string;
  amount: number;
  message: string | null;
  status: BidStatus;
  created_at: string;
}

export interface Conversation {
  id: string;
  listing_id: string;
  buyer_id: string;
  seller_id: string;
  last_message_at: string;
  created_at: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  read_at: string | null;
  created_at: string;
}

export interface AppNotification {
  id: string;
  user_id: string;
  kind: string;
  title: string;
  body: string | null;
  link: string | null;
  read_at: string | null;
  created_at: string;
}

export type ReportReason = "scam" | "not_owner" | "wrong_info" | "already_sold" | "duplicate" | "offensive" | "other";

export interface ListingReport {
  id: string;
  listing_id: string;
  reporter_id: string;
  reason: ReportReason;
  details: string | null;
  status: "open" | "resolved" | "dismissed";
  created_at: string;
}

export interface SavedSearch {
  id: string;
  user_id: string;
  make: string | null;
  model: string | null;
  max_price: number | null;
  location: string | null;
  vehicle_status: Listing["vehicle_status"] | null;
  sale_type: Listing["sale_type"] | null;
  natis_status: NatisStatus | null;
  created_at: string;
}

export type BoostKind = "featured" | "urgent" | "bump";

export interface BoostOption {
  kind: BoostKind;
  label: string;
  description: string;
  price: number;
  days: number;
  sort: number;
  active: boolean;
}

export interface Boost {
  id: string;
  listing_id: string;
  seller_id: string;
  kind: BoostKind;
  price: number;
  days: number;
  reference: string;
  status: "awaiting_payment" | "payment_sent" | "active" | "cancelled";
  activated_at: string | null;
  ends_at: string | null;
  created_at: string;
}

export interface PrivateDocument {
  id: string;
  owner_id: string;
  listing_id: string | null;
  doc_type: "registration" | "id_document";
  file_path: string;
  created_at: string;
}
