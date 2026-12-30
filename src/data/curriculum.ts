import cybersecurityImg from '../assets/images/path_cybersecurity_slate_gold_1798652082623.jpg';
import cloudImg from '../assets/images/path_cloud_slate_gold_1798652083602.jpg';
import devopsImg from '../assets/images/path_devops_slate_gold_1798652082205.jpg';
import programmingImg from '../assets/images/path_programming_slate_gold_1798652082369.jpg';
import type { LearningPath } from '../types/nexora';

export const LEARNING_PATHS: LearningPath[] = [
  {
    id: 'cybersecurity',
    title: 'Cybersecurity',
    shortTitle: 'Cybersecurity',
    description: 'Networking, Linux hardening, cryptography, web security, pentesting, SOC operations, and CTF practice.',
    accentHex: '#D8B878',
    accentName: 'Champagne Gold',
    imageUrl: cybersecurityImg,
    modules: [],
  },
  {
    id: 'cloud',
    title: 'Cloud Computing',
    shortTitle: 'Cloud Computing',
    description: 'Cloud fundamentals, AWS, GCP, IAM security, VPC networking, and declarative Infrastructure as Code.',
    accentHex: '#E0A44D',
    accentName: 'Soft Gold',
    imageUrl: cloudImg,
    modules: [],
  },
  {
    id: 'devops',
    title: 'DevOps & Infrastructure',
    shortTitle: 'DevOps',
    description: 'Linux administration, Docker, Kubernetes, Terraform, CI/CD automation, and observability.',
    accentHex: '#D8B878',
    accentName: 'Champagne Gold',
    imageUrl: devopsImg,
    modules: [],
  },
  {
    id: 'programming',
    title: 'Programming',
    shortTitle: 'Programming',
    description: 'Python, JavaScript, React, relational databases, REST API design, and software development fundamentals.',
    accentHex: '#E0A44D',
    accentName: 'Soft Gold',
    imageUrl: programmingImg,
    modules: [],
  },
];
