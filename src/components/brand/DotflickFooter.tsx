import Image from 'next/image';
import { AquaRouteLogo } from './AquaRouteLogo';

export function DotflickFooter() {
  return (
    <footer className="border-t border-[#E2E8F0] bg-white px-4 py-4 sm:px-8">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left">
        <AquaRouteLogo size="sm" />
        <a
          href="https://dotflick.in/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold text-[#111318] transition-colors hover:bg-[#F8F9FB]"
          aria-label="AquaRoute, a Dotflick product. Visit Dotflick"
        >
          <span>AquaRoute · A <span className="text-[#F04421]">DOTFLICK</span> Product</span>
          <Image src="/dotflick-logo.png" alt="Dotflick" width={64} height={64} className="rounded-md bg-black" />
        </a>
      </div>
    </footer>
  );
}
