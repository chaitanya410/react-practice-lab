/** Animated aurora background: drifting blurred blobs + grid + film grain. */
export function Background() {
  return (
    <div className="bg" aria-hidden="true">
      <div className="bg-blob b1" />
      <div className="bg-blob b2" />
      <div className="bg-blob b3" />
      <div className="bg-blob b4" />
      <div className="bg-grid" />
      <div className="bg-noise" />
    </div>
  )
}
