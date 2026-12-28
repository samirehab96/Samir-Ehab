export function EditorialAtmosphere() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none select-none overflow-hidden bg-[#070709]"
    >
      {/* Dramatic red-noir comic washes matching the illustrated studio cover */}
      <div
        className="absolute -top-28 -end-28 w-[58vw] h-[58vw] max-w-[820px] max-h-[820px] rounded-full opacity-55"
        style={{
          background:
            'radial-gradient(circle, rgba(220,30,38,0.22) 0%, rgba(139,18,23,0.09) 40%, rgba(7,7,9,0) 72%)',
        }}
      />
      <div
        className="absolute top-[36%] -start-36 w-[52vw] h-[52vw] max-w-[700px] max-h-[700px] rounded-full opacity-35"
        style={{
          background:
            'radial-gradient(circle, rgba(241,233,216,0.09) 0%, rgba(241,233,216,0.02) 45%, rgba(7,7,9,0) 75%)',
        }}
      />
      <div
        className="absolute bottom-[-16%] end-[10%] w-[50vw] h-[50vw] max-w-[660px] max-h-[660px] rounded-full opacity-40"
        style={{
          background:
            'radial-gradient(circle, rgba(220,30,38,0.16) 0%, rgba(7,7,9,0) 70%)',
        }}
      />

      {/* Subtle diagonal comic panel ink lines across backdrop */}
      <div
        className="absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            'repeating-linear-gradient(-18deg, #F1E9D8 0 1px, transparent 1px 120px)',
        }}
      />

      {/* Graphic-novel halftone dot texture + paper grain */}
      <div className="absolute inset-0 comic-halftone opacity-55" />
      <div className="absolute inset-0 editorial-grain opacity-70" />
    </div>
  );
}
