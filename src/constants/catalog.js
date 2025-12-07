export const DISCIPLINES = [
  {
    id: 'cs',
    label: 'Computer Science',
    departments: [
      {
        id: 'cs-general',
        label: 'General CS',
        courses: ['Algorithms', 'Data Structures', 'Operating Systems', 'Distributed Systems'],
      },
      {
        id: 'ai',
        label: 'Artificial Intelligence',
        courses: ['Machine Learning', 'Deep Learning', 'Natural Language Processing', 'Computer Vision'],
      },
      {
        id: 'se',
        label: 'Software Engineering',
        courses: ['Software Architecture', 'DevOps', 'Quality Assurance', 'Requirements Engineering'],
      },
      {
        id: 'cs-security',
        label: 'Cybersecurity',
        courses: ['Intro to Security', 'Applied Cryptography', 'Network Security', 'Cloud Security'],
      },
    ],
  },
  {
    id: 'it',
    label: 'Information Technology',
    departments: [
      {
        id: 'it-systems',
        label: 'Systems & Infrastructure',
        courses: ['Systems Administration', 'Cloud Operations', 'Virtualization', 'IT Automation'],
      },
      {
        id: 'it-management',
        label: 'IT Management',
        courses: ['IT Governance', 'Project Management', 'Business Analysis', 'IT Service Management'],
      },
    ],
  },
  {
    id: 'ds',
    label: 'Data Science',
    departments: [
      {
        id: 'ds-analytics',
        label: 'Analytics',
        courses: ['Data Mining', 'Predictive Analytics', 'Data Visualization', 'Business Intelligence'],
      },
      {
        id: 'ds-engineering',
        label: 'Data Engineering',
        courses: ['Data Pipelines', 'Data Warehousing', 'Streaming Systems', 'ETL Automation'],
      },
    ],
  },
]

export const COMPLEXITY_LEVELS = [
  { id: 'beginner', label: 'Beginner' },
  { id: 'intermediate', label: 'Intermediate' },
  { id: 'advanced', label: 'Advanced' },
  { id: 'unspecified', label: 'Not specified' },
]

export const RESOURCE_TYPES = [
  { id: 'link', label: 'External Link' },
  { id: 'document', label: 'Document / PDF' },
  { id: 'presentation', label: 'Presentation' },
  { id: 'image', label: 'Image Gallery' },
  { id: 'video', label: 'Video' },
  { id: 'code', label: 'Code Repository' },
]
