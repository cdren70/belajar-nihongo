export default function ReferenceLoading() {
  return (
    <div className="container-page py-8 md:py-12" aria-busy="true" aria-label="Memuat buku saku referensi">
      <div className="max-w-3xl space-y-3">
        <div className="skeleton h-4 w-36 rounded-lg" />
        <div className="flex gap-2">
          <div className="skeleton h-6 w-40 rounded-full" />
          <div className="skeleton h-6 w-32 rounded-full" />
        </div>
        <div className="skeleton h-8 w-80 max-w-full rounded-xl" />
        <div className="skeleton h-4 w-full max-w-xl rounded-lg" />
      </div>

      <div className="mt-7 space-y-5">
        <div className="card flex gap-2 overflow-hidden p-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="skeleton h-10 w-36 shrink-0 rounded-xl" />
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="skeleton h-40 rounded-2xl" />
          ))}
        </div>
        <div className="skeleton h-72 w-full rounded-2xl" />
      </div>
    </div>
  );
}
