export default function CurriculumLoading() {
  return (
    <div className="container-page py-10 md:py-14" aria-busy="true" aria-label="Memuat kurikulum">
      <div className="max-w-2xl space-y-3">
        <div className="skeleton h-6 w-32 rounded-full" />
        <div className="skeleton h-9 w-80 max-w-full rounded-xl" />
        <div className="skeleton h-4 w-full max-w-xl rounded-lg" />
        <div className="skeleton h-4 w-3/4 max-w-md rounded-lg" />
      </div>

      {/* Filter & ringkasan unit */}
      <div className="mt-8 flex flex-wrap gap-2">
        <div className="skeleton h-9 w-24 rounded-xl" />
        <div className="skeleton h-9 w-24 rounded-xl" />
        <div className="skeleton h-9 w-24 rounded-xl" />
      </div>

      {/* Grid kartu bab */}
      <div className="mt-6 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 9 }).map((_, idx) => (
          <div
            key={idx}
            className="card space-y-3 p-4"
          >
            <div className="flex items-center justify-between">
              <div className="skeleton h-6 w-20 rounded-full" />
              <div className="skeleton h-5 w-14 rounded-full" />
            </div>
            <div className="skeleton h-5 w-4/5 rounded-lg" />
            <div className="skeleton h-4 w-3/5 rounded-lg" />
            <div className="skeleton mt-2 h-2 w-full rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
