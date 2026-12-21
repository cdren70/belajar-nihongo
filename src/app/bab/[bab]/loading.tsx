export default function ChapterDetailLoading() {
  return (
    <div className="container-page py-8 md:py-12" aria-busy="true" aria-label="Memuat materi bab">
      <div className="space-y-6">
        {/* Header Bab */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2.5">
            <div className="skeleton h-4 w-36 rounded-lg" />
            <div className="flex items-center gap-2">
              <div className="skeleton h-6 w-20 rounded-full" />
              <div className="skeleton h-6 w-32 rounded-full" />
            </div>
            <div className="skeleton h-8 w-72 max-w-full rounded-xl" />
            <div className="skeleton h-4 w-96 max-w-full rounded-lg" />
          </div>
          <div className="flex gap-2">
            <div className="skeleton h-9 w-20 rounded-xl" />
            <div className="skeleton h-9 w-20 rounded-xl" />
          </div>
        </div>

        {/* Tab Navigasi 6 Bagian */}
        <div className="card flex items-center gap-2 overflow-hidden p-2">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="skeleton h-9 w-24 shrink-0 rounded-xl" />
          ))}
        </div>

        {/* Reading Toolbar */}
        <div className="card hidden items-center justify-between p-3 sm:flex">
          <div className="flex gap-2">
            <div className="skeleton h-8 w-24 rounded-lg" />
            <div className="skeleton h-8 w-20 rounded-lg" />
            <div className="skeleton h-8 w-24 rounded-lg" />
          </div>
          <div className="skeleton h-8 w-36 rounded-lg" />
        </div>

        {/* Area Konten Utama */}
        <div className="card space-y-5 p-6">
          <div className="flex items-center justify-between">
            <div className="skeleton h-6 w-40 rounded-lg" />
            <div className="skeleton h-6 w-20 rounded-full" />
          </div>
          <div className="skeleton mx-auto h-64 w-full max-w-xl rounded-2xl" />
          <div className="flex justify-center gap-3">
            <div className="skeleton h-10 w-28 rounded-xl" />
            <div className="skeleton h-10 w-28 rounded-xl" />
          </div>
        </div>
      </div>
    </div>
  );
}
