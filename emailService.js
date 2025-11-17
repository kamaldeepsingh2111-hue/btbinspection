// Replit Mail Service for BTB Inspection App
// Adapted from replitmail integration blueprint for JavaScript ES modules

function getAuthToken() {
  const xReplitToken = process.env.REPL_IDENTITY
    ? "repl " + process.env.REPL_IDENTITY
    : process.env.WEB_REPL_RENEWAL
      ? "depl " + process.env.WEB_REPL_RENEWAL
      : null;

  if (!xReplitToken) {
    throw new Error(
      "No authentication token found. Please set REPL_IDENTITY or ensure you're running in Replit environment."
    );
  }

  return xReplitToken;
}

export async function sendEmail(message) {
  const authToken = getAuthToken();

  const response = await fetch(
    "https://connectors.replit.com/api/v2/mailer/send",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X_REPLIT_TOKEN": authToken,
      },
      body: JSON.stringify({
        to: message.to,
        cc: message.cc,
        subject: message.subject,
        text: message.text,
        html: message.html,
        attachments: message.attachments,
      }),
    }
  );

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Failed to send email");
  }

  return await response.json();
}

export function formatInspectionEmail(inspection) {
  const { Date: inspectionDate, Location, Inspector, Email, Score_Environment, Score_Product, Score_Overall } = inspection;
  
  const subject = `BTB Inspection Report - ${Location} - ${inspectionDate}`;
  
  const textContent = `
BTB FRANCHISE INSPECTION REPORT
===============================

Location: ${Location}
Date: ${inspectionDate}
Inspector: ${Inspector}
Inspector Email: ${Email}

SCORES:
- Environment Score: ${Score_Environment}%
- Product Score: ${Score_Product}%
- Overall Score: ${Score_Overall}%

DETAILED ANSWERS:
${Object.entries(inspection.answers || {}).map(([questionId, answer]) => 
  `${questionId}: ${answer.value?.toUpperCase() || 'N/A'}${answer.note ? ` - ${answer.note}` : ''}`
).join('\n')}

Generated: ${new Date().toISOString()}
BTB Inspection System - Replit
`;

  const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; margin: 20px; }
    .header { background: #c8102e; color: white; padding: 15px; border-radius: 8px; }
    .scores { display: flex; gap: 20px; margin: 20px 0; }
    .score-box { padding: 15px; background: #f5f5f5; border-radius: 8px; flex: 1; }
    .score-value { font-size: 24px; font-weight: bold; color: #c8102e; }
    .answers { margin: 20px 0; }
    .answer { padding: 8px; margin: 5px 0; border-left: 3px solid #c8102e; background: #f9f9f9; }
    .footer { margin-top: 30px; font-size: 12px; color: #666; }
  </style>
</head>
<body>
  <div class="header">
    <h1>BTB Franchise Inspection Report</h1>
    <p><strong>${Location}</strong> - ${inspectionDate}</p>
  </div>
  
  <p><strong>Inspector:</strong> ${Inspector}<br>
  <strong>Contact:</strong> ${Email}</p>
  
  <div class="scores">
    <div class="score-box">
      <div>Environment Score</div>
      <div class="score-value">${Score_Environment}%</div>
    </div>
    <div class="score-box">
      <div>Product Score</div>
      <div class="score-value">${Score_Product}%</div>
    </div>
    <div class="score-box">
      <div>Overall Score</div>
      <div class="score-value">${Score_Overall}%</div>
    </div>
  </div>
  
  <div class="answers">
    <h3>Detailed Inspection Results</h3>
    ${Object.entries(inspection.answers || {}).map(([questionId, answer]) => 
      `<div class="answer">
        <strong>${questionId}:</strong> ${answer.value?.toUpperCase() || 'N/A'}
        ${answer.note ? `<br><em>${answer.note}</em>` : ''}
      </div>`
    ).join('')}
  </div>
  
  <div class="footer">
    Generated: ${new Date().toLocaleString()}<br>
    BTB Inspection System - Between the Buns
  </div>
</body>
</html>
`;

  return {
    subject,
    text: textContent,
    html: htmlContent
  };
}