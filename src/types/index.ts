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

/** Which way the cash top-up goes in a swap, from the seller's side. */
export type SwapTopup = "seller_adds" | "buyer_adds" | "either";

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

/** What kind of vehicle it is (null on older listings until the seller or an admin sets it) */
export type BodyType = "car" | "bakkie" | "suv" | "minibus" | "truck" | "other";

export interface Listing {
  id: string;
  seller_id: string;
  make: string;
  model: string;
  body_type: BodyType | null;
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
  open_to_swap: boolean;
  swap_wants: string | null;
  swap_topup: SwapTopup | null;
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
  /** Whether the car sold through NamBuyer (null when we never asked, e.g. older sales) */
  sold_via: "nambuyer" | "elsewhere" | null;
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
  /** Set for the car check photo of a car being stripped for parts */
  parts_listing_id?: string | null;
  /** registration: the NaTIS registration certificate. vehicle_id: photo of the licence disc
   * on the windscreen or the VIN on the car, to match the papers to the car. selfie: taken
   * with the ID upload, so admins can compare the face with the ID photo. */
  doc_type: "registration" | "vehicle_id" | "id_document" | "selfie";
  file_path: string;
  created_at: string;
}

export type RemovalReason = "sold_nambuyer" | "sold_elsewhere" | "not_selling" | "car_unavailable" | "other";

/** The listing fields a seller can ask to change once a listing is live. */
export type EditableListingField =
  | "make"
  | "model"
  | "year"
  | "mileage"
  | "color"
  | "transmission"
  | "fuel_type"
  | "condition"
  | "vehicle_status"
  | "natis_status"
  | "writeoff_status"
  | "damage_type"
  | "is_drivable"
  | "damage_description"
  | "known_issues"
  | "description"
  | "asking_price"
  | "market_value"
  | "location"
  | "open_to_swap"
  | "swap_wants"
  | "swap_topup"
  | "body_type";

export interface ListingRequest {
  id: string;
  listing_id: string;
  seller_id: string;
  kind: "edit" | "removal";
  reason: RemovalReason | null;
  details: string | null;
  changes: Partial<Pick<Listing, EditableListingField>> | null;
  previous: Partial<Pick<Listing, EditableListingField>> | null;
  status: "pending" | "approved" | "declined" | "cancelled";
  admin_note: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
}

// ---------- Car parts ----------

export interface PartsListing {
  id: string;
  seller_id: string;
  /** stripping: a car being stripped for parts. part: a single part. */
  kind: "stripping" | "part";
  make: string;
  model: string;
  /** Stripping car: both are the car's year. Single part: the years it fits. */
  year_from: number | null;
  year_to: number | null;
  engine: string | null;
  transmission: "manual" | "automatic" | null;
  part_condition: "new" | "used_good" | "used_fair" | "damaged" | null;
  description: string | null;
  location: string;
  contact_phone: string;
  status: "pending" | "active" | "rejected" | "expired" | "closed" | "removed";
  rejection_reason: string | null;
  /** When the seller last confirmed the listing is still right */
  checked_at: string;
  reminded_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface PartsItem {
  id: string;
  listing_id: string;
  part_key: string;
  label: string;
  available: boolean;
  /** null means "ask for a quote" */
  price: number | null;
  position: number;
}

export interface PartsPhoto {
  id: string;
  listing_id: string;
  photo_url: string;
  photo_path: string;
  position: number;
}

export interface PartsListingFull extends PartsListing {
  parts_items: PartsItem[];
  parts_photos: PartsPhoto[];
}
