// All site content lives here. Edit this file to change what the stations say.
// slots: headings with space for details. To fill one, change 'Heading' to ['Heading', 'Your text'].
export const STATIONS = [
  {
    id: 'school', name: 'Kendriya Vidyalaya', tag: 'Where the line begins', when: 'Paschim Vihar, Delhi · 2019 and 2021', color: '#ffb000',
    big: ['91.6%', '92%'], bigLabel: 'CBSE boards, Class X and Class XII',
    slots: [
      ['Class X · 2019', '91.6% in Science, Maths, English, Hindi and Social Studies'],
      ['Class XII · 2021', '92% in Physics, Chemistry, Maths, Computer Science and English'],
      
    ],
  },
  {
    id: 'dtu', name: 'Delhi Technological University', tag: 'The long tunnel', when: '2022 – 2026', color: '#ff5d8f',
    text: 'B.Tech, Electronics and Communication Engineering.',
    chips: ['Data Structures & Algorithms', 'OOP', 'DBMS', 'Operating Systems', 'Computer Networks'],
    
  },
  {
    id: 'univoc', name: 'Univoc Foundation', tag: 'First stop on the job', when: 'Internship 1', color: '#b57bff',
    text: 'Front-end Intern. Optimised and rebuilt the foundation\'s existing website.',
    points: [
      'Cut page load time by 30% by optimising the front end we were handed.',
      'Redesigned the layout and navigation in Figma, then rebuilt it so visitors find what they need with less effort.',
      'Made room for the foundation to showcase more of its events.',
      'Restructured the code into a scalable architecture that is easier to extend.',
    ],
    lines: {
      'Tools I used': ['HTML5', 'CSS3', 'JavaScript', 'React', 'Tailwind CSS', 'Figma', 'Git', 'GitHub', 'SQL'],
    },
  },
  {
    id: 'bharatfare', name: 'BharatFare', tag: 'Down into the backend', when: 'Jan – Apr 2026 · Remote', color: '#2ee6c5',
    text: 'Backend Engineering Intern.',
    points: [
      'Designed and deployed REST microservices in Java and Spring Boot, with OpenAPI contracts.',
      'Secured core endpoints with Spring Security, JWT and role-based access control.',
      'Wrote automated tests with JUnit, Mockito and WireMock.',
    ],
    links: [['View certificate', 'https://drive.google.com/file/d/1jSo3MSikqk-VCe-LZ5jzkiGejZm0oThA/view']],
    
  },
  {
    id: 'cashkaro', name: 'CashKaro', tag: 'You are here', when: 'Jul 2026 – Present · Gurugram', color: '#ff7a2f',
    text: 'MERN Stack Engineering Intern.',
    points: [
      'Maintain Node.js and Express services on MySQL that handle high-concurrency cashback transactions.',
      'Ship React dashboard flows, using batching and caching to cut repeat API calls.',
      'Tune slow queries, indexes and schema migrations on core reporting tables.',
    ],
    
  },
  {
    id: 'projects', name: 'Project Yard', tag: 'Trains I built', when: '2025 – 2026', color: '#4da3ff',
    cards: [
      { title: 'Sensai', sub: 'AI career coach', stat: '78%', statLabel: 'less first-load JavaScript', stack: 'Next.js · PostgreSQL · Gemini · Clerk',
        live: 'https://sensai-the-ai-coach.vercel.app', code: 'https://github.com/Deep-codes76/SENSAI-THE-AI-COACH' },
      { title: 'OurDiary', sub: 'Realtime collaboration', stat: '47K', statLabel: 'lines of TypeScript', stack: 'TypeScript · Supabase · Cloudinary',
        live: 'https://ourdiary-f2qa.onrender.com', code: 'https://github.com/deepanshuck-star/ourdiary' },
      { title: 'Churn Dashboard', sub: 'Customer churn analysis', stat: '50K+', statLabel: 'records processed', stack: 'Python · Scikit-learn · SQL · Power BI' },
    ],
    slots: ['More projects'],
  },
  {
    id: 'skills', name: 'Skills Interchange', tag: 'Change here for any stack', when: 'All lines', color: '#9be15d',
    lines: {
      Languages: ['Java', 'JavaScript', 'TypeScript', 'Python', 'C++', 'SQL'],
      Backend: ['Spring Boot', 'Spring Security', 'Hibernate', 'Node.js', 'Express'],
      Frontend: ['React', 'Next.js', 'Tailwind CSS'],
      Data: ['MySQL', 'PostgreSQL', 'MongoDB', 'Redis'],
      Cloud: ['AWS', 'Azure', 'Docker', 'Kubernetes', 'GitHub Actions'],
    },
  },
  {
    id: 'trophies', name: 'Trophy Vault', tag: 'Hidden platform', when: 'Achievements', color: '#ffe14d',
    cards: [
      { title: 'LeetCode', stat: '350+', statLabel: 'problems solved' },
      { title: 'GSSoC', stat: '2025', statLabel: 'open-source contributor' },
      { title: 'Microsoft Azure', stat: 'Cloud', statLabel: 'Cloud Computing certification',
        cert: 'https://drive.google.com/file/d/1E2KubQVpMNjChKBArZGCH-kv_SbbUAzT/view' },
    ],
    
  },
  {
    id: 'next', name: 'Next Stop: Your Team', tag: 'Terminus', when: 'Open to talk', color: '#ff4d4d',
    text: 'The train stops here until you tell it where to go.',
    links: [
      ['Email me', 'mailto:deepanshuis18@gmail.com'],
      ['GitHub', 'https://github.com/Deep-codes76'],
      ['LinkedIn', 'https://www.linkedin.com/in/deepanshu-kumar-4412b02bb'],
      ['LeetCode', 'https://leetcode.com/u/deep_codes007'],
    ],
  },
];
