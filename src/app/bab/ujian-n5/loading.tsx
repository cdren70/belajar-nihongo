export default function ExamLoading() {
  return (
    <div className="container-page py-8 md:py-12" aria-busy="true" aria-label="Menyiapkan ujian">
      <div className="space-y-6">
        <div className="space-y-2.5">
          <div className="skeleton h-4 w-44 rounded-lg" />
          <div className="flex flex-wrap gap-2">
            <div className="skeleton h-6 w-40 rounded-full" />
            <div className="skeleton h-6 w-36 rounded-full" />
          </div>
          <div className="skeleton h-8 w-80 max-w-full rounded-xl" />
          <div className="skeleton h-4 w-full max-w-2xl rounded-lg" />
        </div>

        <div className="card space-y-5 p-6">
          <div className="flex items-center justify-between">
            <div className="skeleton h-5 w-36 rounded-lg" />
            <div className="skeleton h-7 w-24 rounded-full" />
          </div>
          <div className="skeleton h-2 w-full rounded-full" />
          <div className="skeleton h-24 w-full rounded-2xl" />
          <div className="grid gap-3 sm:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="skeleton h-14 w-full rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
