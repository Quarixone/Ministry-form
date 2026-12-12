import Image from "next/image";

/**
 * Faint state emblem fixed to the centre of the screen on every page.
 * It sits over page content (so solid panels like the admin dashboard don't hide it)
 * but under the sticky header, menus, dialogs and toasts, and never takes clicks or taps.
 */
export function Watermark() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[1] grid place-items-center overflow-hidden select-none print:hidden">
      <Image
        src="/emblem.png"
        alt=""
        width={176}
        height={168}
        draggable={false}
        className="h-auto w-[min(70vw,440px)] opacity-[0.045] grayscale"
      />
    </div>
  );
}
