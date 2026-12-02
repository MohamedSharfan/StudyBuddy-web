/** Placeholder shown while an admin page loads. */
export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading" className="space-y-6">
      <div className="space-y-2">
        <div className="a-skeleton h-7 w-48" />
        <div className="a-skeleton h-4 w-80 max-w-full" />
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="a-skeleton h-[104px] !rounded-xl" />
        ))}
      </div>
      <div className="a-skeleton h-72 !rounded-xl" />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="a-skeleton h-56 !rounded-xl" />
        <div className="a-skeleton h-56 !rounded-xl" />
      </div>
    </div>
  );
}
