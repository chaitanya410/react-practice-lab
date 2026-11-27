import { useState } from 'react'

/*
 * PhotoGallery — another code-split widget (default export for React.lazy).
 * The "photos" are layered CSS gradients, so the demo works fully offline.
 */

const PHOTOS = [
  { title: 'Aurora', place: 'Tromsø', hue: 160 },
  { title: 'Dunes', place: 'Jaisalmer', hue: 28 },
  { title: 'Lagoon', place: 'Andaman', hue: 190 },
  { title: 'Monsoon', place: 'Munnar', hue: 120 },
  { title: 'Dusk', place: 'Varanasi', hue: 330 },
  { title: 'Glacier', place: 'Ladakh', hue: 210 },
  { title: 'Bloom', place: 'Kashmir', hue: 300 },
  { title: 'Ember', place: 'Hampi', hue: 12 },
  { title: 'Nebula', place: 'Spiti', hue: 260 },
]

function photoBackground(hue) {
  return [
    `radial-gradient(circle at 28% 26%, hsl(${hue} 95% 78% / 0.95), transparent 32%)`,
    `radial-gradient(circle at 78% 72%, hsl(${(hue + 60) % 360} 85% 58% / 0.75), transparent 45%)`,
    `linear-gradient(160deg, hsl(${hue} 60% 34%), hsl(${(hue + 40) % 360} 70% 14%))`,
  ].join(', ')
}

function Photo({ photo, large = false }) {
  return (
    <div
      style={{
        position: 'relative',
        overflow: 'hidden',
        borderRadius: large ? 16 : 10,
        aspectRatio: large ? '16 / 8' : '1',
        background: photoBackground(photo.hue),
      }}
    >
      {/* A mountain silhouette so the gradient reads like a landscape photo. */}
      <span
        style={{
          position: 'absolute',
          inset: 'auto 0 0 0',
          height: '48%',
          background: `hsl(${photo.hue} 45% 9% / 0.85)`,
          clipPath: 'polygon(0 100%, 0 62%, 18% 30%, 34% 58%, 52% 12%, 70% 52%, 84% 34%, 100% 60%, 100% 100%)',
        }}
      />
      {large && (
        <span style={{ position: 'absolute', left: 14, bottom: 10, color: '#fff', textShadow: '0 2px 10px rgba(0,0,0,0.6)' }}>
          <strong style={{ display: 'block', fontSize: 17 }}>{photo.title}</strong>
          <span style={{ fontSize: 12, opacity: 0.8 }}>{photo.place}</span>
        </span>
      )}
    </div>
  )
}

export default function PhotoGallery() {
  const [selected, setSelected] = useState(0)

  return (
    <div className="stack-sm fade-in">
      <Photo photo={PHOTOS[selected]} large />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(9, 1fr)', gap: 6 }}>
        {PHOTOS.map((photo, i) => (
          <button
            key={photo.title}
            type="button"
            onClick={() => setSelected(i)}
            aria-label={`Show ${photo.title}`}
            aria-pressed={selected === i}
            style={{
              padding: 0,
              border: 0,
              background: 'none',
              cursor: 'pointer',
              borderRadius: 10,
              outline: selected === i ? '2px solid var(--violet)' : 'none',
              outlineOffset: 2,
              opacity: selected === i ? 1 : 0.7,
              transition: 'opacity 0.2s',
            }}
          >
            <Photo photo={photo} />
          </button>
        ))}
      </div>
    </div>
  )
}
