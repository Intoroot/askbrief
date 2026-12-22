const steps = [
  { n: '01', title: 'Choose a template', text: 'Pick a brief built for your service and adjust the questions to fit how you work.' },
  { n: '02', title: 'Share the link', text: 'Publish the brief and send its secure link to your client. They don’t need an account.' },
  { n: '03', title: 'Review and start', text: 'Get organized answers and files, accept the brief, and create the project.' },
]

export function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-20 bg-canvas py-20 md:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <h2 className="text-center text-3xl font-semibold tracking-tight text-gray-900 sm:text-4xl">
          How it works
        </h2>
        <ol className="mt-12 grid gap-4 md:grid-cols-3">
          {steps.map((s) => (
            <li key={s.n} className="panel p-6">
              <span className="pill pill-blue">Step {s.n}</span>
              <h3 className="mt-4 font-semibold text-gray-900">{s.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-gray-500">{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
