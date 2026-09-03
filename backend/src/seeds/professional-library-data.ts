import { LibraryItemType } from '../library-items/schemas/library-item.schema';

export interface TreeNode {
  name: string;
  type: LibraryItemType;
  description?: string;
  businessValue?: string;
  acceptanceCriteria?: string[];
  children?: TreeNode[];
}

export const PROFESSIONAL_DOMAINS = {
  ECOMMERCE: 'E-Commerce',
  HEALTHCARE: 'Healthcare',
  EDUCATION: 'Education & E-Learning',
  BANKING: 'Banking & FinTech',
  LOGISTICS: 'Logistics & Delivery',
  HOSPITALITY: 'Hospitality & Travel',
  HUMAN_RESOURCES: 'Human Resources',
  SAAS: 'SaaS & B2B',
  INSURANCE: 'Insurance',
  REAL_ESTATE: 'Real Estate',
};

export const ECOMMERCE_TREE: TreeNode[] = [
  {
    name: 'Customer Account Management',
    type: LibraryItemType.FEATURE,
    description: 'Comprehensive account management capabilities for customer lifecycle management',
    businessValue: 'Enables secure customer onboarding, retention, and personalized experiences',
    acceptanceCriteria: [
      'All account operations must support multi-channel access',
      'Account data must be encrypted at rest and in transit',
      'Account deletion must comply with data retention policies',
      'Account recovery must complete within 24 hours',
    ],
    children: [
      {
        name: 'Customer Registration',
        type: LibraryItemType.FEATURE,
        description: 'Allow new customers to create accounts with email, phone, or social authentication credentials',
        businessValue: 'Reduces onboarding friction and establishes secure customer identity foundation',
        acceptanceCriteria: [
          'System shall validate email format and uniqueness before account creation',
          'System shall enforce password policy requiring minimum 8 characters with mixed case',
          'System shall send verification email within 2 seconds of registration',
          'Account shall remain inactive until email verification completes',
          'Registration process shall complete within 3 minutes',
        ],
        children: [
          {
            name: 'Register with Email',
            type: LibraryItemType.FLOW,
            description: 'Customer creates account by providing email and password with verification',
            businessValue: 'Primary onboarding path for customers without social authentication preference',
            acceptanceCriteria: [
              'Email validation must comply with RFC 5321 standard',
              'Password strength requirements must be visibly displayed',
              'Verification email must include expiring link valid for 24 hours',
              'System shall prevent duplicate registrations for same email',
              'Account activation must occur immediately upon verification',
            ],
          },
          {
            name: 'Register with Social Auth',
            type: LibraryItemType.FLOW,
            description: 'Customer creates account using existing social media credentials',
            businessValue: 'Reduces friction for customers with social accounts and enables faster onboarding',
            acceptanceCriteria: [
              'Social provider OAuth tokens must be securely stored',
              'Account linking must prevent unauthorized access',
              'Social profile data must be mapped to customer profile',
              'Registration must complete within 10 seconds of social auth approval',
            ],
          },
          {
            name: 'Email Verification',
            type: LibraryItemType.FLOW,
            description: 'Verify customer email ownership and activate account',
            businessValue: 'Ensures valid email addresses and enables reliable customer communication',
            acceptanceCriteria: [
              'Verification link must be unique and cryptographically secure',
              'Link expiration must be configurable between 24-72 hours',
              'System shall send retry instructions if verification fails after 3 attempts',
              'Account activation must be immediate upon verification',
            ],
          },
        ],
      },
      {
        name: 'Customer Login',
        type: LibraryItemType.FEATURE,
        description: 'Secure customer authentication with support for multiple credential types',
        businessValue: 'Provides secure session management and enables personalized customer experiences',
        acceptanceCriteria: [
          'Login must complete within 2 seconds under normal conditions',
          'Failed login attempts must be logged for security auditing',
          'Account lockout must occur after 5 failed attempts',
          'Session timeout must be configurable (default 30 minutes)',
          'Password reset must be offered after 3 failed attempts',
        ],
        children: [
          {
            name: 'Email Login',
            type: LibraryItemType.FLOW,
            description: 'Customer authenticates using email and password',
            businessValue: 'Standard authentication method for account access',
            acceptanceCriteria: [
              'Email comparison must be case-insensitive',
              'Password must be compared using secure hashing algorithm',
              'Failed login must not reveal whether email exists in system',
              'Session token must be generated upon successful authentication',
            ],
          },
          {
            name: 'Two-Factor Authentication',
            type: LibraryItemType.FLOW,
            description: 'Enforce second verification factor via SMS or authenticator app',
            businessValue: 'Significantly reduces account compromise risk and fraud exposure',
            acceptanceCriteria: [
              'OTP codes must expire after 5 minutes',
              'OTP delivery via SMS must complete within 30 seconds',
              'System shall support TOTP-based authenticator apps',
              'Backup codes must be provided for account recovery',
            ],
          },
          {
            name: 'Forgot Password Flow',
            type: LibraryItemType.FLOW,
            description: 'Allow customers to reset passwords via email verification',
            businessValue: 'Reduces support load and enables customer self-service password recovery',
            acceptanceCriteria: [
              'Reset link must expire after 1 hour',
              'System shall not confirm whether email is registered',
              'Password reset must not trigger password history violations',
              'Customer must be notified of password change via email',
            ],
          },
        ],
      },
      {
        name: 'Customer Profile Management',
        type: LibraryItemType.FEATURE,
        description: 'Manage customer personal information, preferences, and communication settings',
        businessValue: 'Enables personalized experiences and ensures accurate customer data for fulfillment',
        acceptanceCriteria: [
          'Profile updates must be immediately reflected in system',
          'Name changes must not affect order history or loyalty points',
          'Phone number changes must be verified within 15 minutes',
          'All profile changes must be auditable and timestamped',
        ],
        children: [
          {
            name: 'Update Personal Information',
            type: LibraryItemType.FLOW,
            description: 'Customer updates name, date of birth, and contact information',
            businessValue: 'Keeps customer data accurate for personalization and communication',
            acceptanceCriteria: [
              'Changes must persist within 5 seconds',
              'System must validate phone number format before saving',
              'Date of birth must support age-gated offerings',
            ],
          },
        ],
      },
    ],
  },
  {
    name: 'Product Catalog Management',
    type: LibraryItemType.FEATURE,
    description: 'Comprehensive product information and browsing capabilities',
    businessValue: 'Enables customers to discover products and make informed purchasing decisions',
    acceptanceCriteria: [
      'Product catalog must support unlimited product count',
      'Search must return results within 500ms for 100K+ products',
      'Product data must be consistent across all channels',
      'Catalog updates must propagate within 5 minutes',
    ],
    children: [
      {
        name: 'Product Search',
        type: LibraryItemType.FEATURE,
        description: 'Enable customers to search catalog by keywords and filters',
        businessValue: 'Reduces time to find products and improves conversion',
        acceptanceCriteria: [
          'Search must support typo tolerance and fuzzy matching',
          'Results must be ranked by relevance',
          'Search must support auto-complete with top 10 suggestions',
          'Search response time must be under 500ms',
        ],
        children: [
          {
            name: 'Keyword Search',
            type: LibraryItemType.FLOW,
            description: 'Customer enters product search terms and receives matching results',
            businessValue: 'Primary discovery method for customers searching for specific products',
            acceptanceCriteria: [
              'Search must index product name, description, and SKU',
              'Results must be sorted by relevance score',
              'Top products must consider sales velocity',
            ],
          },
          {
            name: 'Filter and Faceted Search',
            type: LibraryItemType.FLOW,
            description: 'Customer refines search using category, price, brand, and attribute filters',
            businessValue: 'Enables quick navigation to desired product subset',
            acceptanceCriteria: [
              'Filters must dynamically update based on current results',
              'Price ranges must adjust to available inventory',
              'Filter selections must persist during session',
            ],
          },
        ],
      },
      {
        name: 'Product Details Page',
        type: LibraryItemType.FEATURE,
        description: 'Display comprehensive product information including images, specs, and reviews',
        businessValue: 'Provides necessary information to enable purchase decision',
        acceptanceCriteria: [
          'Page must load within 2 seconds on 4G connection',
          'High-resolution images must support zoom functionality',
          'Inventory status must reflect real-time availability',
          'Related products must be personalized based on browsing history',
        ],
        children: [
          {
            name: 'View Product Details',
            type: LibraryItemType.FLOW,
            description: 'Customer views product images, specifications, pricing, and availability',
            businessValue: 'Provides complete information needed for purchase decision',
            acceptanceCriteria: [
              'Primary image must load within 500ms',
              'Gallery must support swipe navigation on mobile',
              'Out of stock status must be clearly displayed',
              'Related products must load within 1 second',
            ],
          },
        ],
      },
    ],
  },
  {
    name: 'Shopping Cart & Checkout',
    type: LibraryItemType.FEATURE,
    description: 'Cart management and secure checkout process',
    businessValue: 'Enables purchase completion and revenue generation',
    acceptanceCriteria: [
      'Cart must persist for 30 days across sessions',
      'Checkout must support guest and registered customer flows',
      'Payment processing must comply with PCI-DSS standards',
      'Order confirmation must be sent within 1 minute',
    ],
    children: [
      {
        name: 'Shopping Cart',
        type: LibraryItemType.FEATURE,
        description: 'Manage products in cart with quantity and variant selection',
        businessValue: 'Allows temporary holding of products and price comparison before purchase',
        acceptanceCriteria: [
          'Cart must support up to 999 items',
          'Item removal must be immediate',
          'Cart totals must reflect real-time pricing and promotions',
          'Out-of-stock items must be flagged before checkout',
        ],
        children: [
          {
            name: 'Add to Cart',
            type: LibraryItemType.FLOW,
            description: 'Customer adds product to shopping cart with quantity and variant selection',
            businessValue: 'Primary action for customers interested in purchasing',
            acceptanceCriteria: [
              'Add must complete within 500ms',
              'System must validate quantity against available inventory',
              'Confirmation message must appear for 3 seconds',
              'Cart icon must update with new item count',
            ],
          },
          {
            name: 'Update Cart',
            type: LibraryItemType.FLOW,
            description: 'Customer modifies quantities or removes items from cart',
            businessValue: 'Enables cart refinement before checkout',
            acceptanceCriteria: [
              'Quantity update must not exceed available inventory',
              'Cart total must recalculate immediately',
              'Remove action must include undo option for 5 minutes',
            ],
          },
        ],
      },
      {
        name: 'Checkout Process',
        type: LibraryItemType.FEATURE,
        description: 'Multi-step checkout with shipping, payment, and order review',
        businessValue: 'Enables secure order placement and payment processing',
        acceptanceCriteria: [
          'Checkout must complete in under 5 minutes',
          'All inputs must be validated before submission',
          'Payment information must never be logged to application logs',
          'Order must be created atomically with payment confirmation',
        ],
        children: [
          {
            name: 'Shipping Address Entry',
            type: LibraryItemType.FLOW,
            description: 'Customer provides or selects shipping address',
            businessValue: 'Determines delivery location and costs',
            acceptanceCriteria: [
              'System must validate address using postal service API',
              'Saved addresses must be encrypted and retrievable',
              'Address change must recalculate shipping costs within 500ms',
            ],
          },
          {
            name: 'Payment Processing',
            type: LibraryItemType.FLOW,
            description: 'Process payment through gateway with fraud detection',
            businessValue: 'Securely captures payment and prevents fraudulent transactions',
            acceptanceCriteria: [
              'Payment must be processed within 10 seconds',
              'Declined payments must provide specific failure reason',
              'Fraud checks must complete within 5 seconds',
              'Refund capability must be available for 90 days post-purchase',
            ],
          },
        ],
      },
    ],
  },
  {
    name: 'Order Management',
    type: LibraryItemType.FEATURE,
    description: 'Track, manage, and fulfill customer orders',
    businessValue: 'Enables order visibility and post-purchase support',
    acceptanceCriteria: [
      'Order status must update in real-time',
      'Customer must receive status notifications via email and SMS',
      'Order history must be searchable and filterable',
      'Returns must be processable within 30-60 days of purchase',
    ],
    children: [
      {
        name: 'Order Tracking',
        type: LibraryItemType.FLOW,
        description: 'Customer views order status and shipping tracking information',
        businessValue: 'Reduces support inquiries and improves customer satisfaction',
        acceptanceCriteria: [
          'Tracking info must update within 1 hour of shipment milestone',
          'Page must load within 2 seconds',
          'Carrier tracking link must open in new window',
        ],
      },
      {
        name: 'Returns & Refunds',
        type: LibraryItemType.FLOW,
        description: 'Customer initiates return request and tracks refund status',
        businessValue: 'Builds customer trust and enables satisfactory dispute resolution',
        acceptanceCriteria: [
          'Return window must be strictly enforced',
          'Refund must process within 5-7 business days of return receipt',
          'Return label must be provided automatically',
        ],
      },
    ],
  },
];

export const HEALTHCARE_TREE: TreeNode[] = [
  {
    name: 'Patient Management',
    type: LibraryItemType.FEATURE,
    description: 'Comprehensive patient onboarding and record management',
    businessValue: 'Establishes patient identity and maintains complete medical history',
    acceptanceCriteria: [
      'Patient records must be HIPAA compliant',
      'Medical records must be encrypted with healthcare-grade standards',
      'Patient data must be retrievable within 5 seconds',
      'Record updates must be auditable with timestamps',
    ],
    children: [
      {
        name: 'Patient Registration',
        type: LibraryItemType.FEATURE,
        description: 'New patient onboarding with demographic and insurance information',
        businessValue: 'Establishes patient identity and captures insurance for billing',
        acceptanceCriteria: [
          'Insurance verification must complete within 30 seconds',
          'Registration must collect emergency contact information',
          'Patient consent forms must be electronically signed and stored',
          'Duplicate patient detection must prevent record fragmentation',
        ],
        children: [
          {
            name: 'Collect Patient Demographics',
            type: LibraryItemType.FLOW,
            description: 'Capture patient personal, contact, and insurance information',
            businessValue: 'Provides necessary data for appointment scheduling and billing',
            acceptanceCriteria: [
              'Form must auto-fill from insurance card OCR',
              'Phone number must support international formats',
              'Date of birth must validate age restrictions for services',
            ],
          },
          {
            name: 'Verify Insurance Coverage',
            type: LibraryItemType.FLOW,
            description: 'Validate insurance eligibility and coverage details in real-time',
            businessValue: 'Prevents claim denials and enables accurate cost estimation',
            acceptanceCriteria: [
              'Verification must complete within 30 seconds',
              'Coverage details must display copay and deductible information',
              'System must flag coverage gaps or pre-authorization requirements',
            ],
          },
        ],
      },
      {
        name: 'Medical Records Management',
        type: LibraryItemType.FEATURE,
        description: 'Store and retrieve comprehensive patient medical history',
        businessValue: 'Enables clinical decision-making and continuity of care',
        acceptanceCriteria: [
          'Records must support document uploads up to 100MB',
          'Full text search must complete within 2 seconds',
          'Access must be logged for compliance auditing',
          'Records must be retained for legally required periods',
        ],
      },
    ],
  },
  {
    name: 'Appointment Management',
    type: LibraryItemType.FEATURE,
    description: 'Schedule and manage patient appointments with provider availability',
    businessValue: 'Maximizes provider utilization and reduces no-show rates',
    acceptanceCriteria: [
      'Appointment availability must reflect real-time provider schedules',
      'Booking must confirm within 5 seconds',
      'Cancellation must release time slot within 1 minute',
      'Appointment reminders must send 24 hours prior',
    ],
    children: [
      {
        name: 'Book Appointment',
        type: LibraryItemType.FLOW,
        description: 'Patient selects provider, date, time, and appointment type',
        businessValue: 'Primary method for patient access to provider services',
        acceptanceCriteria: [
          'Available slots must update in real-time',
          'Booking confirmation must include calendar invite',
          'Waitlist must queue patients for cancellations',
        ],
      },
      {
        name: 'Reschedule Appointment',
        type: LibraryItemType.FLOW,
        description: 'Patient modifies existing appointment date or time',
        businessValue: 'Reduces no-shows and enables schedule flexibility',
        acceptanceCriteria: [
          'Rescheduling must release original slot within 30 seconds',
          'Patient must receive updated confirmation immediately',
        ],
      },
    ],
  },
  {
    name: 'Prescription Management',
    type: LibraryItemType.FEATURE,
    description: 'Issue, track, and manage patient prescriptions',
    businessValue: 'Ensures safe medication management and reduces dispensing errors',
    acceptanceCriteria: [
      'Prescriptions must comply with pharmacy regulations',
      'Controlled substance prescriptions must have digital signatures',
      'Refill requests must be processed within 24 hours',
      'Drug interaction checking must complete within 2 seconds',
    ],
    children: [
      {
        name: 'Issue Prescription',
        type: LibraryItemType.FLOW,
        description: 'Provider creates prescription with medication, dosage, and frequency',
        businessValue: 'Communicates treatment instructions to patient and pharmacy',
        acceptanceCriteria: [
          'System must check for drug interactions before issuing',
          'System must validate dosage against established guidelines',
          'Signature must authenticate provider identity',
        ],
      },
    ],
  },
];

export const EDUCATION_TREE: TreeNode[] = [
  {
    name: 'Student Enrollment',
    type: LibraryItemType.FEATURE,
    description: 'Manage student registration and enrollment in courses',
    businessValue: 'Establishes student identity and tracks academic progress',
    acceptanceCriteria: [
      'Enrollment must be validated against prerequisite requirements',
      'Student records must maintain academic history',
      'Enrollment updates must sync with billing system within 5 minutes',
      'Duplicate enrollment must be prevented',
    ],
    children: [
      {
        name: 'Register as Student',
        type: LibraryItemType.FLOW,
        description: 'New student creates account and completes registration requirements',
        businessValue: 'Primary onboarding path for students',
        acceptanceCriteria: [
          'Registration must validate email ownership',
          'System must assign student ID within 1 minute',
          'Welcome email must include course access instructions',
        ],
      },
      {
        name: 'Enroll in Course',
        type: LibraryItemType.FLOW,
        description: 'Student selects and registers for available courses with prerequisites check',
        businessValue: 'Enables course access and learning progression',
        acceptanceCriteria: [
          'System must verify prerequisite completion',
          'Enrollment must complete within 3 seconds',
          'Student must receive course access immediately',
          'Course roster must update within 1 minute',
        ],
      },
    ],
  },
  {
    name: 'Course Content Management',
    type: LibraryItemType.FEATURE,
    description: 'Create, organize, and deliver course materials and lessons',
    businessValue: 'Provides learning content and enables knowledge transfer',
    acceptanceCriteria: [
      'Content must support multimedia (video, documents, quizzes)',
      'Video must stream without buffering on 2Mbps connection',
      'Content must be accessible from desktop and mobile devices',
      'Progress tracking must be accurate to lesson level',
    ],
    children: [
      {
        name: 'Access Course Materials',
        type: LibraryItemType.FLOW,
        description: 'Student views lessons, videos, and reading materials in course',
        businessValue: 'Primary learning interface for content consumption',
        acceptanceCriteria: [
          'Content must load within 3 seconds',
          'Videos must support 1080p resolution',
          'Documents must be searchable',
        ],
      },
      {
        name: 'Complete Assignments',
        type: LibraryItemType.FLOW,
        description: 'Student submits assignments with automatic or instructor grading',
        businessValue: 'Enables knowledge assessment and learning validation',
        acceptanceCriteria: [
          'File uploads must support common formats (PDF, DOCX, images)',
          'Submission deadline must be enforced at system clock time',
          'Receipt confirmation must be sent immediately upon submission',
          'Grades must be posted within configurable timeframe',
        ],
      },
    ],
  },
  {
    name: 'Assessment & Grading',
    type: LibraryItemType.FEATURE,
    description: 'Create assessments, administer exams, and calculate grades',
    businessValue: 'Measures learning outcomes and provides feedback to students',
    acceptanceCriteria: [
      'Exams must prevent cheating with randomized questions',
      'Grades must be calculated according to syllabus weighting',
      'Grade reports must be available within 24 hours of submission',
      'Grade disputes must be manageable by instructors',
    ],
    children: [
      {
        name: 'Take Quiz or Exam',
        type: LibraryItemType.FLOW,
        description: 'Student completes timed assessment with various question types',
        businessValue: 'Primary assessment delivery method',
        acceptanceCriteria: [
          'Timer must countdown visibly with warnings',
          'Questions must prevent backward navigation if configured',
          'Session must persist if connection drops',
          'Results must be calculated and displayed immediately',
        ],
      },
    ],
  },
];

export const BANKING_TREE: TreeNode[] = [
  {
    name: 'Customer Onboarding',
    type: LibraryItemType.FEATURE,
    description: 'Complete KYC verification and account opening process',
    businessValue: 'Establishes customer identity and meets regulatory requirements',
    acceptanceCriteria: [
      'KYC verification must complete within 24 hours',
      'Identity documents must be validated through biometric matching',
      'Onboarding must comply with AML and OFAC requirements',
      'Account approval must trigger immediately upon verification',
    ],
    children: [
      {
        name: 'KYC Verification',
        type: LibraryItemType.FLOW,
        description: 'Verify customer identity using documents and biometric matching',
        businessValue: 'Meets regulatory requirements and prevents fraud',
        acceptanceCriteria: [
          'Document scanning must achieve 99% OCR accuracy',
          'Biometric matching must have 99.8% accuracy',
          'Verification must complete within 30 minutes for standard cases',
          'Failed verification must include specific rejection reasons',
        ],
      },
      {
        name: 'Open Account',
        type: LibraryItemType.FLOW,
        description: 'Create bank account after successful KYC verification',
        businessValue: 'Enables customer access to banking services',
        acceptanceCriteria: [
          'Account must be activated within 5 minutes of approval',
          'Account number must be unique and never reused',
          'Welcome package must be sent within 1 hour',
        ],
      },
    ],
  },
  {
    name: 'Fund Transfer',
    type: LibraryItemType.FEATURE,
    description: 'Enable domestic and international fund transfers between accounts',
    businessValue: 'Primary revenue driver and core banking service',
    acceptanceCriteria: [
      'Domestic transfers must settle within 1 business day',
      'International transfers must settle within 2-3 business days',
      'Transfer limits must be configurable per customer risk profile',
      'Fraud detection must flag high-risk transfers for review',
    ],
    children: [
      {
        name: 'Domestic Transfer',
        type: LibraryItemType.FLOW,
        description: 'Transfer funds between domestic accounts with real-time settlement',
        businessValue: 'Enables same-day fund movement',
        acceptanceCriteria: [
          'Transfer must complete within 5 seconds',
          'Both accounts must be debited and credited atomically',
          'Confirmation must include reference number',
        ],
      },
      {
        name: 'International Transfer',
        type: LibraryItemType.FLOW,
        description: 'Transfer funds internationally with currency conversion',
        businessValue: 'Enables cross-border payment',
        acceptanceCriteria: [
          'Exchange rate must be locked at time of request',
          'Beneficiary bank details must be validated',
          'Transfer must include SWIFT tracking',
        ],
      },
    ],
  },
  {
    name: 'Account Management',
    type: LibraryItemType.FEATURE,
    description: 'Manage account settings, statements, and beneficiaries',
    businessValue: 'Enables customer self-service account management',
    acceptanceCriteria: [
      'Statements must be downloadable in PDF format',
      'Transaction history must be searchable and filterable',
      'Beneficiary management must prevent circular transfers',
      'Account closures must settle all pending transactions',
    ],
    children: [
      {
        name: 'View Account Statement',
        type: LibraryItemType.FLOW,
        description: 'Customer downloads monthly account statement',
        businessValue: 'Primary method for transaction reconciliation',
        acceptanceCriteria: [
          'Statement must generate within 5 seconds',
          'Statement must include all transactions with running balance',
          'Statement must be digitally signed for authenticity',
        ],
      },
      {
        name: 'Manage Beneficiaries',
        type: LibraryItemType.FLOW,
        description: 'Add and manage pre-approved beneficiary accounts for faster transfers',
        businessValue: 'Reduces friction for recurring transfers',
        acceptanceCriteria: [
          'New beneficiary must be verified within 24 hours',
          'Beneficiary limit must be configurable by customer type',
        ],
      },
    ],
  },
];

export const LOGISTICS_TREE: TreeNode[] = [
  {
    name: 'Shipment Management',
    type: LibraryItemType.FEATURE,
    description: 'Create, track, and manage shipments from origin to destination',
    businessValue: 'Enables visibility across supply chain and supports decision-making',
    acceptanceCriteria: [
      'Shipment creation must validate weight and dimensions',
      'Tracking must be accurate within 5 minutes',
      'Delivery window must be met 95% of the time',
      'Route optimization must reduce mileage by 10%+',
    ],
    children: [
      {
        name: 'Create Shipment',
        type: LibraryItemType.FLOW,
        description: 'Shipper enters pickup and delivery locations with package details',
        businessValue: 'Primary shipment initiation method',
        acceptanceCriteria: [
          'Shipment must be created within 30 seconds',
          'System must calculate estimated delivery date',
          'Label must be generated for printing within 10 seconds',
          'Shipper must receive confirmation email with tracking number',
        ],
      },
      {
        name: 'Track Shipment',
        type: LibraryItemType.FLOW,
        description: 'Real-time tracking of shipment from pickup through delivery',
        businessValue: 'Enables proactive management of deliveries',
        acceptanceCriteria: [
          'Tracking must update within 5 minutes of status change',
          'Geolocation must be accurate within 100 meters',
          'Estimated delivery time must be refined as delivery approaches',
        ],
      },
    ],
  },
  {
    name: 'Delivery Assignment',
    type: LibraryItemType.FEATURE,
    description: 'Assign shipments to drivers with route optimization',
    businessValue: 'Maximizes delivery efficiency and vehicle utilization',
    acceptanceCriteria: [
      'Assignments must be created within 1 minute of shipment creation',
      'Route optimization must reduce stops per driver by 15%',
      'Vehicle capacity must be respected in assignments',
      'Delivery windows must be met 98% of the time',
    ],
    children: [
      {
        name: 'Auto-Assign Delivery',
        type: LibraryItemType.FLOW,
        description: 'Automatically assign shipments to optimal drivers based on location and capacity',
        businessValue: 'Reduces manual assignment overhead and improves efficiency',
        acceptanceCriteria: [
          'Assignment must complete within 30 seconds',
          'Assignment must consider driver skill and vehicle type',
          'System must balance workload across available drivers',
        ],
      },
      {
        name: 'Driver Delivery Proof',
        type: LibraryItemType.FLOW,
        description: 'Capture signature and photo proof of delivery',
        businessValue: 'Provides legal proof of delivery and reduces disputes',
        acceptanceCriteria: [
          'Photo must be captured with GPS coordinates',
          'Signature must be captured on mobile device',
          'Proof must be uploaded within 5 minutes of delivery',
        ],
      },
    ],
  },
  {
    name: 'Exception Management',
    type: LibraryItemType.FEATURE,
    description: 'Handle delivery exceptions and failed deliveries',
    businessValue: 'Minimizes undeliverable shipments and enables recovery',
    acceptanceCriteria: [
      'Exception must be reported within 30 minutes',
      'Alternative delivery must be offered within 24 hours',
      'Customer must be notified within 1 hour of exception',
      'Resolution must achieve 95% successful retry rate',
    ],
    children: [
      {
        name: 'Handle Failed Delivery',
        type: LibraryItemType.FLOW,
        description: 'Process delivery exceptions and arrange retry or return',
        businessValue: 'Resolves delivery failures and enables customer satisfaction',
        acceptanceCriteria: [
          'Failure reason must be documented',
          'Customer notification must include options (retry, return, pickup)',
          'Resolution must achieve 95% successful retry rate',
        ],
      },
    ],
  },
];

export const HOSPITALITY_TREE: TreeNode[] = [
  {
    name: 'Reservation Management',
    type: LibraryItemType.FEATURE,
    description: 'Enable guests to search, reserve, and modify room reservations',
    businessValue: 'Drives occupancy and enables revenue management',
    acceptanceCriteria: [
      'Availability search must complete within 2 seconds',
      'Reservation must be confirmed within 30 seconds',
      'Booking must be immutable after 24 hours without modification privileges',
      'Cancellation must process refunds within 24 hours',
    ],
    children: [
      {
        name: 'Search Availability',
        type: LibraryItemType.FLOW,
        description: 'Guest searches for available rooms based on dates and preferences',
        businessValue: 'Primary discovery method for room booking',
        acceptanceCriteria: [
          'Search must complete within 2 seconds for typical requests',
          'Results must show real-time availability',
          'Pricing must include all applicable taxes and fees',
        ],
      },
      {
        name: 'Make Reservation',
        type: LibraryItemType.FLOW,
        description: 'Guest completes booking by providing guest details and payment',
        businessValue: 'Primary revenue generation method',
        acceptanceCriteria: [
          'Reservation must complete within 5 minutes',
          'Confirmation must be sent within 2 minutes',
          'Reservation code must be unique and memorable',
        ],
      },
      {
        name: 'Modify Reservation',
        type: LibraryItemType.FLOW,
        description: 'Guest changes dates, room type, or guest count',
        businessValue: 'Enables flexibility and reduces cancellations',
        acceptanceCriteria: [
          'Modification must be completed within 5 minutes',
          'Price difference must be calculated and applied',
          'Confirmation must be sent immediately',
        ],
      },
    ],
  },
  {
    name: 'Guest Experience',
    type: LibraryItemType.FEATURE,
    description: 'Provide pre-arrival and in-stay services for guest satisfaction',
    businessValue: 'Increases guest satisfaction and repeat bookings',
    acceptanceCriteria: [
      'Guest services must be available 24/7',
      'Requests must be acknowledged within 5 minutes',
      'Maintenance issues must be resolved within 2 hours',
      'Guest satisfaction scores must average 4.5+/5.0',
    ],
    children: [
      {
        name: 'Submit Guest Request',
        type: LibraryItemType.FLOW,
        description: 'Guest submits in-stay requests (maintenance, housekeeping, services)',
        businessValue: 'Enables responsive guest service',
        acceptanceCriteria: [
          'Request must be submitted via mobile or in-room system',
          'Acknowledgment must be sent within 5 minutes',
          'Request must include expected resolution time',
        ],
      },
    ],
  },
];

export const HUMAN_RESOURCES_TREE: TreeNode[] = [
  {
    name: 'Employee Onboarding',
    type: LibraryItemType.FEATURE,
    description: 'New employee registration and onboarding workflow',
    businessValue: 'Reduces time-to-productivity and improves employee experience',
    acceptanceCriteria: [
      'Onboarding must be completed within 30 days',
      'Equipment must be provisioned before day 1',
      'Training materials must be accessible immediately',
      'Welcome meeting must occur within first 2 days',
    ],
    children: [
      {
        name: 'Register New Employee',
        type: LibraryItemType.FLOW,
        description: 'HR creates employee record with personal and employment details',
        businessValue: 'Establishes employee identity in system',
        acceptanceCriteria: [
          'Employee ID must be assigned within 1 hour',
          'Record must include employment contract',
          'Benefits enrollment options must be available immediately',
        ],
      },
      {
        name: 'Complete Onboarding Tasks',
        type: LibraryItemType.FLOW,
        description: 'Employee completes required onboarding checklist and training',
        businessValue: 'Ensures compliance and readiness for role',
        acceptanceCriteria: [
          'Tasks must be tracked in system',
          'Completion must be verified by manager',
          'Compliance certificates must be retained',
        ],
      },
    ],
  },
  {
    name: 'Leave Management',
    type: LibraryItemType.FEATURE,
    description: 'Manage employee leave requests and absence tracking',
    businessValue: 'Enables work-life balance and compliance with leave regulations',
    acceptanceCriteria: [
      'Requests must be processed within 24 hours',
      'Leave balance must be accurately maintained',
      'Manager approval must be required for extended absences',
      'System must prevent leave in blackout dates',
    ],
    children: [
      {
        name: 'Request Leave',
        type: LibraryItemType.FLOW,
        description: 'Employee submits leave request with dates and leave type',
        businessValue: 'Primary method for leave planning',
        acceptanceCriteria: [
          'Request must verify sufficient leave balance',
          'Manager notification must be sent immediately',
          'Calendar must show leave status upon approval',
        ],
      },
      {
        name: 'Approve/Reject Leave',
        type: LibraryItemType.FLOW,
        description: 'Manager reviews and approves or rejects leave request',
        businessValue: 'Enables manageable team coverage',
        acceptanceCriteria: [
          'Decision must be communicated within 24 hours',
          'Approved leave must be deducted from balance',
          'Rejected leave must include reason',
        ],
      },
    ],
  },
  {
    name: 'Performance Management',
    type: LibraryItemType.FEATURE,
    description: 'Conduct performance reviews and track employee development',
    businessValue: 'Enables career development and retention',
    acceptanceCriteria: [
      'Reviews must be scheduled annually',
      'Feedback must be collected from multiple sources',
      'Development plans must be tracked quarterly',
      'Performance data must inform compensation decisions',
    ],
    children: [
      {
        name: 'Conduct Performance Review',
        type: LibraryItemType.FLOW,
        description: 'Manager completes structured performance review for employee',
        businessValue: 'Provides feedback and career direction',
        acceptanceCriteria: [
          'Review must use standardized evaluation criteria',
          'Goals must be clearly documented and measured',
          'Development areas must include specific improvement plans',
        ],
      },
    ],
  },
];

export const SAAS_TREE: TreeNode[] = [
  {
    name: 'Subscription Management',
    type: LibraryItemType.FEATURE,
    description: 'Manage customer subscriptions and billing',
    businessValue: 'Generates predictable recurring revenue',
    acceptanceCriteria: [
      'Subscriptions must renew automatically on schedule',
      'Upgrades/downgrades must take effect immediately',
      'Cancellation must be processed within 24 hours',
      'Billing must comply with local tax regulations',
    ],
    children: [
      {
        name: 'Select Plan',
        type: LibraryItemType.FLOW,
        description: 'Customer chooses subscription tier and billing frequency',
        businessValue: 'Primary monetization method',
        acceptanceCriteria: [
          'Plan selection must include feature comparison',
          'Pricing must be transparent including all fees',
          'Trial period must be clearly displayed',
        ],
      },
      {
        name: 'Upgrade/Downgrade Subscription',
        type: LibraryItemType.FLOW,
        description: 'Customer changes subscription tier mid-cycle',
        businessValue: 'Enables plan changes without churn',
        acceptanceCriteria: [
          'Change must take effect immediately',
          'Prorated charges must be calculated correctly',
          'Confirmation must be sent immediately',
        ],
      },
    ],
  },
  {
    name: 'Usage Tracking & Limits',
    type: LibraryItemType.FEATURE,
    description: 'Track customer usage and enforce plan limits',
    businessValue: 'Enables fair usage and protects revenue',
    acceptanceCriteria: [
      'Usage must be tracked in real-time',
      'Limits must be enforced at API level',
      'Overage charges must be calculated automatically',
      'Usage reports must be available in customer dashboard',
    ],
    children: [
      {
        name: 'View Usage Dashboard',
        type: LibraryItemType.FLOW,
        description: 'Customer monitors API calls and feature usage against plan limits',
        businessValue: 'Enables visibility into usage patterns',
        acceptanceCriteria: [
          'Dashboard must update within 5 minutes',
          'Charts must show usage trends over time',
          'Alerts must warn when approaching limits',
        ],
      },
    ],
  },
  {
    name: 'Customer Support',
    type: LibraryItemType.FEATURE,
    description: 'Enable customer support tickets and documentation access',
    businessValue: 'Reduces churn and improves customer satisfaction',
    acceptanceCriteria: [
      'Support tickets must be acknowledged within 4 hours',
      'Documentation must be searchable and comprehensive',
      'Live chat must be available during business hours',
      'Average resolution time must be under 24 hours',
    ],
    children: [
      {
        name: 'Submit Support Ticket',
        type: LibraryItemType.FLOW,
        description: 'Customer creates support ticket with issue description',
        businessValue: 'Primary support intake method',
        acceptanceCriteria: [
          'Ticket must be created within 5 seconds',
          'Confirmation must include ticket number and SLA',
          'Customer must receive status updates every 24 hours',
        ],
      },
    ],
  },
];

export const INSURANCE_TREE: TreeNode[] = [
  {
    name: 'Quote & Enrollment',
    type: LibraryItemType.FEATURE,
    description: 'Generate insurance quotes and enable policy enrollment',
    businessValue: 'Drives new customer acquisition',
    acceptanceCriteria: [
      'Quote must be generated within 30 seconds',
      'Quote must be valid for 30 days',
      'Enrollment must complete within 5 minutes',
      'Policy must be active within 24 hours',
    ],
    children: [
      {
        name: 'Get Insurance Quote',
        type: LibraryItemType.FLOW,
        description: 'Customer provides information to receive insurance quote',
        businessValue: 'Primary customer acquisition method',
        acceptanceCriteria: [
          'Questions must clearly explain what data is needed',
          'Quote must be calculated within 30 seconds',
          'Premium must include all applicable fees and taxes',
        ],
      },
      {
        name: 'Enroll in Policy',
        type: LibraryItemType.FLOW,
        description: 'Customer completes enrollment and makes first payment',
        businessValue: 'Converts prospect to active policyholder',
        acceptanceCriteria: [
          'Policy documents must be provided immediately',
          'Payment must be processed within 2 seconds',
          'Policy must become active upon payment confirmation',
        ],
      },
    ],
  },
  {
    name: 'Claims Management',
    type: LibraryItemType.FEATURE,
    description: 'File, track, and process insurance claims',
    businessValue: 'Fulfills core insurance service promise',
    acceptanceCriteria: [
      'Claims must be filed online with document upload',
      'Claim acknowledgment must occur within 24 hours',
      'Initial assessment must complete within 5 business days',
      'Payment must be processed within 30 days of approval',
    ],
    children: [
      {
        name: 'File Claim',
        type: LibraryItemType.FLOW,
        description: 'Policyholder submits claim with incident details and documentation',
        businessValue: 'Primary claims intake method',
        acceptanceCriteria: [
          'Claim submission must complete within 10 minutes',
          'Documents must support multiple formats (PDF, images, video)',
          'Claim number must be immediately provided',
        ],
      },
      {
        name: 'Track Claim Status',
        type: LibraryItemType.FLOW,
        description: 'Policyholder monitors claim progress and approval status',
        businessValue: 'Reduces customer inquiries and improves transparency',
        acceptanceCriteria: [
          'Status must update within 1 hour of adjuster action',
          'Expected resolution date must be clearly displayed',
          'Customer must receive email notifications of updates',
        ],
      },
    ],
  },
];

export const REAL_ESTATE_TREE: TreeNode[] = [
  {
    name: 'Property Listing & Search',
    type: LibraryItemType.FEATURE,
    description: 'Create property listings and enable buyer search',
    businessValue: 'Drives buyer and seller engagement',
    acceptanceCriteria: [
      'Listing must be published within 24 hours',
      'Search must return results within 2 seconds',
      'Property images must be high resolution with virtual tour',
      'Listing must be syndicated to major portals',
    ],
    children: [
      {
        name: 'Create Property Listing',
        type: LibraryItemType.FLOW,
        description: 'Agent creates detailed property listing with photos and specifications',
        businessValue: 'Makes properties discoverable to buyers',
        acceptanceCriteria: [
          'Listing must complete within 15 minutes',
          'Photos must be automatically enhanced',
          'Virtual tour must be generated from photos',
        ],
      },
      {
        name: 'Search Properties',
        type: LibraryItemType.FLOW,
        description: 'Buyer searches listings by location, price, and property features',
        businessValue: 'Primary buyer discovery method',
        acceptanceCriteria: [
          'Search must return results within 2 seconds',
          'Filters must dynamically update available options',
          'Map view must display property locations',
        ],
      },
    ],
  },
  {
    name: 'Showing Scheduling',
    type: LibraryItemType.FEATURE,
    description: 'Enable buyers to schedule property viewings',
    businessValue: 'Converts browsing to in-person property visits',
    acceptanceCriteria: [
      'Booking must complete within 5 minutes',
      'Confirmation must be sent within 1 minute',
      'Reminders must send 24 hours and 1 hour prior',
      'No-show rate must be below 15%',
    ],
    children: [
      {
        name: 'Schedule Property Showing',
        type: LibraryItemType.FLOW,
        description: 'Buyer books available showing time slot for property',
        businessValue: 'Primary method for converting leads to viewings',
        acceptanceCriteria: [
          'Available times must reflect agent availability',
          'Booking must confirm within 30 seconds',
          'Calendar invite must include property details and directions',
        ],
      },
    ],
  },
  {
    name: 'Offer Management',
    type: LibraryItemType.FEATURE,
    description: 'Enable offers and negotiate terms',
    businessValue: 'Drives sales transactions',
    acceptanceCriteria: [
      'Offer creation must complete within 10 minutes',
      'Seller must receive notification within 1 minute',
      'Counteroffers must be enabled within 24 hours',
      'Offer expiration must be enforced',
    ],
    children: [
      {
        name: 'Submit Offer',
        type: LibraryItemType.FLOW,
        description: 'Buyer submits purchase offer with price, terms, and contingencies',
        businessValue: 'Initiates transaction process',
        acceptanceCriteria: [
          'Offer must include all required fields (price, contingencies, dates)',
          'Seller must be notified immediately',
          'Offer must expire after configured period',
        ],
      },
      {
        name: 'Negotiate Offer',
        type: LibraryItemType.FLOW,
        description: 'Seller reviews offer and provides counteroffer or rejection',
        businessValue: 'Enables price/terms negotiation',
        acceptanceCriteria: [
          'Counteroffer must be responded to within 24-48 hours',
          'Communication must be timestamped and logged',
          'Final accepted offer must trigger contract generation',
        ],
      },
    ],
  },
];

export const TEMPLATES = [
  {
    name: 'User Story Template',
    type: LibraryItemType.TEMPLATE,
    components: {
      userStory: 'As a [user role], I want to [action], so that [benefit]. This user story represents a specific user need within the broader system capability.',
      acceptanceCriteria: [
        { given: 'Given [precondition]', when: 'When [action]', then: 'Then [expected result]' },
        { given: 'Given [precondition]', when: 'When [action]', then: 'Then [expected result]' },
      ],
    },
    description: 'Standard format for user-centric requirements',
  },
  {
    name: 'Feature Specification Template',
    type: LibraryItemType.TEMPLATE,
    components: {
      userStory: 'Feature: [Feature Name]\n\nDescription: [Detailed description of the feature, its purpose, and scope]\n\nScope: [What is included and excluded]\n\nInterface Requirements: [UI/UX specifications]\n\nData Requirements: [Information architecture]',
      acceptanceCriteria: [
        { given: 'Given the feature is designed', when: 'When implementation begins', then: 'Then all acceptance criteria must be verified' },
      ],
    },
    description: 'Comprehensive specification template for major features',
  },
  {
    name: 'Business Requirement Template',
    type: LibraryItemType.TEMPLATE,
    components: {
      userStory: 'Business Requirement: [Requirement name]\n\nBusiness Context: [Why this is needed from business perspective]\n\nSuccess Metrics: [How success will be measured]\n\nStakeholders: [Who is impacted]',
      acceptanceCriteria: [
        { given: 'Given business drivers are clear', when: 'When requirement is implemented', then: 'Then business metrics must improve' },
      ],
    },
    description: 'Template for business-level requirements',
  },
  {
    name: 'Process Flow Template',
    type: LibraryItemType.TEMPLATE,
    components: {
      userStory: 'Process: [Process name]\n\nOverview: [High-level process description]\n\nSteps: [Sequential steps]\n\nDecision Points: [Branch conditions]\n\nExceptions: [Error handling]',
      acceptanceCriteria: [
        { given: 'Given process inputs', when: 'When process executes', then: 'Then expected outputs are produced' },
      ],
    },
    description: 'Template for workflow and process requirements',
  },
  {
    name: 'API Specification Template',
    type: LibraryItemType.TEMPLATE,
    components: {
      userStory: 'API Endpoint: [GET/POST/PUT/DELETE /path]\n\nPurpose: [What this endpoint does]\n\nParameters: [Request parameters]\n\nResponse: [Response structure]\n\nErrors: [Error codes and meanings]',
      acceptanceCriteria: [
        { given: 'Given valid request', when: 'When API is called', then: 'Then response must match specification' },
      ],
    },
    description: 'Template for API requirements',
  },
  {
    name: 'Integration Requirement Template',
    type: LibraryItemType.TEMPLATE,
    components: {
      userStory: 'Integration: [System A] with [System B]\n\nData Flow: [What data flows and direction]\n\nFrequency: [How often data syncs]\n\nError Handling: [What happens on failure]\n\nMonitoring: [How to track integration health]',
      acceptanceCriteria: [
        { given: 'Given systems are running', when: 'When data needs to sync', then: 'Then data must be consistent within SLA' },
      ],
    },
    description: 'Template for system integration requirements',
  },
  {
    name: 'Non-Functional Requirement Template',
    type: LibraryItemType.TEMPLATE,
    components: {
      userStory: 'Non-Functional Requirement: [Category]\n\nAttribute: [Performance/Security/Scalability/Availability]\n\nTarget: [Measurable target]\n\nMeasurement: [How it will be measured]\n\nConstraints: [Environmental constraints]',
      acceptanceCriteria: [
        { given: 'Given system under load', when: 'When requirement is tested', then: 'Then target metrics must be met' },
      ],
    },
    description: 'Template for performance and quality attributes',
  },
  {
    name: 'Security Requirement Template',
    type: LibraryItemType.TEMPLATE,
    components: {
      userStory: 'Security Requirement: [Threat type]\n\nThreat Model: [What attack is prevented]\n\nControls: [Implemented controls]\n\nCompliance: [Standards and regulations]\n\nTesting: [How security will be verified]',
      acceptanceCriteria: [
        { given: 'Given security requirements are defined', when: 'When security testing occurs', then: 'Then no critical vulnerabilities must be found' },
      ],
    },
    description: 'Template for security and compliance requirements',
  },
];

export const GENERATION_RULES = [
  {
    name: 'Feature to User Story',
    description: 'Transform feature requirements into user stories',
    condition: { type: 'and', conditions: [] },
    action: { type: 'set_variables', variables: {} },
  },
  {
    name: 'Flow to Scenario',
    description: 'Transform flows into scenario specifications',
    condition: { type: 'and', conditions: [] },
    action: { type: 'set_variables', variables: {} },
  },
  {
    name: 'Feature + Multiple Flows',
    description: 'Combine feature with multiple flows for comprehensive specification',
    condition: { type: 'and', conditions: [] },
    action: { type: 'set_variables', variables: {} },
  },
  {
    name: 'Business to Functional Requirement',
    description: 'Transform business requirement into functional specifications',
    condition: { type: 'and', conditions: [] },
    action: { type: 'set_variables', variables: {} },
  },
  {
    name: 'Create Complete Use Case',
    description: 'Generate complete use case from feature and flows',
    condition: { type: 'and', conditions: [] },
    action: { type: 'set_variables', variables: {} },
  },
  {
    name: 'Extract Acceptance Criteria',
    description: 'Extract and consolidate acceptance criteria from selections',
    condition: { type: 'and', conditions: [] },
    action: { type: 'set_variables', variables: {} },
  },
];
