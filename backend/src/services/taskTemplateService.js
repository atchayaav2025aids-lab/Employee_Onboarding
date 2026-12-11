const addDays = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
};

const BASE_TASKS = [
  {
    title: 'Complete Employee Profile & Emergency Contacts',
    description: 'Verify personal details, bank/tax info, and emergency contacts in the portal.',
    category: 'HR Policy',
    daysFromNow: 2,
  },
  {
    title: 'Read Company Code of Conduct & Leave Policy',
    description: 'Review workplace conduct, work hours, and leave guidelines in the Company Handbook.',
    category: 'HR Policy',
    daysFromNow: 4,
  },
  {
    title: 'Complete Information Security & Data Privacy Acknowledgment',
    description: 'Review password hygiene, device security, and confidential data handling rules.',
    category: 'Compliance',
    daysFromNow: 5,
  },
];

const ROLE_DEPARTMENT_TASKS = {
  engineering: [
    {
      title: 'Set Up GitHub, SSH Keys & Local Development Environment',
      description: 'Configure GitHub 2FA, clone core repositories, and run the local test suite.',
      category: 'Technical',
      daysFromNow: 3,
    },
    {
      title: 'Configure Cloud / Staging Access & Environment Variables',
      description: 'Request staging credentials and verify API connectivity.',
      category: 'Technical',
      daysFromNow: 6,
    },
    {
      title: 'Shadow First Pull Request & Architecture Walkthrough',
      description: 'Pair with a buddy/mentor to understand branching, code review, and CI/CD.',
      category: 'Learning',
      daysFromNow: 8,
    },
  ],
  hr: [
    {
      title: 'Review Hiring & Onboarding SOPs',
      description: 'Familiarize yourself with candidate evaluation checklists and onboarding workflows.',
      category: 'HR Policy',
      daysFromNow: 3,
    },
    {
      title: 'Audit Handbook Documents & Compliance Templates',
      description: 'Verify up-to-date policies and statutory onboarding forms.',
      category: 'Compliance',
      daysFromNow: 6,
    },
  ],
  sales: [
    {
      title: 'Set Up CRM Workspace & Email Templates',
      description: 'Log into CRM, import pipeline view, and review outreach guidelines.',
      category: 'Technical',
      daysFromNow: 3,
    },
    {
      title: 'Complete Product Positioning & Pitch Deck Review',
      description: 'Study core product value propositions, pricing tiers, and objection handling.',
      category: 'Learning',
      daysFromNow: 7,
    },
  ],
};

function generatePersonalizedTasks({ department = '', jobRole = '', employeeId, assignedBy }) {
  const combined = `${department} ${jobRole}`.toLowerCase();
  let extraTasks = [];

  if (
    combined.includes('engineer') ||
    combined.includes('developer') ||
    combined.includes('software') ||
    combined.includes('tech') ||
    combined.includes('it')
  ) {
    extraTasks = ROLE_DEPARTMENT_TASKS.engineering;
  } else if (combined.includes('hr') || combined.includes('human')) {
    extraTasks = ROLE_DEPARTMENT_TASKS.hr;
  } else if (combined.includes('sales') || combined.includes('marketing') || combined.includes('growth')) {
    extraTasks = ROLE_DEPARTMENT_TASKS.sales;
  } else {
    extraTasks = [
      {
        title: `Department Orientation: ${department || 'General'} (${jobRole || 'Role'})`,
        description: 'Meet team lead and review key deliverables for your first 30 days.',
        category: 'Learning',
        daysFromNow: 5,
      },
    ];
  }

  return [...BASE_TASKS, ...extraTasks].map((tpl) => ({
    employee: employeeId,
    assignedBy,
    title: tpl.title,
    description: tpl.description,
    category: tpl.category,
    status: 'PENDING',
    dueDate: addDays(tpl.daysFromNow),
  }));
}

module.exports = { generatePersonalizedTasks };
