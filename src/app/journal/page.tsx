import { ComingSoon } from "@/components/ComingSoon";

export default function Journal() {
  return (
    <ComingSoon
      title="Journal"
      stage={3}
      lines={[
        "Sleep, body weight and how you felt waking up",
        "Meals: breakfast, lunch, dinner, snacks and drinks",
        "The notes you write at the end of each workout (already being saved)",
      ]}
    />
  );
}
