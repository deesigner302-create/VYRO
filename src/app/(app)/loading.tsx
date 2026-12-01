export default function AppLoading() {
  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <div className="skeleton h-7 w-64" />
        <div className="skeleton h-4 w-96 max-w-full" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="card p-5">
            <div className="skeleton h-3.5 w-24" />
            <div className="skeleton mt-4 h-7 w-32" />
            <div className="skeleton mt-4 h-3 w-full" />
          </div>
        ))}
      </div>
      <div className="card p-5">
        <div className="skeleton h-4 w-40" />
        <div className="skeleton mt-4 h-[260px] w-full" />
      </div>
      <div className="grid gap-3 lg:grid-cols-3">
        <div className="card h-52 p-5 lg:col-span-2">
          <div className="skeleton h-4 w-36" />
          <div className="skeleton mt-4 h-36 w-full" />
        </div>
        <div className="card h-52 p-5">
          <div className="skeleton h-4 w-28" />
          <div className="skeleton mt-4 h-36 w-full" />
        </div>
      </div>
    </div>
  );
}
