export function PageHeader({ label, title, children, testId }: {
  label: string;
  title: string;
  children?: React.ReactNode;
  testId: string;
}) {
  return (
    <div className="mb-10 max-w-3xl">
      <p className="mb-3 font-mono text-xs font-medium uppercase tracking-[0.18em] text-cyan-400">{label}</p>
      <h1 className="text-4xl font-bold text-white md:text-5xl" data-testid={testId}>{title}</h1>
      {children && <div className="mt-4 text-lg leading-relaxed text-slate-300">{children}</div>}
    </div>
  );
}

export function SkeletonCards({ count = 4 }: { count?: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="h-48 animate-pulse rounded-lg border border-border bg-card" data-testid="loading-skeleton" />
      ))}
    </>
  );
}

export function EmptyState({ title, body, testId, action }: {
  title: string;
  body: string;
  testId: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border border-dashed border-[#272E3D] p-10 text-center" data-testid={testId}>
      <p className="font-heading text-lg text-white">{title}</p>
      <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">{body}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
