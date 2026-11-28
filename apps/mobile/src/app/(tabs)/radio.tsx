import { EmptyState } from '@/components/EmptyState';

// Placeholder until the Radio & quick pings screen is built.
export default function RadioTab() {
  return (
    <EmptyState
      eyebrow="Team radio"
      title="Radio is quiet"
      icon="mic"
      heading="Hands on the wheel."
      body="The radio opens when a cruise starts. Hold to talk to the whole grid, or send one-tap pings like Gas stop and Regroup."
    />
  );
}
