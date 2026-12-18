'use strict';

const COMPANY_NAME = 'Avantika Infotech';
const APP_NAME = 'ServiceBridge';
const SUPPORT_EMAIL = 'support@avantikainfotech.com';
const EFFECTIVE_DATE = '13 October 2026';

const escapeHtml = (value) => String(value)
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&#039;');

const section = (title, body, id = '') => `
  <section${id ? ` id="${escapeHtml(id)}"` : ''}>
    <h2>${escapeHtml(title)}</h2>
    ${body}
  </section>`;

const list = (items) => `<ul>${items.map((item) => `<li>${item}</li>`).join('')}</ul>`;

const layout = ({ title, description, current, content }) => `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#007a4d">
  <meta name="description" content="${escapeHtml(description)}">
  <title>${escapeHtml(title)} | ${APP_NAME}</title>
  <link rel="stylesheet" href="/legal.css">
</head>
<body>
  <a class="skip-link" href="#main-content">Skip to content</a>
  <header class="site-header">
    <a class="brand" href="/" aria-label="${APP_NAME} API home">
      <span class="brand-mark" aria-hidden="true">SB</span>
      <span><strong><span class="brand-red">Service</span><span class="brand-green">Bridge</span></strong><small>AMC &amp; Field Service Management</small></span>
    </a>
    <nav aria-label="Legal documents">
      <a ${current === 'privacy' ? 'aria-current="page"' : ''} href="/privacy-policy">Privacy</a>
      <a ${current === 'terms' ? 'aria-current="page"' : ''} href="/terms-and-conditions">Terms</a>
      <a ${current === 'deletion' ? 'aria-current="page"' : ''} href="/account-deletion">Delete data</a>
    </nav>
  </header>
  <main id="main-content" class="page-shell">
    <div class="document-card">
      <div class="document-heading">
        <span class="eyebrow">${APP_NAME} legal</span>
        <h1>${escapeHtml(title)}</h1>
        <p class="effective-date">Effective and last updated: ${EFFECTIVE_DATE}</p>
        <p class="lead">${escapeHtml(description)}</p>
      </div>
      <div class="document-content">${content}</div>
    </div>
  </main>
  <footer>
    <p>&copy; 2026 ${COMPANY_NAME}. All rights reserved.</p>
    <p><a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a> · Ahmedabad, Gujarat, India</p>
  </footer>
</body>
</html>`;

const privacyPolicy = () => layout({
  title: 'Privacy Policy',
  description: `How ${COMPANY_NAME} collects, uses, stores, shares and protects information when you use ${APP_NAME}.`,
  current: 'privacy',
  content: [
    section('1. Who we are', `<p>${APP_NAME} is an AMC and field-service management application operated by ${COMPANY_NAME}, Ahmedabad, Gujarat, India. This Privacy Policy applies to the ${APP_NAME} mobile application, its administrative and engineer features, and related API services.</p><p>For privacy questions or requests, email <a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a>.</p>`),
    section('2. Information we collect', `<p>Depending on your role and the features your organisation uses, we may collect:</p>${list([
      '<strong>Account and profile data:</strong> name, mobile number, email address, role, employee code, service area, skills, profile photo, account status and password stored in hashed form.',
      '<strong>Customer and service data:</strong> customer contact details, service address, city, state, postal code, optional coordinates, complaints, notes and service history.',
      '<strong>Appliance and AMC data:</strong> appliance category, type, brand, capacity, model/serial number, installation and warranty details, contract details, schedules and coverage.',
      '<strong>Job evidence:</strong> checklists, diagnoses, work performed, parts used, before/after photographs, uploaded documents, customer signature, signer name and optional signing coordinates.',
      '<strong>Transaction records:</strong> service charges, discounts, amount paid, payment method, invoice number and transaction reference. We do not intentionally store complete payment-card numbers or card security codes.',
      '<strong>Security and technical data:</strong> login/session records, IP address, audit events, timestamps, error and server logs, device platform and push-notification token when notification features are enabled.'
    ])}<p>The app requests camera access only so an authorised user can capture service evidence. Photo-library access is used only when the user chooses an image. The current app does not request background location permission or continuously track a device.</p>`),
    section('3. How we use information', list([
      'Authenticate users and maintain secure administrator and engineer sessions.',
      'Create and manage customers, appliances, AMC plans, contracts, schedules, jobs and assignments.',
      'Document service completion through checklists, remarks, photographs and signatures.',
      'Calculate charges, record payments and prepare service or business reports.',
      'Send operational notifications, renewal reminders and service updates where configured.',
      'Protect the service, investigate misuse, troubleshoot errors and maintain audit records.',
      'Meet contractual, accounting, tax, legal and regulatory obligations.'
    ])),
    section('4. Legal basis and authorised data entry', '<p>We process information to perform service and AMC contracts, operate the application for subscribing organisations, comply with law, protect legitimate business and security interests, and—where required—based on consent. Administrators and engineers must have authority to enter customer information and collect service photographs or signatures.</p>'),
    section('5. How information is shared', `<p>We do not sell personal information and do not use it for third-party behavioural advertising. Information may be shared only as needed with:</p>${list([
      '<strong>Your organisation:</strong> authorised administrators, engineers and support personnel according to their role and job assignment.',
      '<strong>Service providers:</strong> infrastructure hosting, database, storage, security, messaging, notification or technical-support providers acting for us under appropriate safeguards.',
      '<strong>Authorities and professional advisers:</strong> where reasonably necessary to comply with law, enforce agreements, protect people or property, or establish and defend legal claims.',
      '<strong>Business successors:</strong> if the relevant business or service is reorganised, merged or transferred, subject to applicable law and equivalent protection.'
    ])}`),
    section('6. Data storage, security and international processing', '<p>We use safeguards designed to protect information, including HTTPS transport, hashed passwords, token-based authentication, role-based access controls, validation and audit logging. No electronic system is completely secure, so absolute security cannot be guaranteed.</p><p>Information may be processed in locations where we or our service providers operate. Where required, we apply appropriate contractual and legal safeguards for cross-border processing.</p>'),
    section('7. Retention', '<p>We keep information only for as long as it is needed to provide the service, maintain AMC and service history, meet contractual obligations, resolve disputes, protect security and comply with accounting, tax and other legal requirements. Retention periods vary by record type. Backups are deleted or overwritten on their normal lifecycle.</p>'),
    section('8. Your choices and rights', `<p>Subject to applicable law and organisational permissions, you may request access, correction, restriction, withdrawal of consent, a copy of your information, or deletion. Some service, financial, fraud-prevention and audit records may need to be retained where legally permitted or required.</p><p>Send a request to <a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a>. We may ask for information needed to verify identity and authority. See the <a href="/account-deletion">Account &amp; Data Deletion page</a> for the deletion process.</p>`),
    section('9. Children', `<p>${APP_NAME} is a business service-management tool and is not directed to children under 18. We do not knowingly create accounts for children or collect their information for consumer use. Contact us if you believe a child’s information was submitted improperly.</p>`),
    section('10. Third-party links and services', '<p>The service may open phone, email, map, payment, document or messaging services controlled by other providers. Their privacy practices are governed by their own policies. The Play Store Data safety form must also accurately reflect every enabled SDK and production integration.</p>'),
    section('11. Changes to this policy', '<p>We may update this policy when features, legal requirements or data practices change. We will publish the revised policy here and change the effective date. Material changes may also be communicated through the app or your organisation.</p>'),
    section('12. Contact and grievance requests', `<p><strong>${COMPANY_NAME}</strong><br>Ahmedabad, Gujarat, India<br>Email: <a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a></p><p>Please use the subject “ServiceBridge Privacy Request” so the request can be routed correctly.</p>`)
  ].join('')
});

const termsAndConditions = () => layout({
  title: 'Terms & Conditions',
  description: `The rules that apply when organisations, administrators and engineers use ${APP_NAME}.`,
  current: 'terms',
  content: [
    section('1. Acceptance of these terms', `<p>These Terms &amp; Conditions form an agreement between ${COMPANY_NAME} (“we”, “us” or “our”) and the organisation or authorised individual using ${APP_NAME} (“you”). By accessing or using the service, you confirm that you have authority to accept these terms. If you do not agree, do not use the service.</p>`),
    section('2. The service', `<p>${APP_NAME} provides tools for managing customers, appliances, annual maintenance contracts, service schedules, engineer assignments, checklists, work evidence, parts, charges, payments, notifications and reports. Features may vary by deployment, subscription and user role.</p><p>${APP_NAME} is an operational record system. It is not a substitute for professional technical judgment, workplace-safety procedures, accounting advice or legal compliance.</p>`),
    section('3. Accounts and authorised users', list([
      'Accounts may be created or managed by an authorised administrator. You must provide accurate information and keep it current.',
      'Credentials are personal to the authorised user. You must protect passwords, devices and session access and promptly report suspected compromise.',
      'The organisation is responsible for assigning appropriate roles, deactivating departed users and supervising activity performed through its accounts.',
      'You are responsible for activity carried out through your account unless caused by our breach of these terms or applicable law.'
    ])),
    section('4. Customer information and service evidence', '<p>You must have a lawful basis and all necessary notices or permissions before entering customer details, addresses, appliance records, photographs, signatures or coordinates. Service evidence must be relevant, accurate and collected safely. Do not upload unrelated, unlawful, confidential or excessive personal information.</p>'),
    section('5. Acceptable use', `<p>You must not:</p>${list([
      'Use the service unlawfully, fraudulently, deceptively or in a way that infringes another person’s rights.',
      'Access data, accounts or jobs you are not authorised to access.',
      'Probe, scan, disrupt, overload, reverse engineer or bypass authentication, role controls or security protections except where law expressly permits.',
      'Upload malware, harmful code, illegal content or material that violates intellectual-property, privacy or confidentiality rights.',
      'Share credentials, falsify job completion, signatures, payments or service records, or misrepresent engineer work.',
      'Use automated extraction or scraping except through an API integration expressly approved by us.'
    ])}`),
    section('6. Charges, payments and taxes', '<p>Commercial fees for the software or service operations are governed by the applicable order, subscription or service agreement. Job and AMC payment entries in the app are operational records; your organisation remains responsible for verifying amounts, issuing legally compliant invoices and receipts, processing refunds and paying applicable taxes.</p>'),
    section('7. Organisation data and intellectual property', `<p>You retain rights in data lawfully submitted by you or your organisation. You grant us a limited right to host, process, transmit, back up and display that data only as needed to provide, secure and improve the service and comply with law.</p><p>${APP_NAME}, its software, design, branding and documentation are owned by or licensed to ${COMPANY_NAME}. Except for the limited right to use the service, no intellectual-property rights are transferred to you.</p>`),
    section('8. Availability, updates and support', '<p>We aim to keep the service available but do not guarantee uninterrupted or error-free operation. Maintenance, internet failure, hosting incidents, third-party services, device conditions or events outside reasonable control may affect availability. We may release security, compatibility or feature updates and may require supported app versions.</p>'),
    section('9. Suspension and termination', '<p>We or your organisation may suspend or deactivate access for security risk, non-payment, unlawful use, breach of these terms or when an account is no longer authorised. On termination, the right to use the service ends. Provisions concerning ownership, payment, confidentiality, liability, disputes and records that must reasonably survive will continue.</p>'),
    section('10. Disclaimers', '<p>To the extent permitted by law, the service is provided “as is” and “as available”. We disclaim implied warranties of merchantability, fitness for a particular purpose and non-infringement. Nothing in these terms excludes a warranty or consumer right that cannot legally be excluded.</p>'),
    section('11. Limitation of liability', '<p>To the extent permitted by law, neither party will be liable for indirect, incidental, special, punitive or consequential loss, or loss of profit, revenue, goodwill or data, arising from use of the service. Any aggregate liability will be limited to the amount paid for the service during the 12 months before the event giving rise to the claim, except where a different limit is required by law or agreed in writing. This limitation does not apply where liability cannot legally be limited.</p>'),
    section('12. Indemnity', '<p>To the extent permitted by law, you and your organisation will defend and indemnify us from third-party claims arising from unlawful content or data you submit, your lack of authority or required consent, misuse of the service, or your material breach of these terms.</p>'),
    section('13. Privacy', `<p>Our handling of personal information is described in the <a href="/privacy-policy">Privacy Policy</a>, which forms part of these terms.</p>`),
    section('14. Governing law and disputes', '<p>These terms are governed by the laws of India. Subject to any mandatory legal rights and any separate written agreement, courts located in Ahmedabad, Gujarat will have jurisdiction. Before filing a claim, the parties should try in good faith to resolve the issue through written notice.</p>'),
    section('15. Changes and general provisions', '<p>We may update these terms for legal, security or service changes. Updated terms will be posted here with a new effective date. If any provision is unenforceable, the remaining provisions continue. A failure to enforce a provision is not a waiver. You may not transfer your rights without our written permission; we may transfer these terms as part of a business reorganisation or service transfer.</p>'),
    section('16. Contact', `<p><strong>${COMPANY_NAME}</strong><br>Ahmedabad, Gujarat, India<br>Email: <a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a></p>`)
  ].join('')
});

const accountDeletion = () => layout({
  title: 'Account & Data Deletion',
  description: `How an authorised ${APP_NAME} user can request deletion of an account and associated personal data.`,
  current: 'deletion',
  content: [
    section('Request deletion', `<div class="callout"><p><strong>Email <a href="mailto:${SUPPORT_EMAIL}?subject=ServiceBridge%20Account%20Deletion%20Request">${SUPPORT_EMAIL}</a></strong></p><p>Use the subject “ServiceBridge Account Deletion Request”. Send the request from the email address associated with the account where possible.</p></div><p>Include your name, registered mobile number or email, organisation name, role (administrator or engineer), and whether you are requesting account deletion, deletion of specific data, or both. Do not send your password.</p>`),
    section('Verification and processing', list([
      'We will verify identity and authority before acting to prevent unauthorised deletion.',
      'If the account is controlled by an employer or subscribing organisation, we may coordinate with its authorised administrator.',
      'After verification, we will delete or anonymise eligible account and personal data within the period required by applicable law and confirm completion.',
      'Account access may be disabled while the request is processed.'
    ])),
    section('Data that may be retained', '<p>We may retain limited information where necessary for tax, accounting, payment, fraud prevention, security, legal claims, contractual service history or other legal obligations. Records may be de-identified where deletion would compromise legitimate business records. Residual backup copies are removed on the normal secure backup lifecycle.</p>'),
    section('Questions', `<p>For details about collection, use, sharing and retention, read our <a href="/privacy-policy">Privacy Policy</a>. Questions may be sent to <a href="mailto:${SUPPORT_EMAIL}">${SUPPORT_EMAIL}</a>.</p>`)
  ].join('')
});

module.exports = { privacyPolicy, termsAndConditions, accountDeletion };
