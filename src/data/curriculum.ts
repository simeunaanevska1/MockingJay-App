import type { LearningPath } from '../types/nexora';

export const LEARNING_PATHS: LearningPath[] = [
  {
    id: 'cybersecurity',
    title: 'Cybersecurity',
    shortTitle: 'Cybersecurity',
    description: 'Networking, Linux hardening, cryptography, web security, pentesting, SOC operations, and CTF practice.',
    accentHex: '#10B981',
    accentName: 'Emerald Green',
    imageUrl: '/src/assets/images/path_cybersecurity_1798474321814.jpg',
    modules: [],
  },
  {
    id: 'cloud',
    title: 'Cloud Computing',
    shortTitle: 'Cloud Computing',
    description: 'Cloud fundamentals, AWS, GCP, IAM security, VPC networking, and declarative Infrastructure as Code.',
    accentHex: '#38BDF8',
    accentName: 'Sky',
    imageUrl: '/src/assets/images/path_cloud_1798474322047.jpg',
    modules: [],
  },
  {
    id: 'devops',
    title: 'DevOps & Infrastructure',
    shortTitle: 'DevOps',
    description: 'Linux administration, Docker, Kubernetes, Terraform, CI/CD automation, and observability.',
    accentHex: '#2DD4BF',
    accentName: 'Teal',
    imageUrl: '/src/assets/images/path_devops_1798474321780.jpg',
    modules: [],
  },
  {
    id: 'programming',
    title: 'Programming',
    shortTitle: 'Programming',
    description: 'Python, JavaScript, React, relational databases, REST API design, and software development fundamentals.',
    accentHex: '#34D399',
    accentName: 'Mint Emerald',
    imageUrl: '/src/assets/images/path_programming_1798474322540.jpg',
    modules: [],
  },
];
