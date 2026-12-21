export default function KanaLoading() {
  return (
    <div className="container-page py-10 md:py-14" aria-busy="true" aria-label="Memuat Dojo Kana">
      <div className="max-w-2xl space-y-3">
        <div className="skeleton h-6 w-40 rounded-full" />
        <div className="skeleton h-9 w-72 max-w-full rounded-xl" />
        <div className="skeleton h-4 w-full max-w-lg rounded-lg" />
      </div>

      <div className="mt-8 flex flex-wrap gap-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="skeleton h-10 w-28 rounded-xl" />
        ))}
      </div>

      <div className="mt-6 grid grid-cols-5 gap-2.5 sm:max-w-xl">
        {Array.from({ length: 25 }).map((_, i) => (
          <div key={i} className="skeleton aspect-square rounded-2xl" />
        ))}
      </div>
    </div>
  );
}
