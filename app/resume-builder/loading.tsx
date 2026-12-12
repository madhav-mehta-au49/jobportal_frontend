export default function ResumeBuilderLoading() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <div className="text-center mb-12">
        <div className="h-8 w-64 bg-gray-200 animate-pulse rounded-[var(--radius)] mx-auto mb-3" />
        <div className="h-4 w-96 bg-gray-200 animate-pulse rounded-[var(--radius)] mx-auto" />
      </div>
      <div className="grid md:grid-cols-2 gap-6">
        <div className="h-48 bg-gray-100 animate-pulse rounded-[var(--radius)]" />
        <div className="h-48 bg-gray-100 animate-pulse rounded-[var(--radius)]" />
      </div>
    </div>
  );
}
