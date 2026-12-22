const sides = [
  {
    title: 'Your client',
    items: [
      'Opens your link on a phone or laptop. No account, no app.',
      'Their answers are saved as they type, so they can finish later.',
      'Attaches logos, photos and references right in the brief.',
      'Submits once and sees a confirmation.',
    ],
  },
  {
    title: 'You',
    items: [
      'Start from a logo, brand identity or social media template and change any question.',
      'Publish the brief and share one secure link.',
      'Read every answer and file in one organized submission.',
      'Accept it and turn it into a project with the client’s details filled in.',
    ],
  },
]

export function Features() {
  return (
    <section id="how-it-works" className="scroll-mt-20 border-t border-line bg-canvas">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 md:py-24">
        <h2 className="max-w-[28ch] text-3xl font-semibold tracking-[-0.025em] sm:text-4xl">
          One brief, filled in once, by the person who knows the answers.
        </h2>
        <div className="mt-14 grid gap-12 md:grid-cols-2 md:gap-16">
          {sides.map((side) => (
            <div key={side.title}>
              <h3 className="border-b border-ink pb-3 font-semibold">{side.title}</h3>
              <ul className="divide-y divide-line">
                {side.items.map((item) => (
                  <li key={item} className="py-4 leading-relaxed text-gray-700">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
