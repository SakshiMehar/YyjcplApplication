export type RecruiterSubscriptionPlan = {
  id: string;
  name: string;
  price: number;
  durationDays: number;
  summary: string;
  features: string[];
  recommended?: boolean;
};

/** Prices and limits from the proposed YYJCPL recruiter plan document. */
export const RECRUITER_SUBSCRIPTION_PLANS: RecruiterSubscriptionPlan[] = [
  {
    id: 'free',
    name: 'Free',
    price: 0,
    durationDays: 7,
    summary: '1 active job · Up to 50 applications',
    features: [
      'Basic candidate profile access',
      'Application management',
      '7-day job validity',
    ],
  },
  {
    id: 'starter',
    name: 'Starter',
    price: 499,
    durationDays: 30,
    summary: '5 job postings · Up to 200 candidate profiles',
    features: [
      'Candidate contact details',
      'Resume downloads',
      'Basic hiring dashboard',
      '30-day job validity',
    ],
  },
  {
    id: 'business',
    name: 'Business',
    price: 1499,
    durationDays: 30,
    summary: '20 job postings · Up to 1,000 candidate profiles',
    features: [
      'Unlimited applications during plan validity',
      'Resume downloads',
      'Advanced candidate search',
      'Featured job posting',
      'Hiring analytics',
    ],
    recommended: true,
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    price: 3999,
    durationDays: 30,
    summary: '100 job postings · Up to 5,000 candidate profiles',
    features: [
      'Multiple recruiter accounts',
      'Priority job promotion',
      'Advanced hiring dashboard',
      'Company branding',
      'Priority support',
    ],
  },
];
