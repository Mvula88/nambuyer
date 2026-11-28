import { BidStatus, ListingStatus } from "@/types";
import { bidStatusColors, bidStatusLabels, statusColors, statusLabels } from "@/lib/utils";

export default function StatusBadge({ status }: { status: ListingStatus }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap px-2.5 py-0.5 rounded-full text-xs font-medium ${statusColors[status]}`}
    >
      {statusLabels[status]}
    </span>
  );
}

export function BidStatusBadge({ status }: { status: BidStatus }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap px-2.5 py-0.5 rounded-full text-xs font-medium ${bidStatusColors[status]}`}
    >
      {bidStatusLabels[status]}
    </span>
  );
}
