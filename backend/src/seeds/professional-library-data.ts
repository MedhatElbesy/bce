import { LibraryItemType } from '../library-items/schemas/library-item.schema';

export interface AcceptanceCriterion {
  id: string;
  text: string;
}

export interface TreeNode {
  name: string;
  type: LibraryItemType;
  description?: string;
  businessValue?: string;
  acceptanceCriteria?: AcceptanceCriterion[];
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
      { id: 'ac-d8103ccf', text: 'All account operations must support multi-channel access' },
      { id: 'ac-d8723a52', text: 'Account data must be encrypted at rest and in transit' },
      { id: 'ac-eabe1b01', text: 'Account deletion must comply with data retention policies' },
      { id: 'ac-5fd8b278', text: 'Account recovery must complete within 24 hours' },
    ],
    children: [
      {
        name: 'Customer Registration',
        type: LibraryItemType.FEATURE,
        description: 'Allow new customers to create accounts with email, phone, or social authentication credentials',
        businessValue: 'Reduces onboarding friction and establishes secure customer identity foundation',
        acceptanceCriteria: [
          { id: 'ac-56d03109', text: 'System shall validate email format and uniqueness before account creation' },
          { id: 'ac-03828e2b', text: 'System shall enforce password policy requiring minimum 8 characters with mixed case' },
          { id: 'ac-5480c75d', text: 'System shall send verification email within 2 seconds of registration' },
          { id: 'ac-7b94f4d6', text: 'Account shall remain inactive until email verification completes' },
          { id: 'ac-e217cd78', text: 'Registration process shall complete within 3 minutes' },
        ],
        children: [
          {
            name: 'Register with Email',
            type: LibraryItemType.FLOW,
            description: 'Customer creates account by providing email and password with verification',
            businessValue: 'Primary onboarding path for customers without social authentication preference',
            acceptanceCriteria: [
              { id: 'ac-f5b84be8', text: 'Email validation must comply with RFC 5321 standard' },
              { id: 'ac-29260010', text: 'Password strength requirements must be visibly displayed' },
              { id: 'ac-4fb5f489', text: 'Verification email must include expiring link valid for 24 hours' },
              { id: 'ac-f4c6c5cb', text: 'System shall prevent duplicate registrations for same email' },
              { id: 'ac-b05e244e', text: 'Account activation must occur immediately upon verification' },
            ],
          },
          {
            name: 'Register with Social Auth',
            type: LibraryItemType.FLOW,
            description: 'Customer creates account using existing social media credentials',
            businessValue: 'Reduces friction for customers with social accounts and enables faster onboarding',
            acceptanceCriteria: [
              { id: 'ac-f19e2f46', text: 'Social provider OAuth tokens must be securely stored' },
              { id: 'ac-679e8ac2', text: 'Account linking must prevent unauthorized access' },
              { id: 'ac-8d76de82', text: 'Social profile data must be mapped to customer profile' },
              { id: 'ac-5ac2668f', text: 'Registration must complete within 10 seconds of social auth approval' },
            ],
          },
          {
            name: 'Email Verification',
            type: LibraryItemType.FLOW,
            description: 'Verify customer email ownership and activate account',
            businessValue: 'Ensures valid email addresses and enables reliable customer communication',
            acceptanceCriteria: [
              { id: 'ac-460d6018', text: 'Verification link must be unique and cryptographically secure' },
              { id: 'ac-0e4f28ca', text: 'Link expiration must be configurable between 24-72 hours' },
              { id: 'ac-2f6fd3b8', text: 'System shall send retry instructions if verification fails after 3 attempts' },
              { id: 'ac-f5ae6d65', text: 'Account activation must be immediate upon verification' },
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
          { id: 'ac-4492e081', text: 'Login must complete within 2 seconds under normal conditions' },
          { id: 'ac-78b0ff5f', text: 'Failed login attempts must be logged for security auditing' },
          { id: 'ac-7b693006', text: 'Account lockout must occur after 5 failed attempts' },
          { id: 'ac-9379408b', text: 'Session timeout must be configurable (default 30 minutes)' },
          { id: 'ac-114add48', text: 'Password reset must be offered after 3 failed attempts' },
        ],
        children: [
          {
            name: 'Email Login',
            type: LibraryItemType.FLOW,
            description: 'Customer authenticates using email and password',
            businessValue: 'Standard authentication method for account access',
            acceptanceCriteria: [
              { id: 'ac-email-case-insensitive', text: 'Email comparison must be case-insensitive' },
              { id: 'ac-password-secure-hashing', text: 'Password must be compared using secure hashing algorithm' },
              { id: 'ac-failed-login-no-email-disclosure', text: 'Failed login must not reveal whether email exists in system' },
              { id: 'ac-session-token-generated', text: 'Session token must be generated upon successful authentication' },
            ],
          },
          {
            name: 'Two-Factor Authentication',
            type: LibraryItemType.FLOW,
            description: 'Enforce second verification factor via SMS or authenticator app',
            businessValue: 'Significantly reduces account compromise risk and fraud exposure',
            acceptanceCriteria: [
              { id: 'ac-otp-expire-5min', text: 'OTP codes must expire after 5 minutes' },
              { id: 'ac-otp-sms-30sec', text: 'OTP delivery via SMS must complete within 30 seconds' },
              { id: 'ac-totp-authenticator', text: 'System shall support TOTP-based authenticator apps' },
              { id: 'ac-backup-codes-recovery', text: 'Backup codes must be provided for account recovery' },
            ],
          },
          {
            name: 'Forgot Password Flow',
            type: LibraryItemType.FLOW,
            description: 'Allow customers to reset passwords via email verification',
            businessValue: 'Reduces support load and enables customer self-service password recovery',
            acceptanceCriteria: [
              { id: 'ac-reset-link-expire-1hr', text: 'Reset link must expire after 1 hour' },
              { id: 'ac-no-confirm-email-registered', text: 'System shall not confirm whether email is registered' },
              { id: 'ac-no-password-history-violation', text: 'Password reset must not trigger password history violations' },
              { id: 'ac-notify-password-change-email', text: 'Customer must be notified of password change via email' },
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
          { id: 'ac-fa160780', text: 'Profile updates must be immediately reflected in system' },
          { id: 'ac-469d770b', text: 'Name changes must not affect order history or loyalty points' },
          { id: 'ac-7fb2a0c3', text: 'Phone number changes must be verified within 15 minutes' },
          { id: 'ac-23defc56', text: 'All profile changes must be auditable and timestamped' },
        ],
        children: [
          {
            name: 'Update Personal Information',
            type: LibraryItemType.FLOW,
            description: 'Customer updates name, date of birth, and contact information',
            businessValue: 'Keeps customer data accurate for personalization and communication',
            acceptanceCriteria: [
              { id: 'ac-11f8239a', text: 'Changes must persist within 5 seconds' },
              { id: 'ac-843971f3', text: 'System must validate phone number format before saving' },
              { id: 'ac-97ad8b71', text: 'Date of birth must support age-gated offerings' },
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
      { id: 'ac-d843cc60', text: 'Product catalog must support unlimited product count' },
      { id: 'ac-2a4d1376', text: 'Search must return results within 500ms for 100K+ products' },
      { id: 'ac-1d9f222e', text: 'Product data must be consistent across all channels' },
      { id: 'ac-c6d76e62', text: 'Catalog updates must propagate within 5 minutes' },
    ],
    children: [
      {
        name: 'Product Search',
        type: LibraryItemType.FEATURE,
        description: 'Enable customers to search catalog by keywords and filters',
        businessValue: 'Reduces time to find products and improves conversion',
        acceptanceCriteria: [
          { id: 'ac-66945414', text: 'Search must support typo tolerance and fuzzy matching' },
          { id: 'ac-49cd6170', text: 'Results must be ranked by relevance' },
          { id: 'ac-47c6fda3', text: 'Search must support auto-complete with top 10 suggestions' },
          { id: 'ac-b3cdf5e7', text: 'Search response time must be under 500ms' },
        ],
        children: [
          {
            name: 'Keyword Search',
            type: LibraryItemType.FLOW,
            description: 'Customer enters product search terms and receives matching results',
            businessValue: 'Primary discovery method for customers searching for specific products',
            acceptanceCriteria: [
              { id: 'ac-fb575871', text: 'Search must index product name, description, and SKU' },
              { id: 'ac-5f919add', text: 'Results must be sorted by relevance score' },
              { id: 'ac-6269b977', text: 'Top products must consider sales velocity' },
            ],
          },
          {
            name: 'Filter and Faceted Search',
            type: LibraryItemType.FLOW,
            description: 'Customer refines search using category, price, brand, and attribute filters',
            businessValue: 'Enables quick navigation to desired product subset',
            acceptanceCriteria: [
              { id: 'ac-4bbad1b6', text: 'Filters must dynamically update based on current results' },
              { id: 'ac-9689fd1d', text: 'Price ranges must adjust to available inventory' },
              { id: 'ac-5c7792a8', text: 'Filter selections must persist during session' },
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
          { id: 'ac-bab2b241', text: 'Page must load within 2 seconds on 4G connection' },
          { id: 'ac-7856ecff', text: 'High-resolution images must support zoom functionality' },
          { id: 'ac-7b3b44fe', text: 'Inventory status must reflect real-time availability' },
          { id: 'ac-503a0610', text: 'Related products must be personalized based on browsing history' },
        ],
        children: [
          {
            name: 'View Product Details',
            type: LibraryItemType.FLOW,
            description: 'Customer views product images, specifications, pricing, and availability',
            businessValue: 'Provides complete information needed for purchase decision',
            acceptanceCriteria: [
              { id: 'ac-0385466f', text: 'Primary image must load within 500ms' },
              { id: 'ac-8adf6b38', text: 'Gallery must support swipe navigation on mobile' },
              { id: 'ac-86eb0512', text: 'Out of stock status must be clearly displayed' },
              { id: 'ac-2241a2cd', text: 'Related products must load within 1 second' },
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
      { id: 'ac-216bc7b2', text: 'Cart must persist for 30 days across sessions' },
      { id: 'ac-36966055', text: 'Checkout must support guest and registered customer flows' },
      { id: 'ac-3465be70', text: 'Payment processing must comply with PCI-DSS standards' },
      { id: 'ac-830dc8df', text: 'Order confirmation must be sent within 1 minute' },
    ],
    children: [
      {
        name: 'Shopping Cart',
        type: LibraryItemType.FEATURE,
        description: 'Manage products in cart with quantity and variant selection',
        businessValue: 'Allows temporary holding of products and price comparison before purchase',
        acceptanceCriteria: [
          { id: 'ac-aaf868d8', text: 'Cart must support up to 999 items' },
          { id: 'ac-0a21d98a', text: 'Item removal must be immediate' },
          { id: 'ac-f561d030', text: 'Cart totals must reflect real-time pricing and promotions' },
          { id: 'ac-e55ef5e4', text: 'Out-of-stock items must be flagged before checkout' },
        ],
        children: [
          {
            name: 'Add to Cart',
            type: LibraryItemType.FLOW,
            description: 'Customer adds product to shopping cart with quantity and variant selection',
            businessValue: 'Primary action for customers interested in purchasing',
            acceptanceCriteria: [
              { id: 'ac-e7970d82', text: 'Add must complete within 500ms' },
              { id: 'ac-864132dd', text: 'System must validate quantity against available inventory' },
              { id: 'ac-98653dae', text: 'Confirmation message must appear for 3 seconds' },
              { id: 'ac-a7321273', text: 'Cart icon must update with new item count' },
            ],
          },
          {
            name: 'Update Cart',
            type: LibraryItemType.FLOW,
            description: 'Customer modifies quantities or removes items from cart',
            businessValue: 'Enables cart refinement before checkout',
            acceptanceCriteria: [
              { id: 'ac-0e162735', text: 'Quantity update must not exceed available inventory' },
              { id: 'ac-56e2ea24', text: 'Cart total must recalculate immediately' },
              { id: 'ac-e1e7bb13', text: 'Remove action must include undo option for 5 minutes' },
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
          { id: 'ac-ee504ee6', text: 'Checkout must complete in under 5 minutes' },
          { id: 'ac-949d5d9b', text: 'All inputs must be validated before submission' },
          { id: 'ac-77f37067', text: 'Payment information must never be logged to application logs' },
          { id: 'ac-ec789bce', text: 'Order must be created atomically with payment confirmation' },
        ],
        children: [
          {
            name: 'Shipping Address Entry',
            type: LibraryItemType.FLOW,
            description: 'Customer provides or selects shipping address',
            businessValue: 'Determines delivery location and costs',
            acceptanceCriteria: [
              { id: 'ac-b090f054', text: 'System must validate address using postal service API' },
              { id: 'ac-c82b9ec2', text: 'Saved addresses must be encrypted and retrievable' },
              { id: 'ac-bfc6fcd4', text: 'Address change must recalculate shipping costs within 500ms' },
            ],
          },
          {
            name: 'Payment Processing',
            type: LibraryItemType.FLOW,
            description: 'Process payment through gateway with fraud detection',
            businessValue: 'Securely captures payment and prevents fraudulent transactions',
            acceptanceCriteria: [
              { id: 'ac-8620c047', text: 'Payment must be processed within 10 seconds' },
              { id: 'ac-574c62da', text: 'Declined payments must provide specific failure reason' },
              { id: 'ac-ec1736df', text: 'Fraud checks must complete within 5 seconds' },
              { id: 'ac-190b6eb0', text: 'Refund capability must be available for 90 days post-purchase' },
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
      { id: 'ac-010efdfe', text: 'Order status must update in real-time' },
      { id: 'ac-e46e6e81', text: 'Customer must receive status notifications via email and SMS' },
      { id: 'ac-f74a2ccb', text: 'Order history must be searchable and filterable' },
      { id: 'ac-faa11e09', text: 'Returns must be processable within 30-60 days of purchase' },
    ],
    children: [
      {
        name: 'Order Tracking',
        type: LibraryItemType.FLOW,
        description: 'Customer views order status and shipping tracking information',
        businessValue: 'Reduces support inquiries and improves customer satisfaction',
        acceptanceCriteria: [
          { id: 'ac-7f9f5c94', text: 'Tracking info must update within 1 hour of shipment milestone' },
          { id: 'ac-cc6dfd40', text: 'Page must load within 2 seconds' },
          { id: 'ac-2f2cc095', text: 'Carrier tracking link must open in new window' },
        ],
      },
      {
        name: 'Returns & Refunds',
        type: LibraryItemType.FLOW,
        description: 'Customer initiates return request and tracks refund status',
        businessValue: 'Builds customer trust and enables satisfactory dispute resolution',
        acceptanceCriteria: [
          { id: 'ac-32f56177', text: 'Return window must be strictly enforced' },
          { id: 'ac-fb2eae12', text: 'Refund must process within 5-7 business days of return receipt' },
          { id: 'ac-d3de3ba6', text: 'Return label must be provided automatically' },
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
      { id: 'ac-6dc03807', text: 'Patient records must be HIPAA compliant' },
      { id: 'ac-12c79f6e', text: 'Medical records must be encrypted with healthcare-grade standards' },
      { id: 'ac-db1cdd01', text: 'Patient data must be retrievable within 5 seconds' },
      { id: 'ac-e22ce04a', text: 'Record updates must be auditable with timestamps' },
    ],
    children: [
      {
        name: 'Patient Registration',
        type: LibraryItemType.FEATURE,
        description: 'New patient onboarding with demographic and insurance information',
        businessValue: 'Establishes patient identity and captures insurance for billing',
        acceptanceCriteria: [
          { id: 'ac-ef504c17', text: 'Insurance verification must complete within 30 seconds' },
          { id: 'ac-6c1e57c6', text: 'Registration must collect emergency contact information' },
          { id: 'ac-72879fdb', text: 'Patient consent forms must be electronically signed and stored' },
          { id: 'ac-99fe3fc3', text: 'Duplicate patient detection must prevent record fragmentation' },
        ],
        children: [
          {
            name: 'Collect Patient Demographics',
            type: LibraryItemType.FLOW,
            description: 'Capture patient personal, contact, and insurance information',
            businessValue: 'Provides necessary data for appointment scheduling and billing',
            acceptanceCriteria: [
              { id: 'ac-b5494748', text: 'Form must auto-fill from insurance card OCR' },
              { id: 'ac-dc7bc31d', text: 'Phone number must support international formats' },
              { id: 'ac-fe0be589', text: 'Date of birth must validate age restrictions for services' },
            ],
          },
          {
            name: 'Verify Insurance Coverage',
            type: LibraryItemType.FLOW,
            description: 'Validate insurance eligibility and coverage details in real-time',
            businessValue: 'Prevents claim denials and enables accurate cost estimation',
            acceptanceCriteria: [
              { id: 'ac-0ba0bc05', text: 'Verification must complete within 30 seconds' },
              { id: 'ac-65d7b0b1', text: 'Coverage details must display copay and deductible information' },
              { id: 'ac-cb8d2f45', text: 'System must flag coverage gaps or pre-authorization requirements' },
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
          { id: 'ac-7cbad29f', text: 'Records must support document uploads up to 100MB' },
          { id: 'ac-a545509f', text: 'Full text search must complete within 2 seconds' },
          { id: 'ac-cfa16373', text: 'Access must be logged for compliance auditing' },
          { id: 'ac-2a4c4a0b', text: 'Records must be retained for legally required periods' },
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
      { id: 'ac-797d0be4', text: 'Appointment availability must reflect real-time provider schedules' },
      { id: 'ac-e60ba582', text: 'Booking must confirm within 5 seconds' },
      { id: 'ac-53687f69', text: 'Cancellation must release time slot within 1 minute' },
      { id: 'ac-2c0d6bf2', text: 'Appointment reminders must send 24 hours prior' },
    ],
    children: [
      {
        name: 'Book Appointment',
        type: LibraryItemType.FLOW,
        description: 'Patient selects provider, date, time, and appointment type',
        businessValue: 'Primary method for patient access to provider services',
        acceptanceCriteria: [
          { id: 'ac-e320e01b', text: 'Available slots must update in real-time' },
          { id: 'ac-092e57f5', text: 'Booking confirmation must include calendar invite' },
          { id: 'ac-0f8e16dc', text: 'Waitlist must queue patients for cancellations' },
        ],
      },
      {
        name: 'Reschedule Appointment',
        type: LibraryItemType.FLOW,
        description: 'Patient modifies existing appointment date or time',
        businessValue: 'Reduces no-shows and enables schedule flexibility',
        acceptanceCriteria: [
          { id: 'ac-2b890ada', text: 'Rescheduling must release original slot within 30 seconds' },
          { id: 'ac-42ebb9fe', text: 'Patient must receive updated confirmation immediately' },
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
      { id: 'ac-bbdb639a', text: 'Prescriptions must comply with pharmacy regulations' },
      { id: 'ac-45509dc6', text: 'Controlled substance prescriptions must have digital signatures' },
      { id: 'ac-7923d224', text: 'Refill requests must be processed within 24 hours' },
      { id: 'ac-20168f75', text: 'Drug interaction checking must complete within 2 seconds' },
    ],
    children: [
      {
        name: 'Issue Prescription',
        type: LibraryItemType.FLOW,
        description: 'Provider creates prescription with medication, dosage, and frequency',
        businessValue: 'Communicates treatment instructions to patient and pharmacy',
        acceptanceCriteria: [
          { id: 'ac-e4bf97b2', text: 'System must check for drug interactions before issuing' },
          { id: 'ac-f1bb0fdc', text: 'System must validate dosage against established guidelines' },
          { id: 'ac-434a2e75', text: 'Signature must authenticate provider identity' },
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
      { id: 'ac-550fffd4', text: 'Enrollment must be validated against prerequisite requirements' },
      { id: 'ac-623634db', text: 'Student records must maintain academic history' },
      { id: 'ac-d44a8a82', text: 'Enrollment updates must sync with billing system within 5 minutes' },
      { id: 'ac-921e65c3', text: 'Duplicate enrollment must be prevented' },
    ],
    children: [
      {
        name: 'Register as Student',
        type: LibraryItemType.FLOW,
        description: 'New student creates account and completes registration requirements',
        businessValue: 'Primary onboarding path for students',
        acceptanceCriteria: [
          { id: 'ac-3df50633', text: 'Registration must validate email ownership' },
          { id: 'ac-8e6a3654', text: 'System must assign student ID within 1 minute' },
          { id: 'ac-385ceadc', text: 'Welcome email must include course access instructions' },
        ],
      },
      {
        name: 'Enroll in Course',
        type: LibraryItemType.FLOW,
        description: 'Student selects and registers for available courses with prerequisites check',
        businessValue: 'Enables course access and learning progression',
        acceptanceCriteria: [
          { id: 'ac-b14cc910', text: 'System must verify prerequisite completion' },
          { id: 'ac-abc8f0aa', text: 'Enrollment must complete within 3 seconds' },
          { id: 'ac-fe1e65b8', text: 'Student must receive course access immediately' },
          { id: 'ac-bbfe9179', text: 'Course roster must update within 1 minute' },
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
      { id: 'ac-ccc4a79e', text: 'Content must support multimedia (video, documents, quizzes)' },
      { id: 'ac-ed084fb5', text: 'Video must stream without buffering on 2Mbps connection' },
      { id: 'ac-04e243b3', text: 'Content must be accessible from desktop and mobile devices' },
      { id: 'ac-39d536b6', text: 'Progress tracking must be accurate to lesson level' },
    ],
    children: [
      {
        name: 'Access Course Materials',
        type: LibraryItemType.FLOW,
        description: 'Student views lessons, videos, and reading materials in course',
        businessValue: 'Primary learning interface for content consumption',
        acceptanceCriteria: [
          { id: 'ac-c5334c6f', text: 'Content must load within 3 seconds' },
          { id: 'ac-1af6f5c6', text: 'Videos must support 1080p resolution' },
          { id: 'ac-9857e592', text: 'Documents must be searchable' },
        ],
      },
      {
        name: 'Complete Assignments',
        type: LibraryItemType.FLOW,
        description: 'Student submits assignments with automatic or instructor grading',
        businessValue: 'Enables knowledge assessment and learning validation',
        acceptanceCriteria: [
          { id: 'ac-e5c5ab7b', text: 'File uploads must support common formats (PDF, DOCX, images)' },
          { id: 'ac-e9f47665', text: 'Submission deadline must be enforced at system clock time' },
          { id: 'ac-01416b69', text: 'Receipt confirmation must be sent immediately upon submission' },
          { id: 'ac-7887e424', text: 'Grades must be posted within configurable timeframe' },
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
      { id: 'ac-6431fdce', text: 'Exams must prevent cheating with randomized questions' },
      { id: 'ac-41efb42d', text: 'Grades must be calculated according to syllabus weighting' },
      { id: 'ac-1279fc07', text: 'Grade reports must be available within 24 hours of submission' },
      { id: 'ac-c7f3f930', text: 'Grade disputes must be manageable by instructors' },
    ],
    children: [
      {
        name: 'Take Quiz or Exam',
        type: LibraryItemType.FLOW,
        description: 'Student completes timed assessment with various question types',
        businessValue: 'Primary assessment delivery method',
        acceptanceCriteria: [
          { id: 'ac-45b15689', text: 'Timer must countdown visibly with warnings' },
          { id: 'ac-ce9e9367', text: 'Questions must prevent backward navigation if configured' },
          { id: 'ac-9c83a51b', text: 'Session must persist if connection drops' },
          { id: 'ac-4d8f8d15', text: 'Results must be calculated and displayed immediately' },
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
      { id: 'ac-90835814', text: 'KYC verification must complete within 24 hours' },
      { id: 'ac-6cf2b712', text: 'Identity documents must be validated through biometric matching' },
      { id: 'ac-cf4a0777', text: 'Onboarding must comply with AML and OFAC requirements' },
      { id: 'ac-f8c5d99f', text: 'Account approval must trigger immediately upon verification' },
    ],
    children: [
      {
        name: 'KYC Verification',
        type: LibraryItemType.FLOW,
        description: 'Verify customer identity using documents and biometric matching',
        businessValue: 'Meets regulatory requirements and prevents fraud',
        acceptanceCriteria: [
          { id: 'ac-be93809b', text: 'Document scanning must achieve 99% OCR accuracy' },
          { id: 'ac-61ae2301', text: 'Biometric matching must have 99.8% accuracy' },
          { id: 'ac-1679f4c6', text: 'Verification must complete within 30 minutes for standard cases' },
          { id: 'ac-13ba6077', text: 'Failed verification must include specific rejection reasons' },
        ],
      },
      {
        name: 'Open Account',
        type: LibraryItemType.FLOW,
        description: 'Create bank account after successful KYC verification',
        businessValue: 'Enables customer access to banking services',
        acceptanceCriteria: [
          { id: 'ac-feebe824', text: 'Account must be activated within 5 minutes of approval' },
          { id: 'ac-4fdae734', text: 'Account number must be unique and never reused' },
          { id: 'ac-5717477e', text: 'Welcome package must be sent within 1 hour' },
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
      { id: 'ac-89193e2c', text: 'Domestic transfers must settle within 1 business day' },
      { id: 'ac-87bac367', text: 'International transfers must settle within 2-3 business days' },
      { id: 'ac-c2deba18', text: 'Transfer limits must be configurable per customer risk profile' },
      { id: 'ac-3a1f51da', text: 'Fraud detection must flag high-risk transfers for review' },
    ],
    children: [
      {
        name: 'Domestic Transfer',
        type: LibraryItemType.FLOW,
        description: 'Transfer funds between domestic accounts with real-time settlement',
        businessValue: 'Enables same-day fund movement',
        acceptanceCriteria: [
          { id: 'ac-98d41e9a', text: 'Transfer must complete within 5 seconds' },
          { id: 'ac-aab4f402', text: 'Both accounts must be debited and credited atomically' },
          { id: 'ac-90b429c9', text: 'Confirmation must include reference number' },
        ],
      },
      {
        name: 'International Transfer',
        type: LibraryItemType.FLOW,
        description: 'Transfer funds internationally with currency conversion',
        businessValue: 'Enables cross-border payment',
        acceptanceCriteria: [
          { id: 'ac-92e7efcc', text: 'Exchange rate must be locked at time of request' },
          { id: 'ac-ae85731f', text: 'Beneficiary bank details must be validated' },
          { id: 'ac-a0b5c17e', text: 'Transfer must include SWIFT tracking' },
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
      { id: 'ac-5cd8fb2e', text: 'Statements must be downloadable in PDF format' },
      { id: 'ac-f2a16d79', text: 'Transaction history must be searchable and filterable' },
      { id: 'ac-254c2b12', text: 'Beneficiary management must prevent circular transfers' },
      { id: 'ac-35470ace', text: 'Account closures must settle all pending transactions' },
    ],
    children: [
      {
        name: 'View Account Statement',
        type: LibraryItemType.FLOW,
        description: 'Customer downloads monthly account statement',
        businessValue: 'Primary method for transaction reconciliation',
        acceptanceCriteria: [
          { id: 'ac-7c5994ac', text: 'Statement must generate within 5 seconds' },
          { id: 'ac-9acfd733', text: 'Statement must include all transactions with running balance' },
          { id: 'ac-696a5519', text: 'Statement must be digitally signed for authenticity' },
        ],
      },
      {
        name: 'Manage Beneficiaries',
        type: LibraryItemType.FLOW,
        description: 'Add and manage pre-approved beneficiary accounts for faster transfers',
        businessValue: 'Reduces friction for recurring transfers',
        acceptanceCriteria: [
          { id: 'ac-8e19f3ac', text: 'New beneficiary must be verified within 24 hours' },
          { id: 'ac-c09761d8', text: 'Beneficiary limit must be configurable by customer type' },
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
      { id: 'ac-a73840da', text: 'Shipment creation must validate weight and dimensions' },
      { id: 'ac-0eab6824', text: 'Tracking must be accurate within 5 minutes' },
      { id: 'ac-16328032', text: 'Delivery window must be met 95% of the time' },
      { id: 'ac-ae3e4d39', text: 'Route optimization must reduce mileage by 10%+' },
    ],
    children: [
      {
        name: 'Create Shipment',
        type: LibraryItemType.FLOW,
        description: 'Shipper enters pickup and delivery locations with package details',
        businessValue: 'Primary shipment initiation method',
        acceptanceCriteria: [
          { id: 'ac-89450e25', text: 'Shipment must be created within 30 seconds' },
          { id: 'ac-f5ce85a7', text: 'System must calculate estimated delivery date' },
          { id: 'ac-5fd89767', text: 'Label must be generated for printing within 10 seconds' },
          { id: 'ac-148eadda', text: 'Shipper must receive confirmation email with tracking number' },
        ],
      },
      {
        name: 'Track Shipment',
        type: LibraryItemType.FLOW,
        description: 'Real-time tracking of shipment from pickup through delivery',
        businessValue: 'Enables proactive management of deliveries',
        acceptanceCriteria: [
          { id: 'ac-cd32bcb4', text: 'Tracking must update within 5 minutes of status change' },
          { id: 'ac-86014ecd', text: 'Geolocation must be accurate within 100 meters' },
          { id: 'ac-0a9092a4', text: 'Estimated delivery time must be refined as delivery approaches' },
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
      { id: 'ac-64da190f', text: 'Assignments must be created within 1 minute of shipment creation' },
      { id: 'ac-8e620ed1', text: 'Route optimization must reduce stops per driver by 15%' },
      { id: 'ac-e5c07250', text: 'Vehicle capacity must be respected in assignments' },
      { id: 'ac-381f156b', text: 'Delivery windows must be met 98% of the time' },
    ],
    children: [
      {
        name: 'Auto-Assign Delivery',
        type: LibraryItemType.FLOW,
        description: 'Automatically assign shipments to optimal drivers based on location and capacity',
        businessValue: 'Reduces manual assignment overhead and improves efficiency',
        acceptanceCriteria: [
          { id: 'ac-e3c90078', text: 'Assignment must complete within 30 seconds' },
          { id: 'ac-a47a8488', text: 'Assignment must consider driver skill and vehicle type' },
          { id: 'ac-b04f12ba', text: 'System must balance workload across available drivers' },
        ],
      },
      {
        name: 'Driver Delivery Proof',
        type: LibraryItemType.FLOW,
        description: 'Capture signature and photo proof of delivery',
        businessValue: 'Provides legal proof of delivery and reduces disputes',
        acceptanceCriteria: [
          { id: 'ac-472773fd', text: 'Photo must be captured with GPS coordinates' },
          { id: 'ac-361894a4', text: 'Signature must be captured on mobile device' },
          { id: 'ac-912d615d', text: 'Proof must be uploaded within 5 minutes of delivery' },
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
      { id: 'ac-f5eea791', text: 'Exception must be reported within 30 minutes' },
      { id: 'ac-bf96c05f', text: 'Alternative delivery must be offered within 24 hours' },
      { id: 'ac-61fc2966', text: 'Customer must be notified within 1 hour of exception' },
      { id: 'ac-62d320f1', text: 'Resolution must achieve 95% successful retry rate' },
    ],
    children: [
      {
        name: 'Handle Failed Delivery',
        type: LibraryItemType.FLOW,
        description: 'Process delivery exceptions and arrange retry or return',
        businessValue: 'Resolves delivery failures and enables customer satisfaction',
        acceptanceCriteria: [
          { id: 'ac-5b8de43f', text: 'Failure reason must be documented' },
          { id: 'ac-40605075', text: 'Customer notification must include options (retry, return, pickup)' },
          { id: 'ac-62d320f1', text: 'Resolution must achieve 95% successful retry rate' },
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
      { id: 'ac-dc035d5a', text: 'Availability search must complete within 2 seconds' },
      { id: 'ac-f79b4f9f', text: 'Reservation must be confirmed within 30 seconds' },
      { id: 'ac-0e55531a', text: 'Booking must be immutable after 24 hours without modification privileges' },
      { id: 'ac-510b5ca7', text: 'Cancellation must process refunds within 24 hours' },
    ],
    children: [
      {
        name: 'Search Availability',
        type: LibraryItemType.FLOW,
        description: 'Guest searches for available rooms based on dates and preferences',
        businessValue: 'Primary discovery method for room booking',
        acceptanceCriteria: [
          { id: 'ac-15822342', text: 'Search must complete within 2 seconds for typical requests' },
          { id: 'ac-b11e5feb', text: 'Results must show real-time availability' },
          { id: 'ac-6e1e93fc', text: 'Pricing must include all applicable taxes and fees' },
        ],
      },
      {
        name: 'Make Reservation',
        type: LibraryItemType.FLOW,
        description: 'Guest completes booking by providing guest details and payment',
        businessValue: 'Primary revenue generation method',
        acceptanceCriteria: [
          { id: 'ac-0397e017', text: 'Reservation must complete within 5 minutes' },
          { id: 'ac-982c2907', text: 'Confirmation must be sent within 2 minutes' },
          { id: 'ac-3d1821cb', text: 'Reservation code must be unique and memorable' },
        ],
      },
      {
        name: 'Modify Reservation',
        type: LibraryItemType.FLOW,
        description: 'Guest changes dates, room type, or guest count',
        businessValue: 'Enables flexibility and reduces cancellations',
        acceptanceCriteria: [
          { id: 'ac-2dc125f3', text: 'Modification must be completed within 5 minutes' },
          { id: 'ac-20af8808', text: 'Price difference must be calculated and applied' },
          { id: 'ac-f363adc9', text: 'Confirmation must be sent immediately' },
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
      { id: 'ac-e1e12917', text: 'Guest services must be available 24/7' },
      { id: 'ac-b8b066ac', text: 'Requests must be acknowledged within 5 minutes' },
      { id: 'ac-1b11e43a', text: 'Maintenance issues must be resolved within 2 hours' },
      { id: 'ac-04c7040b', text: 'Guest satisfaction scores must average 4.5+/5.0' },
    ],
    children: [
      {
        name: 'Submit Guest Request',
        type: LibraryItemType.FLOW,
        description: 'Guest submits in-stay requests (maintenance, housekeeping, services)',
        businessValue: 'Enables responsive guest service',
        acceptanceCriteria: [
          { id: 'ac-446ffd76', text: 'Request must be submitted via mobile or in-room system' },
          { id: 'ac-341f6b5d', text: 'Acknowledgment must be sent within 5 minutes' },
          { id: 'ac-050be048', text: 'Request must include expected resolution time' },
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
      { id: 'ac-0f9cbf4b', text: 'Onboarding must be completed within 30 days' },
      { id: 'ac-41ea93f7', text: 'Equipment must be provisioned before day 1' },
      { id: 'ac-c35cc4ee', text: 'Training materials must be accessible immediately' },
      { id: 'ac-17d1e426', text: 'Welcome meeting must occur within first 2 days' },
    ],
    children: [
      {
        name: 'Register New Employee',
        type: LibraryItemType.FLOW,
        description: 'HR creates employee record with personal and employment details',
        businessValue: 'Establishes employee identity in system',
        acceptanceCriteria: [
          { id: 'ac-d5f6a40b', text: 'Employee ID must be assigned within 1 hour' },
          { id: 'ac-9e4f71b8', text: 'Record must include employment contract' },
          { id: 'ac-4e7c21dc', text: 'Benefits enrollment options must be available immediately' },
        ],
      },
      {
        name: 'Complete Onboarding Tasks',
        type: LibraryItemType.FLOW,
        description: 'Employee completes required onboarding checklist and training',
        businessValue: 'Ensures compliance and readiness for role',
        acceptanceCriteria: [
          { id: 'ac-128de74f', text: 'Tasks must be tracked in system' },
          { id: 'ac-abcbf333', text: 'Completion must be verified by manager' },
          { id: 'ac-679b61cd', text: 'Compliance certificates must be retained' },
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
      { id: 'ac-56e69a21', text: 'Requests must be processed within 24 hours' },
      { id: 'ac-aeb4a916', text: 'Leave balance must be accurately maintained' },
      { id: 'ac-6d5d4f83', text: 'Manager approval must be required for extended absences' },
      { id: 'ac-f77331f3', text: 'System must prevent leave in blackout dates' },
    ],
    children: [
      {
        name: 'Request Leave',
        type: LibraryItemType.FLOW,
        description: 'Employee submits leave request with dates and leave type',
        businessValue: 'Primary method for leave planning',
        acceptanceCriteria: [
          { id: 'ac-317c0f56', text: 'Request must verify sufficient leave balance' },
          { id: 'ac-76144ab6', text: 'Manager notification must be sent immediately' },
          { id: 'ac-e77dfd6c', text: 'Calendar must show leave status upon approval' },
        ],
      },
      {
        name: 'Approve/Reject Leave',
        type: LibraryItemType.FLOW,
        description: 'Manager reviews and approves or rejects leave request',
        businessValue: 'Enables manageable team coverage',
        acceptanceCriteria: [
          { id: 'ac-a2f56e6c', text: 'Decision must be communicated within 24 hours' },
          { id: 'ac-3ae3eed1', text: 'Approved leave must be deducted from balance' },
          { id: 'ac-ab0e315a', text: 'Rejected leave must include reason' },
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
      { id: 'ac-104f76d1', text: 'Reviews must be scheduled annually' },
      { id: 'ac-34340348', text: 'Feedback must be collected from multiple sources' },
      { id: 'ac-117d24cf', text: 'Development plans must be tracked quarterly' },
      { id: 'ac-5461ebea', text: 'Performance data must inform compensation decisions' },
    ],
    children: [
      {
        name: 'Conduct Performance Review',
        type: LibraryItemType.FLOW,
        description: 'Manager completes structured performance review for employee',
        businessValue: 'Provides feedback and career direction',
        acceptanceCriteria: [
          { id: 'ac-71e8a4c0', text: 'Review must use standardized evaluation criteria' },
          { id: 'ac-ac0baf57', text: 'Goals must be clearly documented and measured' },
          { id: 'ac-7f9777a6', text: 'Development areas must include specific improvement plans' },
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
      { id: 'ac-3fd3fa40', text: 'Subscriptions must renew automatically on schedule' },
      { id: 'ac-15355e95', text: 'Upgrades/downgrades must take effect immediately' },
      { id: 'ac-33c11d8f', text: 'Cancellation must be processed within 24 hours' },
      { id: 'ac-ad73f650', text: 'Billing must comply with local tax regulations' },
    ],
    children: [
      {
        name: 'Select Plan',
        type: LibraryItemType.FLOW,
        description: 'Customer chooses subscription tier and billing frequency',
        businessValue: 'Primary monetization method',
        acceptanceCriteria: [
          { id: 'ac-1ca79dec', text: 'Plan selection must include feature comparison' },
          { id: 'ac-8da1ce98', text: 'Pricing must be transparent including all fees' },
          { id: 'ac-a9ae848a', text: 'Trial period must be clearly displayed' },
        ],
      },
      {
        name: 'Upgrade/Downgrade Subscription',
        type: LibraryItemType.FLOW,
        description: 'Customer changes subscription tier mid-cycle',
        businessValue: 'Enables plan changes without churn',
        acceptanceCriteria: [
          { id: 'ac-5a6f5a79', text: 'Change must take effect immediately' },
          { id: 'ac-48e1a56d', text: 'Prorated charges must be calculated correctly' },
          { id: 'ac-f363adc9', text: 'Confirmation must be sent immediately' },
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
      { id: 'ac-1222edbf', text: 'Usage must be tracked in real-time' },
      { id: 'ac-c7123ddf', text: 'Limits must be enforced at API level' },
      { id: 'ac-2422d7d7', text: 'Overage charges must be calculated automatically' },
      { id: 'ac-fd3f72b0', text: 'Usage reports must be available in customer dashboard' },
    ],
    children: [
      {
        name: 'View Usage Dashboard',
        type: LibraryItemType.FLOW,
        description: 'Customer monitors API calls and feature usage against plan limits',
        businessValue: 'Enables visibility into usage patterns',
        acceptanceCriteria: [
          { id: 'ac-64cc5f31', text: 'Dashboard must update within 5 minutes' },
          { id: 'ac-6a4101cb', text: 'Charts must show usage trends over time' },
          { id: 'ac-0a47ce1c', text: 'Alerts must warn when approaching limits' },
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
      { id: 'ac-a71a8522', text: 'Support tickets must be acknowledged within 4 hours' },
      { id: 'ac-39e1d7be', text: 'Documentation must be searchable and comprehensive' },
      { id: 'ac-34a4641c', text: 'Live chat must be available during business hours' },
      { id: 'ac-42baaada', text: 'Average resolution time must be under 24 hours' },
    ],
    children: [
      {
        name: 'Submit Support Ticket',
        type: LibraryItemType.FLOW,
        description: 'Customer creates support ticket with issue description',
        businessValue: 'Primary support intake method',
        acceptanceCriteria: [
          { id: 'ac-05979892', text: 'Ticket must be created within 5 seconds' },
          { id: 'ac-0e75c2ce', text: 'Confirmation must include ticket number and SLA' },
          { id: 'ac-65ba9150', text: 'Customer must receive status updates every 24 hours' },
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
      { id: 'ac-6c932916', text: 'Quote must be generated within 30 seconds' },
      { id: 'ac-8bfcd2ba', text: 'Quote must be valid for 30 days' },
      { id: 'ac-76139659', text: 'Enrollment must complete within 5 minutes' },
      { id: 'ac-52297ffb', text: 'Policy must be active within 24 hours' },
    ],
    children: [
      {
        name: 'Get Insurance Quote',
        type: LibraryItemType.FLOW,
        description: 'Customer provides information to receive insurance quote',
        businessValue: 'Primary customer acquisition method',
        acceptanceCriteria: [
          { id: 'ac-2074f212', text: 'Questions must clearly explain what data is needed' },
          { id: 'ac-35b0659a', text: 'Quote must be calculated within 30 seconds' },
          { id: 'ac-d364b9ba', text: 'Premium must include all applicable fees and taxes' },
        ],
      },
      {
        name: 'Enroll in Policy',
        type: LibraryItemType.FLOW,
        description: 'Customer completes enrollment and makes first payment',
        businessValue: 'Converts prospect to active policyholder',
        acceptanceCriteria: [
          { id: 'ac-19d56461', text: 'Policy documents must be provided immediately' },
          { id: 'ac-31e63161', text: 'Payment must be processed within 2 seconds' },
          { id: 'ac-028689f3', text: 'Policy must become active upon payment confirmation' },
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
      { id: 'ac-67fc849c', text: 'Claims must be filed online with document upload' },
      { id: 'ac-9c04f373', text: 'Claim acknowledgment must occur within 24 hours' },
      { id: 'ac-d5a588c9', text: 'Initial assessment must complete within 5 business days' },
      { id: 'ac-d1ee1f6b', text: 'Payment must be processed within 30 days of approval' },
    ],
    children: [
      {
        name: 'File Claim',
        type: LibraryItemType.FLOW,
        description: 'Policyholder submits claim with incident details and documentation',
        businessValue: 'Primary claims intake method',
        acceptanceCriteria: [
          { id: 'ac-ea8de209', text: 'Claim submission must complete within 10 minutes' },
          { id: 'ac-d9932dce', text: 'Documents must support multiple formats (PDF, images, video)' },
          { id: 'ac-3fb79a55', text: 'Claim number must be immediately provided' },
        ],
      },
      {
        name: 'Track Claim Status',
        type: LibraryItemType.FLOW,
        description: 'Policyholder monitors claim progress and approval status',
        businessValue: 'Reduces customer inquiries and improves transparency',
        acceptanceCriteria: [
          { id: 'ac-a4761c0d', text: 'Status must update within 1 hour of adjuster action' },
          { id: 'ac-a82565a4', text: 'Expected resolution date must be clearly displayed' },
          { id: 'ac-9152e067', text: 'Customer must receive email notifications of updates' },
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
      { id: 'ac-5e8f0a05', text: 'Listing must be published within 24 hours' },
      { id: 'ac-8973a39d', text: 'Search must return results within 2 seconds' },
      { id: 'ac-d8109019', text: 'Property images must be high resolution with virtual tour' },
      { id: 'ac-58984bca', text: 'Listing must be syndicated to major portals' },
    ],
    children: [
      {
        name: 'Create Property Listing',
        type: LibraryItemType.FLOW,
        description: 'Agent creates detailed property listing with photos and specifications',
        businessValue: 'Makes properties discoverable to buyers',
        acceptanceCriteria: [
          { id: 'ac-bedc2f8e', text: 'Listing must complete within 15 minutes' },
          { id: 'ac-e26262f8', text: 'Photos must be automatically enhanced' },
          { id: 'ac-99913fa4', text: 'Virtual tour must be generated from photos' },
        ],
      },
      {
        name: 'Search Properties',
        type: LibraryItemType.FLOW,
        description: 'Buyer searches listings by location, price, and property features',
        businessValue: 'Primary buyer discovery method',
        acceptanceCriteria: [
          { id: 'ac-8973a39d', text: 'Search must return results within 2 seconds' },
          { id: 'ac-a52c8702', text: 'Filters must dynamically update available options' },
          { id: 'ac-7216427b', text: 'Map view must display property locations' },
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
      { id: 'ac-4b731ea9', text: 'Booking must complete within 5 minutes' },
      { id: 'ac-7a9d6377', text: 'Confirmation must be sent within 1 minute' },
      { id: 'ac-61dd1983', text: 'Reminders must send 24 hours and 1 hour prior' },
      { id: 'ac-1994c04e', text: 'No-show rate must be below 15%' },
    ],
    children: [
      {
        name: 'Schedule Property Showing',
        type: LibraryItemType.FLOW,
        description: 'Buyer books available showing time slot for property',
        businessValue: 'Primary method for converting leads to viewings',
        acceptanceCriteria: [
          { id: 'ac-a8e19115', text: 'Available times must reflect agent availability' },
          { id: 'ac-d947fc19', text: 'Booking must confirm within 30 seconds' },
          { id: 'ac-b842b423', text: 'Calendar invite must include property details and directions' },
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
      { id: 'ac-97551911', text: 'Offer creation must complete within 10 minutes' },
      { id: 'ac-d8c6289a', text: 'Seller must receive notification within 1 minute' },
      { id: 'ac-b5652768', text: 'Counteroffers must be enabled within 24 hours' },
      { id: 'ac-a9e16953', text: 'Offer expiration must be enforced' },
    ],
    children: [
      {
        name: 'Submit Offer',
        type: LibraryItemType.FLOW,
        description: 'Buyer submits purchase offer with price, terms, and contingencies',
        businessValue: 'Initiates transaction process',
        acceptanceCriteria: [
          { id: 'ac-13270885', text: 'Offer must include all required fields (price, contingencies, dates)' },
          { id: 'ac-ef673f80', text: 'Seller must be notified immediately' },
          { id: 'ac-11b97d90', text: 'Offer must expire after configured period' },
        ],
      },
      {
        name: 'Negotiate Offer',
        type: LibraryItemType.FLOW,
        description: 'Seller reviews offer and provides counteroffer or rejection',
        businessValue: 'Enables price/terms negotiation',
        acceptanceCriteria: [
          { id: 'ac-7c917949', text: 'Counteroffer must be responded to within 24-48 hours' },
          { id: 'ac-6e9d878a', text: 'Communication must be timestamped and logged' },
          { id: 'ac-271e3bc1', text: 'Final accepted offer must trigger contract generation' },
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
