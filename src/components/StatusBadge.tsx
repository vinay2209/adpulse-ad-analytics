const COLORS: Record<string, string> = {
  active: "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300",
  paused: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  ended: "bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400",
  new: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300",
  qualified: "bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300",
  converted: "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300",
  lost: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium capitalize ${
        COLORS[status] || COLORS.ended
      }`}
    >
      {status}
    </span>
  );
}
