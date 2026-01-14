// ----------------- ALERT TEMPLATES -----------------
const templates = {
  "Round Amounts": ({entity, transfersText, dateRange}) => 
`Alert for ${entity} triggered against the Round Amount alert rule and consists of ${transfersText}.

-narativa-

Review of the transactions over the past 90 days (${dateRange}) indicates that the activity includes varied, reasonable transfers. The round dollar transactions are consistent with the client’s usual invoice and billing practices and appear to reflect standard payments.
The overall transaction pattern is consistent with the customer’s usual activity and stated purpose at account opening. No ML/TF concerns were identified during this review.
Therefore, this alert can be closed with no further investigation warranted.
`,

  "Transfers TO High-Risk Jurisdictions": ({entity, transfersText, dateRange}) =>
`Alert for ${entity} was triggered against the Transfers to High-Risk Jurisdictions alert rule and consists of ${transfersText}.

-narativa-

A review of transactions over the past 90 days (${dateRange}) was conducted. The activity is consistent with the customer’s disclosed operations and expected behavior based on KYC. No indicators of layering, structuring, or ML/TF risk were observed.

Given the customer’s legitimate presence in the jurisdiction and the routine nature of the transfers, this alert is considered a false positive and can be closed with no further review necessary.
`,

  "Transfers FROM High-Risk Jurisdictions": ({entity, transfersText, dateRange}) =>
`Alert for ${entity} was triggered against the Transfers from High-Risk Jurisdictions alert rule and consists of ${transfersText}.

-narativa-

A review of transactions over the past 90 days (${dateRange}) was conducted, and the activity was found to be in line with expected behavior. No indicators of layering, structuring, or other ML/TF risks were identified during the review. Given the customer’s legitimate activity and the routine nature of the transfers, this alert is considered a false positive and can be closed with no further review necessary.
`,

  "Many-to-One / One-to-Many": ({entity, transfersText, dateRange}) =>
`Alert for ${entity} was triggered against the Many-to-One / One-to-Many alert rule and consists of ${transfersText}.

-narativa-

Review of the activity for the past 90 days (${dateRange}) shows that the transactions consist of payments between business partners, consistent with the client’s stated line of business in its industry. The payments reviewed are in line with expected amounts and frequency, and no structuring indicators or unusual patterns were identified.

Given that the client's business model supports this type of inflow activity and there are no additional red flags noted, this alert appears to be a false positive. Therefore, no further review is required.
`,

  "Behaviour exception": ({entity, transfersText, dateRange}) =>
`The alert consisted of ${transfersText}. 

-narativa-

The activity for the past 90 days (${dateRange}) was reviewed and it did not yield any unusual findings or patterns of unusual activity. 
No ML/TF risks were noted under the current scope of review.

Overall review is not indicative of unusual patterns and does not appear to rise to the level of escalation, therefore, this alert can be closed with no further review necessary.
This case is recommended to be cleared.
`,

  "Excessive Incoming Cash": ({entity, transfersText, dateRange}) =>
`Alert for ${entity} triggered against the Excessive Incoming Cash alert rule and consists of ${transfersText}.

-narativa-

Review of the transactions over the past 90 days (${dateRange}) indicates that the activity includes varied, reasonable transfers. The Excessive Incoming Cash transactions are consistent with the client’s usual practices and appear to reflect standard payments.   
The overall transaction pattern is consistent with the customer’s usual activity and stated purpose at account opening. No ML/TF concerns were identified during this review.
Therefore, this alert can be closed with no further investigation warranted.
`,

  "Excessive Outgoing Cash": ({entity, transfersText, dateRange}) =>
`Alert for ${entity} triggered against the Excessive Outgoing Cash alert rule and consists of ${transfersText}.

-narativa-

Review of the transactions over the past 90 days (${dateRange}) indicates that the activity includes varied, reasonable transfers. The Excessive Outgoing Cash transactions are consistent with the client’s usual practices and appear to reflect standard payments.   
The overall transaction pattern is consistent with the customer’s usual activity and stated purpose at account opening. No ML/TF concerns were identified during this review.
Therefore, this alert can be closed with no further investigation warranted.
`
};

// ----------------- DATE RANGE -----------------
function get90DayRange() {
  const today = new Date();
  const start = new Date(today);
  start.setDate(start.getDate() - 90);
  return `${start.toLocaleString('default', {month:'long'})} ${start.getDate()} ${start.getFullYear()}–${today.toLocaleString('default', {month:'long'})} ${today.getDate()} ${today.getFullYear()}`;
}

// ----------------- PARSE ECS OUTPUT -----------------
function parseECS(ecsText) {
  const transferTypes = [
    "Wires In", "Wires Out",
    "ACH In", "ACH Out",
    "Internal Transfers In", "Internal Transfers Out",
    "Cash In", "Cash Out",
    "Checks Deposited"
  ];

  const transfersSummary = [];

  transferTypes.forEach(type => {
    const regex = new RegExp(`${type}.*?consisted of\\s*(\\d+) transaction\\(s\\).*?total of \\$([\\d,]+\\.\\d{2})`, "i");
    const match = ecsText.match(regex);
    if (match) {
      transfersSummary.push(`${match[1]} ${type.toLowerCase()} totaling $${match[2]}`);
    }
  });

  return transfersSummary.join(', ');
}

// ----------------- EXTRACT NAMES -----------------
function extractNames(ecsText, alertedEntity) {
  const nameRegex = /-\s([A-Z0-9 .,&'-]+)\s\(/g;
  const names = [alertedEntity];
  let match;
  while ((match = nameRegex.exec(ecsText)) !== null) {
    if (!names.includes(match[1])) names.push(match[1]);
  }
  return names.join('\n');
}

// ----------------- DOM ELEMENTS -----------------
const step1 = document.getElementById('step1');
const step2 = document.getElementById('step2');
const step3 = document.getElementById('step3');
const next1 = document.getElementById('next1');
const generate = document.getElementById('generate');
const reset = document.getElementById('reset');

// ----------------- GLOBAL VARIABLES -----------------
let entityName = '';
let alertType = '';

// ----------------- CREATE TOAST CONTAINER -----------------
let toastContainer = document.createElement('div');
toastContainer.className = 'toast-container';
document.body.appendChild(toastContainer);

// ----------------- SHOW TOAST -----------------
function showToast(message) {
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerText = message;
  toastContainer.appendChild(toast);

  // Animate in
  setTimeout(() => toast.classList.add('show'), 50);

  // Remove after 4 seconds
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toastContainer.removeChild(toast), 300);
  }, 4000);
}

// ----------------- EVENT LISTENERS -----------------
next1.onclick = () => {
  const entityInput = document.getElementById('entity').value.trim();
  const alertSelect = document.getElementById('alertType').value;

  if (!entityInput && !alertSelect) return showToast("⚠️ Please enter entity and select alert type");
  if (!entityInput) return showToast("⚠️ Please enter the entity name");
  if (!alertSelect) return showToast("⚠️ Please select an alert type");

  entityName = entityInput;
  alertType = alertSelect;

  step1.style.display = 'none';
  step2.style.display = 'block';
};

generate.onclick = () => {
  const ecsText = document.getElementById('ecsOutput').value.trim();
  if (!ecsText) return showToast("⚠️ Please paste the ECS output");

  const transfersText = parseECS(ecsText);
  if (!transfersText) return showToast("⚠️ No transfers detected. Check ECS format.");

  const dateRange = get90DayRange();
  const narrative = templates[alertType]({entity: entityName, transfersText, dateRange});
  const namesList = extractNames(ecsText, entityName);

  document.getElementById('narrativeOutput').value = narrative;
  document.getElementById('namesListOutput').value = namesList;

  step2.style.display = 'none';
  step3.style.display = 'block';

  showToast("✅ Narrative generated successfully!");
};

reset.onclick = () => {
  step3.style.display = 'none';
  step1.style.display = 'block';
  document.getElementById('entity').value = '';
  document.getElementById('alertType').value = '';
  document.getElementById('ecsOutput').value = '';
};
