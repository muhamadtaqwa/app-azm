import type { Plant } from '@/lib/types';

export function SunflowerStageIcon({ plant }: { plant: Plant }) {
  if (plant.stage !== 3) {
    return <span aria-hidden="true" className="leading-none">{plant.emoji}</span>;
  }

  return (
    <span aria-hidden="true" className="relative inline-block size-[1em] align-middle">
      <span className="absolute bottom-[8%] left-[47%] h-[62%] w-[9%] rounded-full bg-[#527748]" />
      <span className="absolute left-[13%] top-[58%] h-[17%] w-[40%] rotate-[30deg] rounded-[80%_20%] bg-[#719c5d]" />
      <span className="absolute right-[9%] top-[48%] h-[17%] w-[40%] -rotate-[30deg] rounded-[20%_80%] bg-[#719c5d]" />
      <span className="absolute left-[29%] top-[7%] h-[42%] w-[42%] rounded-[60%_60%_45%_45%] border-t-2 border-[#d9a940] bg-[#83a15a]" />
    </span>
  );
}
