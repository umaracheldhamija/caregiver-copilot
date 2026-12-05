// The blurred color blobs from the Figma file, placed where the design puts them.
// Each image already contains its own blur, so it is wider than the blob it shows.
const BLOBS = [
  { src: "/aurora/a1.svg", left: -151, top: -211, width: 480, height: 440 },
  { src: "/aurora/a2.svg", left: -251, top: -131, width: 460, height: 420 },
  { src: "/aurora/a3.svg", left: 69, top: -151, width: 480, height: 400 },
  { src: "/aurora/a4.svg", left: 109, top: 29, width: 440, height: 380 },
];

export default function Aurora() {
  return (
    <div className="aurora" aria-hidden>
      {BLOBS.map((b) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={b.src} src={b.src} alt="" style={{ left: b.left, top: b.top, width: b.width, height: b.height }} />
      ))}
    </div>
  );
}
