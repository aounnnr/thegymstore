import { TrackForm } from "./track-form";

export const metadata = {
  title: "Track your order",
  robots: { index: false, follow: false },
};

export default function TrackPage() {
  return (
    <main className="space-y-4">
      <h1 className="text-2xl font-semibold">Track your order</h1>
      <TrackForm />
    </main>
  );
}
