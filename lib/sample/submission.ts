// TEMPORARY SAMPLE DATA for the UI only. Remove when Submissions come from the
// database (Phase 4). Every screen that uses it says so.
export const SAMPLE_SUBMISSION = {
  id: 'sample',
  briefTitle: 'Logo design brief',
  submittedAt: '2026-12-01T14:32:00Z',
  client: { name: 'Youssef Benali', email: 'youssef@atlascoffee.ma', phone: '+212 6 12 34 56 78' },
  answers: [
    { label: 'Business name', value: 'Atlas Coffee Roasters' },
    { label: 'What does your business do, in one sentence?', value: 'Small-batch roastery and café in Marrakech.' },
    { label: 'Who are your customers?', value: 'Locals and visitors who care where their coffee comes from.' },
    { label: 'Which words should describe the logo?', value: ['Warm', 'Crafted'] },
    { label: 'Colors you like or want to avoid', value: 'Earthy browns and terracotta. No neon.' },
    { label: 'Where will the logo be used most?', value: 'All of these' },
    { label: 'When do you need the final files?', value: '1 March 2027' },
  ],
  files: [
    { name: 'references.pdf', size: '2.4 MB' },
    { name: 'old-sign.jpg', size: '860 KB' },
  ],
}
