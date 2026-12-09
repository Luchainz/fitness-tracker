import { ComingSoon } from "@/components/ComingSoon";

export default function Progress() {
  return (
    <ComingSoon
      title="Progress"
      stage={3}
      lines={[
        "Charts of estimated max, top weight and reps for any exercise",
        "Sets per muscle, and every workout for a muscle back to the first one",
        "New personal records",
      ]}
    />
  );
}
