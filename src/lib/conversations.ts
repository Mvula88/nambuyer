import { Conversation, Listing, ListingPhoto } from "@/types";

export type ConversationDetail = Conversation & {
  listing: (Pick<Listing, "id" | "year" | "make" | "model" | "status" | "asking_price" | "seller_id"> & {
    listing_photos: Pick<ListingPhoto, "photo_url" | "position">[];
  }) | null;
  buyer: { full_name: string } | null;
  seller: { full_name: string } | null;
};

export const conversationSelect =
  "*, listing:listings(id, year, make, model, status, asking_price, seller_id, listing_photos(photo_url, position)), buyer:profiles!conversations_buyer_id_fkey(full_name), seller:profiles!conversations_seller_id_fkey(full_name)";
