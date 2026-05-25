import { Progress } from "@/components/ui/progress";

interface ProgressBarProps {
  current: number;
  total: number;
}

export function ProgressBar({ current, total }: ProgressBarProps) {
  const percent = Math.round((current / total) * 100);

  return (
    <div className="w-full">
      <div className="flex justify-between items-center mb-2">
        <span className="text-xs font-medium text-muted-foreground">
          Question {current} of {total}
        </span>
        <span
          className="text-xs font-medium text-muted-foreground"
          aria-hidden="true"
        >
          {percent}%
        </span>
      </div>
      <Progress
        value={percent}
        aria-label={`Question ${current} of ${total}`}
      />
    </div>
  );
}
