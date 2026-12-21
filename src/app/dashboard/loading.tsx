export default function DashboardLoading() {
  return (
    <div className="container-page py-10 md:py-14" aria-busy="true" aria-label="Memuat dashboard">
      <div className="space-y-8">
        {/* Banner Sambutan */}
        <div className="card flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center">
          <div className="space-y-2.5">
            <div className="skeleton h-4 w-44 rounded-lg" />
            <div className="skeleton h-8 w-64 max-w-full rounded-xl" />
            <div className="skeleton h-4 w-80 max-w-full rounded-lg" />
          </div>
          <div className="skeleton h-11 w-44 rounded-xl" />
        </div>

        {/* 4 Kartu Statistik */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="card space-y-3 p-5">
              <div className="flex items-center justify-between">
                <div className="skeleton h-4 w-24 rounded-lg" />
                <div className="skeleton size-9 rounded-xl" />
              </div>
              <div className="skeleton h-7 w-20 rounded-lg" />
              <div className="skeleton h-3.5 w-32 rounded-lg" />
            </div>
          ))}
        </div>

        {/* Grid Progres & Riwayat */}
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="card space-y-4 p-6 lg:col-span-2">
            <div className="skeleton h-6 w-48 rounded-lg" />
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="skeleton h-14 w-full rounded-xl" />
              ))}
            </div>
          </div>
          <div className="card space-y-4 p-6">
            <div className="skeleton h-6 w-36 rounded-lg" />
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="skeleton h-12 w-full rounded-xl" />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
