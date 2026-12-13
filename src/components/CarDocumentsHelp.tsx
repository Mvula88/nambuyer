import { Check, X } from "lucide-react";

/** What the registration certificate is, and that the licence disc is not it. */
export function RegistrationHelp() {
  return (
    <div className="space-y-2">
      <p className="text-sm font-semibold text-stone-900">1. Registration certificate</p>
      <p className="text-sm text-stone-600">
        The NaTIS <strong>Registration Certificate</strong>: the paper that shows the <strong>owner&apos;s name and ID number</strong>,
        the car&apos;s make, model, <strong>VIN</strong>, and its status (new, used, built-up).
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
        <p className="flex items-start gap-1.5 bg-brand-50 border border-brand-200 text-brand-800 rounded-lg px-2.5 py-2">
          <Check className="w-3.5 h-3.5 shrink-0 mt-px" />
          The full page, flat, with every line readable
        </p>
        <p className="flex items-start gap-1.5 bg-red-50 border border-red-200 text-red-700 rounded-lg px-2.5 py-2">
          <X className="w-3.5 h-3.5 shrink-0 mt-px" />
          Not the licence disc. It does not show who owns the car.
        </p>
      </div>
    </div>
  );
}

/** The car check photo: licence disc on the windscreen, or the VIN on the car. */
export function CarCheckHelp({ title = "2. Car check photo" }: { title?: string }) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-semibold text-stone-900">{title}</p>
      <p className="text-sm text-stone-600">
        A photo of <strong>the licence disc on the windscreen</strong>, or of <strong>the VIN number on the car</strong>.
        We compare it with the papers to make sure they belong to this car.
      </p>
      <p className="text-xs text-stone-500">
        The VIN is usually at the bottom of the windscreen on the driver&apos;s side, on a sticker in the driver&apos;s door
        frame, or stamped on the chassis under the bonnet.
      </p>
    </div>
  );
}
