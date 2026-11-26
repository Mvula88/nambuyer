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

export interface Profile {
  id: string;
  full_name: string;
  location: string | null;
  account_type: "buyer" | "seller";
  is_admin: boolean;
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
  vehicle_status: "used" | "rebuilt" | "accident_damaged";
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
