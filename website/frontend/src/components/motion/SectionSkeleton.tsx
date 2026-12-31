/**
 * Lightweight brand-matched skeleton fallback blocks for React.lazy code-split
 * sections and dedicated route pages while chunks download asynchronously.
 */

export function RoutePageSkeleton() {
  return (
    <section
      aria-label="Loading page content"
      className="min-h-[calc(100vh-4rem)] w-full pb-12 pt-6 overflow-x-clip animate-pulse"
    >
      <div className="w-full max-w-[1320px] mx-auto px-3.5 sm:px-8 lg:px-12 flex flex-col gap-6">
        <div className="flex items-center justify-between gap-3">
          <div className="h-9 w-32 rounded-full bg-[#e9dfd0]" />
          <div className="h-7 w-40 rounded-full bg-[#06214c]/15" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center border-b border-[#e1d4bc] pb-7">
          <div className="lg:col-span-7 flex flex-col gap-3">
            <div className="h-3.5 w-36 rounded-full bg-[#f5b700]/35" />
            <div className="h-9 w-4/5 rounded-xl bg-[#e6dccb]" />
            <div className="h-4 w-full max-w-xl rounded-lg bg-[#ede4d6]" />
            <div className="h-4 w-2/3 rounded-lg bg-[#ede4d6]" />
          </div>
          <div className="lg:col-span-5 h-44 rounded-2xl bg-[#06214c]/15" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[0, 1, 2, 3, 4, 5].map((item) => (
            <div
              key={item}
              className="rounded-[22px] border border-[#e5dac9] bg-white overflow-hidden p-4 flex flex-col gap-3"
            >
              <div className="aspect-[16/10] w-full rounded-xl bg-[#ece3d5]" />
              <div className="h-5 w-3/4 rounded-lg bg-[#e5dac9]" />
              <div className="h-3.5 w-1/2 rounded-lg bg-[#efe7da]" />
              <div className="h-9 w-full rounded-xl bg-[#06214c]/15" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function SectionBandSkeleton() {
  return (
    <section
      aria-label="Loading section"
      className="w-full py-10 sm:py-14 overflow-x-clip animate-pulse"
    >
      <div className="w-full max-w-[1320px] mx-auto px-3.5 sm:px-8 lg:px-12 flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <div className="h-3 w-32 rounded-full bg-[#f5b700]/35" />
          <div className="h-7 w-64 sm:w-96 rounded-xl bg-[#e6dccb]" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[0, 1, 2].map((item) => (
            <div
              key={item}
              className="h-52 rounded-2xl border border-[#e5dac9] bg-white/80 p-4 flex flex-col justify-between"
            >
              <div className="h-28 rounded-xl bg-[#ece3d5]" />
              <div className="space-y-2">
                <div className="h-4 w-3/4 rounded-lg bg-[#e5dac9]" />
                <div className="h-3 w-1/2 rounded-lg bg-[#efe7da]" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function FooterSkeleton() {
  return (
    <div
      aria-label="Loading footer"
      className="w-full bg-[#11191e] py-8 animate-pulse"
    >
      <div className="w-full max-w-[1320px] mx-auto px-4 sm:px-8 lg:px-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {[0, 1, 2, 3].map((col) => (
          <div key={col} className="space-y-2.5">
            <div className="h-5 w-28 rounded bg-white/12" />
            <div className="h-3 w-40 rounded bg-white/8" />
            <div className="h-3 w-32 rounded bg-white/8" />
            <div className="h-3 w-36 rounded bg-white/8" />
          </div>
        ))}
      </div>
    </div>
  );
}
