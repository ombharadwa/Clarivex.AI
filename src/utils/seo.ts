import { PageTab } from '../types';

export interface PageSeoMetadata {
  title: string;
  description: string;
  keywords?: string;
  ogTitle?: string;
  ogDescription?: string;
}

export const SEO_METADATA_EN: Record<PageTab, PageSeoMetadata> = {
  home: {
    title: 'Clarivex.AI — AI-Driven Software & Digital Transformation',
    description: 'Clarivex.AI builds enterprise AI applications, intelligent workflow automation, and custom digital transformation platforms for modern businesses.',
    keywords: 'AI Software, Enterprise AI, Digital Transformation, AI Automation, Machine Learning, Clarivex',
    ogTitle: 'Clarivex.AI — AI-Driven Software & Digital Transformation',
    ogDescription: 'Clarivex.AI builds enterprise AI applications, intelligent workflow automation, and custom digital transformation platforms for modern businesses.',
  },
  about: {
    title: 'About Us — Clarivex.AI | Pioneers in Enterprise AI',
    description: 'Discover Clarivex.AI: our engineering philosophy, mission, research initiatives, and leadership team delivering human-centered AI transformation.',
    keywords: 'About Clarivex, AI Leadership, AI Research, Machine Learning Team, Enterprise Tech Pioneers',
    ogTitle: 'About Us — Clarivex.AI | Pioneers in Enterprise AI',
    ogDescription: 'Discover Clarivex.AI: our engineering philosophy, mission, research initiatives, and leadership team delivering human-centered AI transformation.',
  },
  services: {
    title: 'AI Services & Engineering Solutions — Clarivex.AI',
    description: 'Explore Clarivex.AI services: custom LLM fine-tuning, computer vision, predictive intelligence, enterprise integrations, and scalable AI infrastructure.',
    keywords: 'AI Consulting, Custom LLM, Computer Vision, Predictive Analytics, Cloud AI Architecture',
    ogTitle: 'AI Services & Engineering Solutions — Clarivex.AI',
    ogDescription: 'Explore Clarivex.AI services: custom LLM fine-tuning, computer vision, predictive intelligence, enterprise integrations, and scalable AI infrastructure.',
  },
  workspace: {
    title: 'AI Workspace & Multi-Agent Studio — Clarivex.AI',
    description: 'Collaborate with the Clarivex.AI Workspace, powered by Clarivex.ai — our own locally-run model for reasoning, code synthesis, and deep research.',
    keywords: 'AI Workspace, Clarivex.ai, Local LLM, Multimodal AI, Code Assistant, Enterprise Chatbot',
    ogTitle: 'AI Workspace & Multi-Agent Studio — Clarivex.AI',
    ogDescription: 'Collaborate with the Clarivex.AI Workspace, powered by Clarivex.ai — our own locally-run model for reasoning, code synthesis, and deep research.',
  },
  industries: {
    title: 'Industry AI Solutions & Case Studies — Clarivex.AI',
    description: 'Tailored enterprise artificial intelligence across Healthcare, Fintech, Supply Chain, Manufacturing, Retail, and Clean Energy sectors.',
    keywords: 'Healthcare AI, Fintech AI, Supply Chain Optimization, Manufacturing Automation, Energy AI',
    ogTitle: 'Industry AI Solutions & Case Studies — Clarivex.AI',
    ogDescription: 'Tailored enterprise artificial intelligence across Healthcare, Fintech, Supply Chain, Manufacturing, Retail, and Clean Energy sectors.',
  },
  pricing: {
    title: 'Engagement Models & Pricing — Clarivex.AI',
    description: 'Transparent engagement models for AI and software work: fixed-scope sprints, dedicated squads, and enterprise retainers with clear deliverables.',
    keywords: 'AI Development Pricing, Software Engagement Models, Dedicated Squad, AI Retainer, Clarivex Pricing',
    ogTitle: 'Engagement Models & Pricing — Clarivex.AI',
    ogDescription: 'Transparent engagement models for AI and software work: fixed-scope sprints, dedicated squads, and enterprise retainers with clear deliverables.',
  },
  careers: {
    title: 'Careers at Clarivex.AI — Build the Future of AI',
    description: 'Join Clarivex.AI to solve foundational machine learning challenges. Explore open positions for ML engineers, AI researchers, and designers.',
    keywords: 'AI Careers, Machine Learning Jobs, AI Engineering Roles, Remote Tech Jobs, Clarivex Careers',
    ogTitle: 'Careers at Clarivex.AI — Build the Future of AI',
    ogDescription: 'Join Clarivex.AI to solve foundational machine learning challenges. Explore open positions for ML engineers, AI researchers, and designers.',
  },
  contact: {
    title: 'Contact Us & Schedule Consultation — Clarivex.AI',
    description: 'Connect with Clarivex.AI specialists. Request an enterprise demo, explore AI automation roadmaps, and accelerate your business transformation.',
    keywords: 'Contact Clarivex, AI Consultation, Enterprise Demo, AI Strategy Session, Hire AI Developers',
    ogTitle: 'Contact Us & Schedule Consultation — Clarivex.AI',
    ogDescription: 'Connect with Clarivex.AI specialists. Request an enterprise demo, explore AI automation roadmaps, and accelerate your business transformation.',
  },
};

/**
 * Pure function to get SEO metadata for any given tab
 */
export function getPageSeo(tab: PageTab): PageSeoMetadata {
  return SEO_METADATA_EN[tab] || SEO_METADATA_EN.home;
}

/**
 * Updates DOM title, meta description, and OpenGraph/Twitter tags
 */
export function updateDocumentSeo(tab: PageTab): PageSeoMetadata {
  const metadata = getPageSeo(tab);

  if (typeof document === 'undefined') {
    return metadata;
  }

  document.title = metadata.title;

  const setMetaTag = (attributeName: 'name' | 'property', attributeValue: string, content: string) => {
    let element = document.querySelector<HTMLMetaElement>(`meta[${attributeName}="${attributeValue}"]`);
    if (!element) {
      element = document.createElement('meta');
      element.setAttribute(attributeName, attributeValue);
      document.head.appendChild(element);
    }
    element.setAttribute('content', content);
  };

  setMetaTag('name', 'description', metadata.description);
  if (metadata.keywords) {
    setMetaTag('name', 'keywords', metadata.keywords);
  }

  setMetaTag('property', 'og:title', metadata.ogTitle || metadata.title);
  setMetaTag('property', 'og:description', metadata.ogDescription || metadata.description);
  setMetaTag('property', 'og:type', 'website');
  setMetaTag('name', 'twitter:card', 'summary_large_image');
  setMetaTag('name', 'twitter:title', metadata.ogTitle || metadata.title);
  setMetaTag('name', 'twitter:description', metadata.ogDescription || metadata.description);

  return metadata;
}
