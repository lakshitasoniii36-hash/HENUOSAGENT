'use client';

import dynamic from 'next/dynamic';

const GalaxyCanvas = dynamic(
  () => import('./GalaxyCanvas').then((mod) => mod.default),
  { ssr: false }
);

export default function GalaxyBackground() {
  return (
    <div className="fixed inset-0 z-0">
      <GalaxyCanvas />
    </div>
  );
}
