import type { BriefContent } from './types'

export type Template = {
  slug: string
  name: string
  blurb: string
  tags: string[] // tags[0] is the category shown in the library sidebar
  content: BriefContent
}

// Starter template library. The first tag is the category; the rest are descriptive.
// In Phase 2 these become seeded rows; choosing one creates an editable copy for the Workspace.
export const TEMPLATES: Template[] = [
  // ---------- Design ----------
  {
    slug: 'logo-design',
    name: 'Logo Design Brief',
    blurb: 'Business details, style direction, colors, references and deliverables for a new logo.',
    tags: ['Design', 'Logo'],
    content: {
      title: 'Logo design brief',
      description: 'Tell me about your business so I can design the right logo for it.',
      questions: [
        { id: 'q1', type: 'short_text', label: 'Business name', required: true },
        { id: 'q2', type: 'long_text', label: 'What does your business do, in one sentence?', required: true },
        { id: 'q3', type: 'short_text', label: 'Who are your customers?', required: false },
        {
          id: 'q4',
          type: 'multiple_choice',
          label: 'Which words should describe the logo?',
          help: 'Pick up to three.',
          required: false,
          options: ['Warm', 'Crafted', 'Minimal', 'Playful', 'Bold', 'Elegant'],
        },
        { id: 'q5', type: 'short_text', label: 'Colors you like or want to avoid', required: false },
        { id: 'q6', type: 'file', label: 'Logos or references you like', required: false },
        {
          id: 'q7',
          type: 'single_choice',
          label: 'Where will the logo be used most?',
          required: false,
          options: ['Online', 'Print and signage', 'Packaging', 'All of these'],
        },
        { id: 'q8', type: 'date', label: 'When do you need the final files?', required: false },
        { id: 'q9', type: 'email', label: 'Your email', required: true },
      ],
    },
  },
  {
    slug: 'brand-identity',
    name: 'Brand Identity Brief',
    blurb: 'Audience, positioning, personality and the assets a full brand identity needs.',
    tags: ['Design', 'Brand'],
    content: {
      title: 'Brand identity brief',
      description: 'Help me understand your brand so the identity fits who you are and who you serve.',
      questions: [
        { id: 'q1', type: 'short_text', label: 'Brand name', required: true },
        { id: 'q2', type: 'long_text', label: 'What makes you different from competitors?', required: true },
        { id: 'q3', type: 'long_text', label: 'Describe your ideal customer', required: true },
        { id: 'q4', type: 'short_text', label: 'Three competitors or brands you admire', required: false },
        {
          id: 'q5',
          type: 'single_choice',
          label: 'How should the brand feel?',
          required: true,
          options: ['Friendly', 'Premium', 'Technical', 'Rebellious', 'Calm'],
        },
        {
          id: 'q6',
          type: 'multiple_choice',
          label: 'Which assets do you need?',
          required: true,
          options: ['Logo', 'Color palette', 'Typography', 'Business cards', 'Social templates', 'Brand guidelines'],
        },
        { id: 'q7', type: 'file', label: 'Existing brand files', required: false },
        { id: 'q8', type: 'date', label: 'Launch date', required: false },
        { id: 'q9', type: 'email', label: 'Your email', required: true },
        { id: 'q10', type: 'phone', label: 'Phone number', required: false },
      ],
    },
  },
  {
    slug: 'packaging-design',
    name: 'Packaging Design Brief',
    blurb: 'Product details, package type, must-have elements and print requirements.',
    tags: ['Design', 'Packaging'],
    content: {
      title: 'Packaging design brief',
      description: 'Tell me about your product so the packaging sells it on the shelf.',
      questions: [
        { id: 'q1', type: 'short_text', label: 'Product name', required: true },
        { id: 'q2', type: 'long_text', label: 'What is the product and who buys it?', required: true },
        {
          id: 'q3',
          type: 'single_choice',
          label: 'Package type',
          required: true,
          options: ['Box', 'Pouch', 'Bottle or jar', 'Label only', 'Other'],
        },
        { id: 'q4', type: 'short_text', label: 'Dimensions or sizes', required: false },
        {
          id: 'q5',
          type: 'multiple_choice',
          label: 'What must the packaging include?',
          required: false,
          options: ['Logo', 'Ingredients', 'Barcode', 'Nutrition facts', 'Legal text', 'QR code'],
        },
        { id: 'q6', type: 'file', label: 'Brand assets or references', required: false },
        { id: 'q7', type: 'date', label: 'Print deadline', required: false },
        { id: 'q8', type: 'email', label: 'Your email', required: true },
      ],
    },
  },

  // ---------- Web ----------
  {
    slug: 'website-design',
    name: 'Website Design Brief',
    blurb: 'Goals, pages, features and brand assets for a new website.',
    tags: ['Web', 'Website'],
    content: {
      title: 'Website design brief',
      description: 'Share your goals so I can design a site that works for your business.',
      questions: [
        { id: 'q1', type: 'short_text', label: 'Business name', required: true },
        { id: 'q2', type: 'long_text', label: 'What should the website achieve?', required: true },
        {
          id: 'q3',
          type: 'single_choice',
          label: 'How many pages?',
          required: false,
          options: ['1–3', '4–8', '9–15', '15+'],
        },
        {
          id: 'q4',
          type: 'multiple_choice',
          label: 'Which features do you need?',
          required: false,
          options: ['Contact form', 'Blog', 'Online store', 'Booking', 'Member login', 'Multi-language'],
        },
        { id: 'q5', type: 'short_text', label: 'Websites you like (URLs)', required: false },
        { id: 'q6', type: 'file', label: 'Logo and brand assets', required: false },
        {
          id: 'q7',
          type: 'single_choice',
          label: 'Platform preference',
          required: false,
          options: ['WordPress', 'Webflow', 'Shopify', 'Custom build', 'No preference'],
        },
        { id: 'q8', type: 'date', label: 'Launch date', required: false },
        { id: 'q9', type: 'email', label: 'Your email', required: true },
      ],
    },
  },
  {
    slug: 'landing-page',
    name: 'Landing Page Brief',
    blurb: 'One focused page — the goal, the offer, the sections and the call to action.',
    tags: ['Web', 'Landing Page'],
    content: {
      title: 'Landing page brief',
      description: 'One focused page — tell me the goal and the offer.',
      questions: [
        { id: 'q1', type: 'short_text', label: 'Product or offer name', required: true },
        { id: 'q2', type: 'long_text', label: 'What is the single goal of this page?', required: true },
        { id: 'q3', type: 'short_text', label: 'Who is the audience?', required: false },
        { id: 'q4', type: 'short_text', label: 'Call-to-action text', required: false },
        {
          id: 'q5',
          type: 'multiple_choice',
          label: 'Which sections do you need?',
          required: false,
          options: ['Hero', 'Features', 'Testimonials', 'Pricing', 'FAQ', 'Signup form'],
        },
        { id: 'q6', type: 'file', label: 'Copy and assets', required: false },
        { id: 'q7', type: 'date', label: 'Deadline', required: false },
        { id: 'q8', type: 'email', label: 'Your email', required: true },
      ],
    },
  },
  {
    slug: 'mobile-app-ui',
    name: 'App UI Design Brief',
    blurb: 'Platform, key screens, style references and deliverables for an app.',
    tags: ['Web', 'App UI'],
    content: {
      title: 'App UI design brief',
      description: 'Describe your app so I can design screens that fit it.',
      questions: [
        { id: 'q1', type: 'short_text', label: 'App name', required: true },
        { id: 'q2', type: 'long_text', label: 'What does the app do?', required: true },
        {
          id: 'q3',
          type: 'single_choice',
          label: 'Platform',
          required: true,
          options: ['iOS', 'Android', 'Both', 'Web app'],
        },
        {
          id: 'q4',
          type: 'multiple_choice',
          label: 'Which key screens do you need?',
          required: false,
          options: ['Onboarding', 'Home or feed', 'Profile', 'Settings', 'Checkout', 'Chat'],
        },
        { id: 'q5', type: 'short_text', label: 'Apps you admire', required: false },
        { id: 'q6', type: 'file', label: 'Wireframes or brand assets', required: false },
        { id: 'q7', type: 'date', label: 'Deadline', required: false },
        { id: 'q8', type: 'email', label: 'Your email', required: true },
      ],
    },
  },

  // ---------- Video ----------
  {
    slug: 'video-editing',
    name: 'Video Editing Brief',
    blurb: 'Footage, length, story and the cuts you need delivered.',
    tags: ['Video', 'Editing'],
    content: {
      title: 'Video editing brief',
      description: 'Send me the footage details and the vibe you want.',
      questions: [
        { id: 'q1', type: 'short_text', label: 'Project name', required: true },
        {
          id: 'q2',
          type: 'single_choice',
          label: 'Video type',
          required: true,
          options: ['YouTube', 'Social reel', 'Ad', 'Event recap', 'Tutorial'],
        },
        { id: 'q3', type: 'short_text', label: 'Final length', required: false },
        { id: 'q4', type: 'long_text', label: 'What is the story or message?', required: true },
        {
          id: 'q5',
          type: 'multiple_choice',
          label: 'Which deliverables?',
          required: false,
          options: ['Main edit', 'Vertical cut', 'Subtitles', 'Thumbnail', 'Teaser clips'],
        },
        { id: 'q6', type: 'file', label: 'Footage and assets (link or upload)', required: false },
        { id: 'q7', type: 'date', label: 'Deadline', required: false },
        { id: 'q8', type: 'email', label: 'Your email', required: true },
      ],
    },
  },
  {
    slug: 'motion-graphics',
    name: 'Motion Graphics Brief',
    blurb: 'Style, length, message and where the animation will run.',
    tags: ['Video', 'Motion'],
    content: {
      title: 'Motion graphics brief',
      description: 'Tell me what you want animated and where it will run.',
      questions: [
        { id: 'q1', type: 'short_text', label: 'Project name', required: true },
        { id: 'q2', type: 'long_text', label: 'What should the animation explain or show?', required: true },
        {
          id: 'q3',
          type: 'single_choice',
          label: 'Style',
          required: false,
          options: ['2D flat', 'Kinetic type', '3D', 'Character', 'Logo sting'],
        },
        { id: 'q4', type: 'short_text', label: 'Length', required: false },
        {
          id: 'q5',
          type: 'multiple_choice',
          label: 'Where will it run?',
          required: false,
          options: ['Social', 'Website', 'Ads', 'Presentation', 'TV'],
        },
        { id: 'q6', type: 'file', label: 'Script or assets', required: false },
        { id: 'q7', type: 'date', label: 'Deadline', required: false },
        { id: 'q8', type: 'email', label: 'Your email', required: true },
      ],
    },
  },

  // ---------- Photography ----------
  {
    slug: 'photoshoot',
    name: 'Photoshoot Brief',
    blurb: 'Shoot type, location, deliverables and the look you want.',
    tags: ['Photography', 'Shoot'],
    content: {
      title: 'Photoshoot brief',
      description: 'Share the details so I can plan the shoot.',
      questions: [
        { id: 'q1', type: 'short_text', label: 'Project name', required: true },
        {
          id: 'q2',
          type: 'single_choice',
          label: 'Shoot type',
          required: true,
          options: ['Portrait', 'Event', 'Product', 'Lifestyle', 'Real estate'],
        },
        { id: 'q3', type: 'short_text', label: 'Location', required: false },
        { id: 'q4', type: 'long_text', label: 'What is the shoot for?', required: true },
        { id: 'q5', type: 'short_text', label: 'How many final images?', required: false },
        { id: 'q6', type: 'file', label: 'Mood board or references', required: false },
        { id: 'q7', type: 'date', label: 'Shoot date', required: false },
        { id: 'q8', type: 'email', label: 'Your email', required: true },
      ],
    },
  },
  {
    slug: 'product-photography',
    name: 'Product Photography Brief',
    blurb: 'Products, background style, shot types and where the photos will be used.',
    tags: ['Photography', 'Product'],
    content: {
      title: 'Product photography brief',
      description: 'Tell me about your products and how you will use the photos.',
      questions: [
        { id: 'q1', type: 'short_text', label: 'Brand name', required: true },
        { id: 'q2', type: 'short_text', label: 'How many products?', required: false },
        {
          id: 'q3',
          type: 'single_choice',
          label: 'Background style',
          required: false,
          options: ['White / clean', 'Lifestyle scene', 'Colored', 'Outdoor', 'Mixed'],
        },
        {
          id: 'q4',
          type: 'multiple_choice',
          label: 'Which shot types?',
          required: false,
          options: ['Front', 'Angles', 'Detail / macro', 'In use', 'Group', '360°'],
        },
        { id: 'q5', type: 'long_text', label: 'Where will the photos be used?', required: false },
        { id: 'q6', type: 'file', label: 'Product list or references', required: false },
        { id: 'q7', type: 'date', label: 'Deadline', required: false },
        { id: 'q8', type: 'email', label: 'Your email', required: true },
      ],
    },
  },

  // ---------- Marketing ----------
  {
    slug: 'social-media-design',
    name: 'Social Media Design Brief',
    blurb: 'Platforms, formats, content goals, brand assets and posting schedule.',
    tags: ['Marketing', 'Social'],
    content: {
      title: 'Social media design brief',
      description: 'Share what you need for your social channels and I will plan the designs.',
      questions: [
        { id: 'q1', type: 'short_text', label: 'Business or account name', required: true },
        {
          id: 'q2',
          type: 'multiple_choice',
          label: 'Which platforms?',
          required: true,
          options: ['Instagram', 'TikTok', 'Facebook', 'LinkedIn', 'X'],
        },
        {
          id: 'q3',
          type: 'multiple_choice',
          label: 'Which formats?',
          required: true,
          options: ['Posts', 'Carousels', 'Stories', 'Reels covers', 'Ads'],
        },
        { id: 'q4', type: 'short_text', label: 'How many designs per month?', required: true },
        { id: 'q5', type: 'long_text', label: 'What should the content achieve?', required: false },
        { id: 'q6', type: 'file', label: 'Logo, fonts and brand assets', required: false },
        { id: 'q7', type: 'date', label: 'First posting date', required: false },
        { id: 'q8', type: 'email', label: 'Your email', required: true },
      ],
    },
  },
  {
    slug: 'seo-audit',
    name: 'SEO Audit Brief',
    blurb: 'Site URL, goals, keywords, competitors and the areas to focus on.',
    tags: ['Marketing', 'SEO'],
    content: {
      title: 'SEO audit brief',
      description: 'Give me the details and goals so I can audit your site.',
      questions: [
        { id: 'q1', type: 'short_text', label: 'Website URL', required: true },
        { id: 'q2', type: 'long_text', label: 'What are your main goals?', required: true },
        { id: 'q3', type: 'short_text', label: 'Target keywords', required: false },
        { id: 'q4', type: 'short_text', label: 'Main competitors', required: false },
        {
          id: 'q5',
          type: 'single_choice',
          label: 'Current monthly traffic',
          required: false,
          options: ['Under 1k', '1k–10k', '10k–50k', '50k+', 'Not sure'],
        },
        {
          id: 'q6',
          type: 'multiple_choice',
          label: 'Which areas to focus on?',
          required: false,
          options: ['Technical', 'On-page', 'Content', 'Backlinks', 'Local SEO'],
        },
        { id: 'q7', type: 'date', label: 'Deadline', required: false },
        { id: 'q8', type: 'email', label: 'Your email', required: true },
      ],
    },
  },
  {
    slug: 'email-campaign',
    name: 'Email Campaign Brief',
    blurb: 'Campaign type, message, audience, call to action and send date.',
    tags: ['Marketing', 'Email'],
    content: {
      title: 'Email campaign brief',
      description: 'Tell me about the campaign and your list.',
      questions: [
        { id: 'q1', type: 'short_text', label: 'Campaign name', required: true },
        {
          id: 'q2',
          type: 'single_choice',
          label: 'Campaign type',
          required: true,
          options: ['Newsletter', 'Promotion', 'Welcome series', 'Re-engagement', 'Launch'],
        },
        { id: 'q3', type: 'long_text', label: 'What is the main message or offer?', required: true },
        { id: 'q4', type: 'short_text', label: 'Audience or list size', required: false },
        { id: 'q5', type: 'short_text', label: 'Call to action', required: false },
        {
          id: 'q6',
          type: 'single_choice',
          label: 'Email platform',
          required: false,
          options: ['Mailchimp', 'Klaviyo', 'HubSpot', 'Other', 'No preference'],
        },
        { id: 'q7', type: 'date', label: 'Send date', required: false },
        { id: 'q8', type: 'email', label: 'Your email', required: true },
      ],
    },
  },

  // ---------- Writing ----------
  {
    slug: 'copywriting',
    name: 'Copywriting Brief',
    blurb: 'The piece, the audience, the tone and the length you need written.',
    tags: ['Writing', 'Copy'],
    content: {
      title: 'Copywriting brief',
      description: 'Share the piece, the audience and the tone.',
      questions: [
        { id: 'q1', type: 'short_text', label: 'Project name', required: true },
        {
          id: 'q2',
          type: 'single_choice',
          label: 'What do you need written?',
          required: true,
          options: ['Website copy', 'Landing page', 'Ads', 'Product descriptions', 'Emails'],
        },
        { id: 'q3', type: 'long_text', label: 'Who is the audience and what is the goal?', required: true },
        {
          id: 'q4',
          type: 'single_choice',
          label: 'Tone',
          required: false,
          options: ['Friendly', 'Professional', 'Playful', 'Bold', 'Luxury'],
        },
        { id: 'q5', type: 'short_text', label: 'Word count or length', required: false },
        { id: 'q6', type: 'file', label: 'Brand or voice guide', required: false },
        { id: 'q7', type: 'date', label: 'Deadline', required: false },
        { id: 'q8', type: 'email', label: 'Your email', required: true },
      ],
    },
  },
  {
    slug: 'blog-content',
    name: 'Blog & Content Brief',
    blurb: 'Topics, keywords, cadence and tone for an ongoing content plan.',
    tags: ['Writing', 'Content'],
    content: {
      title: 'Blog & content brief',
      description: 'Tell me the topics and how often you want to publish.',
      questions: [
        { id: 'q1', type: 'short_text', label: 'Brand or site name', required: true },
        { id: 'q2', type: 'long_text', label: 'What topics should we cover?', required: true },
        { id: 'q3', type: 'short_text', label: 'Target keywords', required: false },
        {
          id: 'q4',
          type: 'single_choice',
          label: 'Articles per month',
          required: false,
          options: ['1–2', '3–4', '5–8', '8+'],
        },
        { id: 'q5', type: 'short_text', label: 'Typical word count', required: false },
        {
          id: 'q6',
          type: 'single_choice',
          label: 'Tone',
          required: false,
          options: ['Informative', 'Conversational', 'Expert', 'Storytelling'],
        },
        { id: 'q7', type: 'file', label: 'Examples you like', required: false },
        { id: 'q8', type: 'date', label: 'First delivery', required: false },
        { id: 'q9', type: 'email', label: 'Your email', required: true },
      ],
    },
  },
]

export const getTemplate = (slug: string) => TEMPLATES.find((t) => t.slug === slug)
