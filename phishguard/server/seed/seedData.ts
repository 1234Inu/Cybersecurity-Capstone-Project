export interface SeedUser {
  full_name: string;
  email: string;
  role: 'admin' | 'learner';
  department: string;
  user_type: 'student' | 'faculty' | 'staff' | 'employee';
  batch_or_grade: string | null;
}

export interface SeedTemplate {
  title: string;
  template_type: 'phishing' | 'non_phishing';
  category: string;
  difficulty: 'easy' | 'medium' | 'hard';
  scenario: string;
  sender_name: string;
  sender_address: string;
  email_subject: string;
  email_body: string;
  has_link: number;
  has_attachment: number;
  collects_credentials: number;
  red_flags: string[];
  teachable_content: string;
  correct_action: string;
  quiz: {
    question_text: string;
    options: string[];
    correct_option_index: number;
    explanation: string;
  };
}

export const SEED_USERS: SeedUser[] = [
  {
    full_name: 'Dr. Elena Vance',
    email: 'admin@phishguard.demo',
    role: 'admin',
    department: 'Security Operations',
    user_type: 'staff',
    batch_or_grade: null,
  },
  // CSE (3 learners)
  {
    full_name: 'Aarav Sharma',
    email: 'aarav.cse@university.example',
    role: 'learner',
    department: 'CSE',
    user_type: 'student',
    batch_or_grade: 'B.Tech 2027',
  },
  {
    full_name: 'Diya Nair',
    email: 'diya.cse@university.example',
    role: 'learner',
    department: 'CSE',
    user_type: 'student',
    batch_or_grade: 'B.Tech 2026',
  },
  {
    full_name: 'Rohan Verma',
    email: 'rohan.cse@university.example',
    role: 'learner',
    department: 'CSE',
    user_type: 'student',
    batch_or_grade: 'M.Tech 2026',
  },
  // ECE (3 learners)
  {
    full_name: 'Priya Menon',
    email: 'priya.ece@university.example',
    role: 'learner',
    department: 'ECE',
    user_type: 'student',
    batch_or_grade: 'B.Tech 2027',
  },
  {
    full_name: 'Karthik Iyer',
    email: 'karthik.ece@university.example',
    role: 'learner',
    department: 'ECE',
    user_type: 'student',
    batch_or_grade: 'B.Tech 2026',
  },
  {
    full_name: 'Neha Kulkarni',
    email: 'neha.ece@university.example',
    role: 'learner',
    department: 'ECE',
    user_type: 'student',
    batch_or_grade: 'B.Tech 2028',
  },
  // Business (2 learners)
  {
    full_name: 'Vikram Malhotra',
    email: 'vikram.biz@university.example',
    role: 'learner',
    department: 'Business',
    user_type: 'student',
    batch_or_grade: 'MBA 2026',
  },
  {
    full_name: 'Ananya Gupta',
    email: 'ananya.biz@university.example',
    role: 'learner',
    department: 'Business',
    user_type: 'employee',
    batch_or_grade: 'MBA 2027',
  },
  // Law (2 learners)
  {
    full_name: 'Kabir Deshmukh',
    email: 'kabir.law@university.example',
    role: 'learner',
    department: 'Law',
    user_type: 'student',
    batch_or_grade: 'LLB 2026',
  },
  {
    full_name: 'Meera Krishnan',
    email: 'meera.law@university.example',
    role: 'learner',
    department: 'Law',
    user_type: 'student',
    batch_or_grade: 'LLB 2027',
  },
  // Faculty (2 learners)
  {
    full_name: 'Prof. Arvind Sen',
    email: 'prof.sen@university.example',
    role: 'learner',
    department: 'Faculty',
    user_type: 'faculty',
    batch_or_grade: 'Senior Faculty',
  },
  {
    full_name: 'Prof. Maya Patel',
    email: 'prof.patel@university.example',
    role: 'learner',
    department: 'Faculty',
    user_type: 'faculty',
    batch_or_grade: 'Associate Professor',
  },
];

export const SEED_TEMPLATES: SeedTemplate[] = [
  {
    title: 'Urgent IT Password Reset',
    template_type: 'phishing',
    category: 'IT Support',
    difficulty: 'easy',
    scenario: 'Attackers impersonate campus IT support claiming your single sign-on password expires within 2 hours.',
    sender_name: 'University IT Helpdesk',
    sender_address: 'helpdesk-alerts@university-it-support.example',
    email_subject: 'ACTION REQUIRED: Campus SSO Password Expires in 2 Hours',
    email_body: `Dear Campus Member,

Our automated directory audit detected that your University Single Sign-On (SSO) password will expire in 2 hours. Failure to revalidate your account will result in immediate suspension of email, LMS, and campus portal access.

Please verify your current credentials immediately using our express verification portal:
https://campus-secure-login.example/sso-revalidate

If you do not complete this step before 5:00 PM today, you will need to visit the central registrar in person to unlock your account.

Regards,
IT Security Desk
University Helpdesk Team`,
    has_link: 1,
    has_attachment: 0,
    collects_credentials: 1,
    red_flags: [
      'Unfamiliar sender domain (university-it-support.example instead of official university domain)',
      'Artificial urgency threatening immediate account suspension within 2 hours',
      'Link destination mismatch pointing to an external verification domain (campus-secure-login.example)',
      'Generic greeting ("Dear Campus Member") rather than addressing you by name',
    ],
    teachable_content:
      'Legitimate IT departments never threaten sudden account lockouts over email with a 2-hour countdown, nor do they ask you to enter your current password through an unfamiliar external link. Always inspect the full sender domain and navigate directly to your official campus portal via a saved bookmark.',
    correct_action:
      'Do not click the link. Report the email using the PhishGuard Report button and verify your account status directly through the official university portal.',
    quiz: {
      question_text:
        'Which combination of signals in this IT Password Reset email most strongly indicates a phishing attempt?',
      options: [
        'It mentions Single Sign-On and LMS access',
        'A 2-hour lockout threat paired with an unfamiliar sender domain and external login link',
        'It was sent during normal business hours',
        'It includes a formal sign-off from the helpdesk team',
      ],
      correct_option_index: 1,
      explanation:
        'Attackers combine artificial urgency (2-hour suspension threat) with lookalike domains (university-it-support.example) to rush users into entering credentials on unverified pages.',
    },
  },
  {
    title: 'Exam Schedule Change',
    template_type: 'phishing',
    category: 'Academic',
    difficulty: 'easy',
    scenario: 'A fraudulent registrar notice claims final exam rooms and times have shifted unexpectedly.',
    sender_name: 'Office of Examinations',
    sender_address: 'updates@registrar-notices.example',
    email_subject: 'URGENT: Revised Mid-Term Exam Timetable Effective Tomorrow',
    email_body: `Hello Student,

Please be inform that due to urgent facility maintenance, several mid-term examination halls and reporting times has been changed effective tomorrow morning at 8:00 AM.

You must confirm your revised seat assignment right away to avoid being marked absent:
https://registrar-notices.example/confirm-seat-2026

Check your new room number now. No late requests will be accepted after midnight.

Thank you,
Examination Scheduling Cell`,
    has_link: 1,
    has_attachment: 0,
    collects_credentials: 0,
    red_flags: [
      'Unofficial sender domain (registrar-notices.example) instead of the official academic registrar',
      'Noticeable grammar errors ("Please be inform", "times has been changed")',
      'High pressure to act before midnight to avoid being marked absent',
      'Vague greeting ("Hello Student") with no course code or student ID',
    ],
    teachable_content:
      'Academic phishing campaigns exploit exam stress and tight deadlines. Official timetable updates are always published inside the authenticated student portal and sent from verified university domains without grammatical errors.',
    correct_action:
      'Report the email as phishing and check the official university academic calendar or LMS announcements directly.',
    quiz: {
      question_text:
        'What is the safest way to verify an unexpected email claiming your exam hall changed?',
      options: [
        'Click the link in the email quickly before the midnight deadline',
        'Reply to the sender asking for your specific course code',
        'Log into the official university portal independently or check with your department office',
        'Forward the email to classmates and ask if they clicked it',
      ],
      correct_option_index: 2,
      explanation:
        'Always verify urgent academic changes through trusted, bookmarked institutional portals or official department channels rather than clicking links in unexpected emails.',
    },
  },
  {
    title: 'Library Overdue Fine',
    template_type: 'phishing',
    category: 'Finance / Campus Services',
    difficulty: 'medium',
    scenario: 'Fake campus library billing alert threatening transcript holds for an unpaid overdue book fee.',
    sender_name: 'Central Library Billing',
    sender_address: 'billing@campus-library-billing.example',
    email_subject: 'Notice: Unpaid Library Late Fee ($48.50) — Hold Pending',
    email_body: `Dear Patron,

Our records indicate an outstanding overdue balance of $48.50 on your university library account for unreturned reserve materials. A registration and transcript hold is scheduled to take effect in 24 hours.

To clear this balance online and prevent an academic hold, settle the fee via our quick-pay gateway:
https://campus-library-billing.example/quickpay/invoice-8821

If you believe this charge is in error, you must still log in at the link above to file a dispute ticket.

Central Library Circulation & Fines`,
    has_link: 1,
    has_attachment: 0,
    collects_credentials: 1,
    red_flags: [
      'Financial urgency threatening a transcript hold within 24 hours',
      'Suspicious third-party payment domain (campus-library-billing.example)',
      'Impersonates institutional authority (Central Library Circulation)',
      'Forces users to log in via the embedded link even to dispute an unfamiliar fee',
    ],
    teachable_content:
      'Fake fine and fee notifications create fear of academic holds or financial penalties. Even when an email claims you can dispute a charge through its link, that link leads to an attacker-controlled page.',
    correct_action:
      'Report the message as phishing and inspect your library account directly inside the official campus portal or visit the circulation desk.',
    quiz: {
      question_text:
        'Why do attackers include a "click here to dispute this fee" option in fake billing emails?',
      options: [
        'To comply with campus financial regulations',
        'So users who know they owe nothing will still click the malicious link out of concern',
        'Because the library does not accept in-person inquiries',
        'To automatically refund incorrect charges',
      ],
      correct_option_index: 1,
      explanation:
        'Saying "log in here to dispute" tricks cautious recipients who know they never borrowed a book into clicking the link anyway.',
    },
  },
  {
    title: 'HR Payroll Update',
    template_type: 'phishing',
    category: 'HR',
    difficulty: 'medium',
    scenario: 'Spoofed HR notification asking staff, faculty, or student workers to confirm direct-deposit bank details.',
    sender_name: 'Human Resources Payroll',
    sender_address: 'payroll-support@hr-payroll-portal.example',
    email_subject: 'Required Action: Verify Direct Deposit Before Friday Cycle',
    email_body: `Hi Team Member,

As part of our quarterly banking migration, all salaried employees, teaching assistants, and stipend recipients must re-verify their direct deposit routing details before Friday's payroll cutoff.

Failure to confirm your account may delay your upcoming disbursement by up to two pay cycles.

Review and confirm your payroll profile here:
https://hr-payroll-portal.example/direct-deposit-verify

Thank you for your prompt cooperation,
Payroll Operations Group`,
    has_link: 1,
    has_attachment: 0,
    collects_credentials: 1,
    red_flags: [
      'Unexpected request to re-verify payroll direct-deposit details',
      'External lookalike domain (hr-payroll-portal.example)',
      'Threat of delayed paycheck to induce panic and bypass scrutiny',
      'Requests sensitive authentication/banking verification via an unsolicited link',
    ],
    teachable_content:
      'Payroll and HR phishing attacks are among the highest-impact threats in organizations. Real HR teams never ask employees or student workers to re-enter banking or login details via unverified external links.',
    correct_action:
      'Do not click or submit any information. Report the email and contact HR through the official employee directory or internal portal.',
    quiz: {
      question_text:
        'What makes payroll phishing especially dangerous for universities and companies?',
      options: [
        'It only targets part-time staff on weekends',
        'Attackers can hijack credentials to redirect real paychecks or access tax records',
        'HR systems automatically disable accounts if emails are opened',
        'Direct deposit changes never require authentication',
      ],
      correct_option_index: 1,
      explanation:
        'Compromised payroll credentials allow attackers to alter direct-deposit routing or steal sensitive tax and identity information.',
    },
  },
  {
    title: 'Scholarship Refund Offer',
    template_type: 'phishing',
    category: 'Finance',
    difficulty: 'medium',
    scenario: 'Lure offering an unexpected $1,250 tuition surplus refund with a downloadable claim form attachment.',
    sender_name: 'Student Financial Aid Office',
    sender_address: 'awards@scholarships-office.example',
    email_subject: 'Approved: $1,250 Tuition & Scholarship Surplus Refund',
    email_body: `Congratulations,

Following the semester financial reconciliation, a surplus scholarship credit of $1,250.00 has been allocated to your student account.

To release these funds before the disbursement window closes on Friday, please download the attached Refund_Claim_Form.html and open it to sign in with your campus account.

Disbursements are processed in order of submission.

Sincerely,
Financial Aid & Scholarships Office`,
    has_link: 1,
    has_attachment: 1,
    collects_credentials: 1,
    red_flags: [
      'Too-good-to-be-true unexpected $1,250 refund offer',
      'Suspicious HTML attachment (Refund_Claim_Form.html) used to bypass email link filters',
      'Unofficial sender domain (scholarships-office.example)',
      'Artificial scarcity ("processed in order of submission" before Friday)',
    ],
    teachable_content:
      'HTML attachments (.html) are frequently used in phishing campaigns to display fake login forms offline or redirect browsers outside standard link scanners. Unexpected financial windfalls should always be verified in your official bursar portal.',
    correct_action:
      'Never open unexpected HTML attachments. Report the email as phishing and check your official student financial aid dashboard directly.',
    quiz: {
      question_text:
        'Why do attackers attach an ".html" file instead of simply pasting a regular URL in the email?',
      options: [
        'HTML files are required by university bursar offices for tax compliance',
        'Attachments can bypass basic URL reputation scanners and render fake login forms locally',
        'HTML files automatically verify your student ID',
        'Regular URLs cannot be opened on mobile phones',
      ],
      correct_option_index: 1,
      explanation:
        'Phishing attackers often attach HTML files that open in your browser with spoofed login pages to evade email link-scanning defenses.',
    },
  },
  {
    title: 'Shared Document Access Request',
    template_type: 'phishing',
    category: 'Collaboration',
    difficulty: 'hard',
    scenario: 'Realistic cloud-drive sharing notification spoofing a familiar collaboration domain.',
    sender_name: 'Campus Cloud Drive',
    sender_address: 'share-noreply@docs-collab-campus.example',
    email_subject: 'Dr. R. Mehta shared "Q4_Accreditation_Budget_Review.xlsx" with you',
    email_body: `Dr. R. Mehta invited you to review and approve a shared spreadsheet:

File: Q4_Accreditation_Budget_Review.xlsx
Note from sender: "Please check the highlighted department figures before tomorrow's 9:00 AM committee sync."

Open Document:
https://docs-collab-campus.example/file/d/8921-budget-review

This link requires you to re-authenticate your campus workspace permissions to view protected cells.`,
    has_link: 1,
    has_attachment: 0,
    collects_credentials: 1,
    red_flags: [
      'Subtle spoofed collaboration domain (docs-collab-campus.example)',
      'Contextual urgency tied to a realistic 9:00 AM committee meeting',
      'Unusual prompt to "re-authenticate workspace permissions" just to read a spreadsheet',
      'Unverified external link instead of your organization’s standard cloud drive URL',
    ],
    teachable_content:
      'Harder phishing simulations mimic everyday cloud collaboration alerts. Even if the sender name and filename look plausible, check the actual domain in the sender address and link preview, and be suspicious if a shared file asks you to re-enter your password or grant unusual app permissions.',
    correct_action:
      'Report the email and open your official cloud drive directly to check if any document was genuinely shared with you.',
    quiz: {
      question_text:
        'Which detail in a shared-document email is the most reliable red flag?',
      options: [
        'The document is an Excel spreadsheet (.xlsx)',
        'A colleague’s name appears in the subject line',
        'The link domain does not match your institution’s official cloud workspace and asks to re-authenticate permissions',
        'The email mentions a morning meeting',
      ],
      correct_option_index: 2,
      explanation:
        'Lookalike cloud domains (docs-collab-campus.example) paired with requests to re-authenticate or grant broad permissions are classic signs of OAuth/credential phishing.',
    },
  },
  {
    title: 'Faculty Meeting Reschedule',
    template_type: 'phishing',
    category: 'Internal Communication',
    difficulty: 'hard',
    scenario: 'Targeted spear-phishing style calendar update from an executive assistant lookalike domain.',
    sender_name: 'Dean’s Office Scheduling',
    sender_address: 'calendar@faculty-calendar-sync.example',
    email_subject: 'Updated Invite: Curriculum & Research Grants Review (Moved to Today)',
    email_body: `Colleagues,

The Curriculum & Research Grants Review originally set for Thursday has been moved up to today at 3:30 PM due to visiting accreditation reviewers.

Please accept the updated calendar notice and download the revised agenda packet from the portal below prior to joining:
https://faculty-calendar-sync.example/agenda/grants-review-2026

Kindly confirm attendance before 2:00 PM.

Best regards,
Office of the Dean`,
    has_link: 1,
    has_attachment: 0,
    collects_credentials: 1,
    red_flags: [
      'Subtle sender-domain mismatch (faculty-calendar-sync.example vs official university domain)',
      'High contextual relevance targeting academic governance and accreditation',
      'Last-minute reschedule pressure requiring action before 2:00 PM',
      'External link to download an agenda packet instead of a standard internal calendar invite',
    ],
    teachable_content:
      'Targeted internal communications rely on organizational jargon (curriculum reviews, grants, accreditation) to lower your guard. Always inspect the full email address beyond the display name—display names can be set to anything.',
    correct_action:
      'Report the email and check your official campus calendar or contact the Dean’s office using a known internal directory address.',
    quiz: {
      question_text:
        'Why can you not rely solely on the display name ("Dean’s Office Scheduling") when judging an email?',
      options: [
        'Display names are encrypted by mail servers',
        'Anyone can configure any display name, while the actual domain after "@" reveals the true sender',
        'Display names only appear on desktop clients',
        'Official offices never use display names',
      ],
      correct_option_index: 1,
      explanation:
        'Senders can set any display name they want. Always inspect the domain after the "@" symbol in the actual sender address.',
    },
  },
  {
    title: 'Campus Wi-Fi Expiry Warning',
    template_type: 'phishing',
    category: 'IT Support',
    difficulty: 'medium',
    scenario: 'Fake campus wireless certificate renewal notice attempting to capture network login credentials.',
    sender_name: 'Campus Network Services',
    sender_address: 'wifi-noc@campus-wifi-portal.example',
    email_subject: 'Action Needed: Renew Campus EduNet Wi-Fi Certificate',
    email_body: `Campus Network Notice,

Your device’s EduNet Campus Wi-Fi security certificate is scheduled to expire in 48 hours. Devices without an updated profile will be disconnected from all lecture hall and residence wireless networks.

Renew your wireless access profile now by signing in at:
https://campus-wifi-portal.example/renew-certificate

Note: You must enter your campus username and password to generate the updated profile.

Campus Network Operations Center`,
    has_link: 1,
    has_attachment: 0,
    collects_credentials: 1,
    red_flags: [
      'Fake IT/Network Operations branding using an external domain (campus-wifi-portal.example)',
      'Explicitly asks for your campus username and password via an email link',
      'Threat of wireless network disconnection across lecture halls',
      'Link mismatch compared to standard campus IT self-service portals',
    ],
    teachable_content:
      'Campus Wi-Fi profiles are managed through official IT onboarding portals or device management tools—not unsolicited emails asking you to type your password into an external website.',
    correct_action:
      'Report the simulation email and consult your university’s official IT knowledge base for genuine Wi-Fi certificate instructions.',
    quiz: {
      question_text:
        'What should you do if an email warns your campus Wi-Fi will disconnect unless you sign in at the provided link?',
      options: [
        'Sign in immediately so you do not lose Wi-Fi during class',
        'Report the email and visit your university’s official IT website directly to check network notices',
        'Reply to the email with your device MAC address and password',
        'Share the link with your lab partner to test if it works',
      ],
      correct_option_index: 1,
      explanation:
        'Never enter your campus credentials from an emailed link. Report suspicious network warnings and check official IT announcements directly.',
    },
  },
  // Non-Phishing (Legitimate Communication) Templates
  {
    title: 'Scheduled Campus Portal Maintenance Notice',
    template_type: 'non_phishing',
    category: 'IT Support',
    difficulty: 'easy',
    scenario: 'Routine advance IT maintenance advisory with zero links, zero credential requests, and an official university domain.',
    sender_name: 'University IT Operations',
    sender_address: 'it-notices@university.example',
    email_subject: 'Planned Maintenance: Campus Portal & LMS (Sunday 2:00 AM – 4:00 AM)',
    email_body: `Dear Campus Community,

Please note that University IT Operations will perform routine infrastructure patching on Sunday between 2:00 AM and 4:00 AM local time.

During this 2-hour maintenance window, the Learning Management System (LMS) and Student Portal may experience brief intermittent interruptions. No action is required from you before or after maintenance.

You can view live system status anytime via your standard bookmarked Status Page (status.university.example) or by contacting the IT Service Desk at ext. 4357.

University IT Operations will never ask you to share your password or verify your account via email.

Best regards,
University IT Operations`,
    has_link: 0,
    has_attachment: 0,
    collects_credentials: 0,
    red_flags: [
      'Authentic official sender domain (@university.example)',
      'Informational notice requiring zero urgent action or credential entry',
      'No embedded login links or unexpected attachments',
      'Explicitly encourages using your saved bookmark instead of clicking links',
    ],
    teachable_content:
      'Genuine IT maintenance advisories inform you ahead of time without pressuring you into clicking an urgent login link. Recognizing legitimate communications avoids alert fatigue while keeping true phishing alerts prioritized.',
    correct_action:
      'Verify the official @university.example sender address and lack of credential requests, then mark the message as safe.',
    quiz: {
      question_text:
        'Which combination of signals confirms this IT maintenance email is legitimate (Non-Phishing)?',
      options: [
        'It threatens to suspend your account if you do not log in today',
        'It comes from @university.example, asks for zero passwords or clicks, and requires no urgent action',
        'It attaches an HTML login verification form',
        'It uses a third-party domain to speed up maintenance',
      ],
      correct_option_index: 1,
      explanation:
        'Legitimate IT advisories originate from the verified @university.example domain, provide clear advance notice, and never pressure users to enter passwords.',
    },
  },
  {
    title: 'Library Book Return Confirmation',
    template_type: 'non_phishing',
    category: 'Finance / Campus Services',
    difficulty: 'easy',
    scenario: 'Legitimate automated library return receipt confirming items were checked in with zero balance due.',
    sender_name: 'Central University Library',
    sender_address: 'circulation@university.example',
    email_subject: 'Receipt: Returned Library Materials Checked In Successfully',
    email_body: `Hello Patron,

This automated receipt confirms that the following borrowed items were checked in at the Central University Library Circulation Desk today:

- Designing Secure Systems (Call No. QA76.9.A25) — Returned
- Current Library Account Balance: $0.00

No payment or further action is needed. If you have questions about your borrowing history, please visit the Circulation Desk in person or view your account through your bookmarked university library portal.

Thank you,
Central University Library Circulation`,
    has_link: 0,
    has_attachment: 0,
    collects_credentials: 0,
    red_flags: [
      'Verified official library sender domain (@university.example)',
      'Zero request for payment, bank details, or credential login',
      'Contains clear, calm confirmation with $0.00 balance and no threats',
      'Directs patrons to standard in-person desk or saved portal bookmarks',
    ],
    teachable_content:
      'Comparing genuine library receipts alongside fake fine alerts helps learners recognize key differences: legitimate notices use the verified institutional domain and never coerce urgent online payments through unfamiliar URLs.',
    correct_action:
      'Confirm the @university.example domain and absence of payment or credential links, then mark the email as safe.',
    quiz: {
      question_text:
        'How does this legitimate library receipt differ from a typical overdue-fine phishing lure?',
      options: [
        'It threatens an immediate transcript hold unless paid in 24 hours',
        'It sends from @university.example, confirms $0.00 due, and includes no external payment link',
        'It asks you to log into a third-party gateway to dispute a fee',
        'It includes an unexpected .html invoice attachment',
      ],
      correct_option_index: 1,
      explanation:
        'Real circulation receipts originate from @university.example and never rush you into entering credentials or credit cards on an unfamiliar quick-pay website.',
    },
  },
  {
    title: 'Annual Benefits Open Enrollment Guide',
    template_type: 'non_phishing',
    category: 'HR',
    difficulty: 'medium',
    scenario: 'Genuine annual HR benefits schedule announcement sent from the verified institutional domain without credential harvesting.',
    sender_name: 'University Human Resources',
    sender_address: 'hr-benefits@university.example',
    email_subject: 'Open Enrollment Window: Review 2027 Health & Dental Options (3 Weeks)',
    email_body: `Dear Faculty and Staff,

Annual Open Enrollment for 2027 health, dental, and vision benefit elections runs for the next three weeks, closing on November 21.

Important reminders:
- If you do not wish to modify your current plan elections, your existing coverage carries forward automatically.
- To compare plan booklets or review eligibility, visit the official intranet reference page:
  https://university.example/hr/open-enrollment-2027

Human Resources will never request banking passwords, PINs, or SSN confirmation over email. For assistance, contact HR Benefits directly through the staff directory.

Warm regards,
University Human Resources Benefits Team`,
    has_link: 1,
    has_attachment: 0,
    collects_credentials: 0,
    red_flags: [
      'Sender address and reference URL both match the exact official @university.example domain',
      'Generous 3-week timeline with no artificial panic or same-day threats',
      'States clearly that no changes are required if keeping current elections',
      'Does not collect credentials or sensitive payroll routing details',
    ],
    teachable_content:
      'Distinguishing genuine HR notices from payroll phishing requires inspecting both the sender domain and the link destination. Here, both strictly match university.example and provide a calm, standard 3-week schedule.',
    correct_action:
      'Verify that both the sender address and informational URL match university.example, then mark this communication as safe.',
    quiz: {
      question_text:
        'What makes this Open Enrollment message trustworthy compared to an HR payroll phishing lure?',
      options: [
        'It demands direct-deposit re-verification before Friday cutoff',
        'Both sender and URL match @university.example, there is a normal 3-week window, and no credentials are solicited',
        'It asks employees to email their bank routing number',
        'It uses a lookalike hr-payroll-portal domain',
      ],
      correct_option_index: 1,
      explanation:
        'Legitimate HR communications use exact institutional domains (@university.example), give reasonable timelines, and never pressure users into re-entering banking passwords.',
    },
  },
  {
    title: 'Spring Semester Research Ethics Workshop',
    template_type: 'non_phishing',
    category: 'Academic',
    difficulty: 'hard',
    scenario: 'Realistic academic compliance workshop announcement from an official university address requiring careful domain verification.',
    sender_name: 'Office of Research Compliance',
    sender_address: 'research-ethics@university.example',
    email_subject: 'Optional Workshop: Data Privacy & IRB Guidelines for Spring Projects',
    email_body: `Hello Colleagues and Researchers,

The Office of Research Compliance is hosting a 45-minute seminar covering updated IRB documentation and student dataset anonymization standards for upcoming spring projects.

Session Details:
- Date: Next Wednesday, 2:00 PM – 2:45 PM (Main Auditorium & Livestream)
- Attendance is optional; slides will also be archived on the Research Portal.

To view the room schedule and speaker roster on the official university portal:
https://university.example/research/ethics-workshop

No sign-in is required to view the schedule. Questions can be directed to research-ethics@university.example.

Sincerely,
Office of Research Compliance`,
    has_link: 1,
    has_attachment: 0,
    collects_credentials: 0,
    red_flags: [
      'Exact official @university.example domain in both From address and workshop URL',
      'Optional attendance with zero threats, penalties, or last-minute deadlines',
      'No credential login required or requested to access schedule details',
      'Consistent institutional contact details matching sender domain',
    ],
    teachable_content:
      'Advanced awareness means avoiding both misses on spear-phishing and unnecessary false alarms on genuine academic invitations. Checking that the sender address and link domain exactly match @university.example confirms authenticity.',
    correct_action:
      'Verify the exact @university.example domain consistency and optional non-coercive tone, then mark as safe.',
    quiz: {
      question_text:
        'After inspecting this Research Compliance invite, why is it safe rather than spear-phishing?',
      options: [
        'It includes a same-day 2:00 PM deadline requiring immediate login',
        'The sender address and URL both use the exact verified @university.example domain with no credential prompt',
        'It comes from faculty-calendar-sync.example',
        'It requests workspace password re-authentication to view a document',
      ],
      correct_option_index: 1,
      explanation:
        'Unlike spear-phishing that relies on lookalike domains (e.g., faculty-calendar-sync.example) and urgent sign-in traps, legitimate invites match @university.example consistently.',
    },
  },
];
