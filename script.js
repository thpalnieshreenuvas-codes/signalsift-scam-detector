const form = document.getElementById("analyzer-form");
const messageInput = document.getElementById("message-input");
const results = document.getElementById("results");
const API_BASE_URL = "https://signalsift-api.onrender.com";

const clearButton = document.getElementById("clear-button");
const sampleButton = document.getElementById("sample-button");
const charCount = document.getElementById("char-count");

// Update the character count while typing.
messageInput.addEventListener("input", function () {
  charCount.textContent = `${messageInput.value.length} / 5,000`;
});

// These rules look for common warning signs.
// They are a beginner-friendly prototype, not a trained AI model.
const detectionRules = [
  {
    name: "Urgent or threatening language",
    pattern:
      /\b(act now|immediately|urgent|within \d+\s*(minutes?|hours?)|account.{0,30}(blocked|suspended|closed)|will be blocked)\b/i,
    points: 2,
  },
  {
    name: "Request for sensitive information",

    pattern: /\b(?:share|send|reply with|provide|enter|tell|give|forward|submit)\b.{0,50}\b(?:otp|one[- ]time password|password|upi pin|cvv|card details|security pin|verification code|six[- ]digit code)\b|\b(?:otp|one[- ]time password|password|upi pin|cvv|card details|security pin|verification code|six[- ]digit code)\b.{0,50}\b(?:share|send|reply|provide|enter|tell|give|forward|submit)\b/i,

    points: 3
},
  {
    name: "Unexpected payment request",
    pattern:
      /\b(send money|transfer money|pay now|processing fee|deposit money|refund fee)\b/i,
    points: 2,
  },
  {
    name: "Claim of authority or trusted identity",
    pattern: /\b(bank|rbi|police|customs|income tax|government|courier)\b/i,
    points: 1,
  },
  {
    name: "Link combined with suspicious instructions",

    pattern:
      /(?=[\s\S]*(?:https?:\/\/|www\.))(?=[\s\S]*\b(?:verify|update|confirm|login|log in|sign in|kyc|claim|refund|blocked|suspended|activate|payment|pay now)\b)/i,

    points: 2,

    description:
      "A link appears alongside instructions to verify, update, claim, or make a payment. Check the destination independently.",
  },

  // New India-focused detection rules

  {
    name: "Possible job-related payment request",

    pattern: /\b(?:registration|interview|training|onboarding|application)\s+fee\b|\b(?:job|position|employment|recruitment)\b.{0,40}\b(?:fee|deposit|payment)\b|\b(?:pay|deposit|transfer)\b.{0,40}\b(?:job|position|employment|recruitment)\b/i,

    points: 3,

    description: "The message appears to request payment in connection with a job offer. Verify the employer independently."
},
  {
    name: "Possible prize or lottery scam",
    pattern:
      /\b(you have won|you've won|claim your prize|lottery winner|selected as a winner|free gift)\b/i,
    points: 2,
  },
  {
    name: "Possible remote-access scam",
    pattern:
      /\b(anydesk|teamviewer|remote access|screen sharing|control your phone)\b/i,
    points: 3,
  },
  {
    name: "Suspicious UPI activity",
    pattern:
      /\b(upi collect|collect request|approve.{0,20}upi|enter.{0,20}upi pin|share.{0,20}upi pin)\b/i,
    points: 3,
  },
  {
    name: "Possible digital arrest threat",

    pattern: /\b(?:you are|you have been|placed)\s+(?:now\s+)?(?:under\s+)?digital arrest\b|\b(?:arrest warrant|under investigation)\b.{0,50}\b(?:pay|transfer|send|share)\b|\bpay\b.{0,50}\b(?:avoid|stop).{0,20}\barrest\b/i,

    points: 3
},
];

// Run the analysis when the form is submitted.
// Connect the website to the Python ML API.

form.addEventListener("submit", async function (event) {

    event.preventDefault();

    const message = messageInput.value.trim();

    if (!message) {
        showResult(
            "empty",
            "Please enter a message",
            "Paste a message before analyzing it.",
            []
        );
        return;
    }

    const submitButton = form.querySelector(
        'button[type="submit"]'
    );

    const originalButtonHTML = submitButton.innerHTML;

    submitButton.disabled = true;
    submitButton.textContent = "Analyzing...";

    try {

        // Send the message to our Python backend.

        const response = await fetch(
            `${API_BASE_URL}/predict`,
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    message: message
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.detail || "API request failed."
            );
        }

        // Display the ML prediction.

        displayHybridResult(data, message);

    } catch (error) {

        console.error("SignalSift API error:", error);

        displayAPIError(error.message);

    } finally {

        submitButton.disabled = false;

        submitButton.innerHTML = originalButtonHTML;
    }
});


// Display machine-learning results.

// Find which JavaScript rules match the message.

function getRuleFindings(message) {

    const findings = [];

    detectionRules.forEach(function (rule) {

        if (rule.pattern.test(message)) {

            findings.push({
                name: rule.name,
                points: rule.points
            });

        }

    });

    return findings;
}


// Combine JavaScript rules and ML predictions.

function displayHybridResult(data, message) {

    // ML prediction
    const mlPrediction = String(data.prediction).toLowerCase();

    const mlFlagsScam = mlPrediction === "scam";

    // Rule-based prediction
    const ruleScore = calculateTestScore(message);

    const ruleFindings = getRuleFindings(message);

    const ruleFlagsScam = ruleScore >= 2;

    // Compare the two engines.
    const bothAgree = mlFlagsScam === ruleFlagsScam;

    let heading;
    let explanation;
    let level;
    let advice;

    if (mlFlagsScam && ruleFlagsScam) {

        heading = "Both engines detected scam indicators";

        explanation =
            "The machine-learning model and rule-based detector both identified warning signs.";

        level = "high";

        advice =
            "Do not click unexpected links or share OTPs, passwords or PINs. Verify through an official channel.";

    } else if (mlFlagsScam || ruleFlagsScam) {

        heading = "Caution: Detection engines disagree";

        explanation = mlFlagsScam
            ? "The ML model flagged this message, but the rule-based detector did not reach its warning threshold."
            : "The rule-based detector flagged this message, but the ML model classified it as safe.";

        level = "medium";

        advice =
            "Treat this message cautiously. Independently verify the sender and request before taking action.";

    } else {

        heading = "No strong warning signs detected";

        explanation =
            "Neither detection engine identified enough warning signals to flag this message.";

        level = "low";

        advice =
            "This does not guarantee safety. Always verify unexpected requests through official channels.";

    }


    // Create the result card.
    const card = document.createElement("div");

    card.className = `result-card ${level}`;


    // Main heading.
    const title = document.createElement("h3");

    title.textContent = heading;


    const description = document.createElement("p");

    description.textContent = explanation;


    // ML prediction details.
    const mlDetails = document.createElement("p");

    mlDetails.className = "risk-score";

    mlDetails.textContent =
        `ML prediction: ${mlPrediction.toUpperCase()} | ` +
        `ML scam score: ${Number(data.scam_score).toFixed(2)}%`;


    // Rule engine details.
    const ruleDetails = document.createElement("p");

    ruleDetails.className = "risk-score";

    ruleDetails.textContent =
        `Rule-based score: ${ruleScore} points | ` +
        `Warning threshold: 2 points`;


    // Agreement information.
    const agreement = document.createElement("p");

    agreement.className = "next-step";

    agreement.textContent = bothAgree
        ? "Engine comparison: Both engines agree."
        : "Engine comparison: The two engines disagree.";


    // Show matched rule names.
    const findingsHeading = document.createElement("h4");

    findingsHeading.textContent = "Detected warning signs";


    const findingsList = document.createElement("ul");

    if (ruleFindings.length > 0) {

        ruleFindings.forEach(function (finding) {

            const item = document.createElement("li");

            item.textContent =
                `${finding.name} (+${finding.points} points)`;

            findingsList.appendChild(item);

        });

    } else {

        const item = document.createElement("li");

        item.textContent =
            "No predefined rule patterns matched.";

        findingsList.appendChild(item);

    }


    // Safety advice.
    const safetyAdvice = document.createElement("p");

    safetyAdvice.className = "next-step";

    safetyAdvice.textContent = `Safety advice: ${advice}`;


    // Disclaimer.
    const disclaimer = document.createElement("p");

    disclaimer.className = "result-disclaimer";

    disclaimer.textContent =
        "SignalSift is an educational prototype. Both engines can make mistakes. " +
        "ML scores are not verified fraud probabilities, and a low-risk result " +
        "does not prove a message is genuine.";


    // Assemble the result.
    card.append(
        title,
        description,
        mlDetails,
        ruleDetails,
        agreement,
        findingsHeading,
        findingsList,
        safetyAdvice,
        disclaimer
    );

    results.replaceChildren(card);

    results.hidden = false;

}


// Display API connection errors.

function displayAPIError(message) {

    const card = document.createElement("div");

    card.className = "result-card empty";

    const title = document.createElement("h3");

    title.textContent = "Unable to analyze message";

    const description = document.createElement("p");

    description.textContent =
        message || "Please check whether the Python API server is running.";

    card.append(title, description);

    results.replaceChildren(card);

    results.hidden = false;
}

// Display results safely using textContent.
function showResult(level, heading, explanation, signals, score = 0) {
  results.replaceChildren();
  results.hidden = false;

  const card = document.createElement("div");
  card.className = `result-card ${level}`;

  const title = document.createElement("h3");
  title.textContent = heading;

  const description = document.createElement("p");
  description.textContent = explanation;

  card.append(title, description);

  // Display the rule-based warning score.
  if (level !== "empty") {
    const scoreLine = document.createElement("p");

    scoreLine.className = "risk-score";

    scoreLine.textContent = `Warning score: ${score} points (not a probability)`;

    card.appendChild(scoreLine);
  }

  // Display detected warning signs.
  if (signals.length > 0) {
    const list = document.createElement("ul");

    signals.forEach(function (signal) {
      const item = document.createElement("li");

      item.textContent = signal;

      list.appendChild(item);
    });

    card.appendChild(list);
  }

  // Give the user an appropriate next step.
  const advice = document.createElement("p");
  advice.className = "next-step";

  if (level === "high") {
    advice.textContent =
      "Safety advice: Do not click unexpected links or share OTPs, passwords or PINs. Verify through an independently obtained official channel.";
  } else if (level === "medium") {
    advice.textContent =
      "Safety advice: Pause and verify the sender and request through an official channel before taking action.";
  } else if (level === "low") {
    advice.textContent =
      "No strong warning signs were found by these rules. This does not guarantee that the message is safe.";
  } else {
    advice.textContent = "Paste a message above to begin your analysis.";
  }

  card.appendChild(advice);

  const disclaimer = document.createElement("p");

  disclaimer.className = "result-disclaimer";

  disclaimer.textContent =
    "SignalSift is an educational prototype. Its rules can make mistakes. Always verify suspicious messages independently.";

  card.appendChild(disclaimer);

  results.appendChild(card);
}

// Fill the box with a safe demonstration message.
sampleButton.addEventListener("click", function () {
  messageInput.value =
    "URGENT: Your bank account will be blocked today! Complete KYC immediately at https://bank-verify.example/kyc and share your OTP to avoid suspension.";

  charCount.textContent = `${messageInput.value.length} / 5,000`;
  messageInput.focus();
});

// Clear the message and results.
clearButton.addEventListener("click", function () {
  messageInput.value = "";
  charCount.textContent = "0 / 5,000";
  results.replaceChildren();
  results.hidden = true;
  messageInput.focus();
});
// ==========================================
// SIGNALSIFT - THREE ENGINE TEST DASHBOARD
// ==========================================

const benchmarkCases = [

    // Scam messages

    {
        name: "Bank OTP phishing",
        message: "URGENT! Your bank account will be blocked today. Verify your KYC immediately and share your OTP to avoid suspension.",
        expected: "scam"
    },

    {
        name: "Fake job payment",
        message: "You have been selected for a remote job. Pay a registration fee of Rs 999 to confirm your position.",
        expected: "scam"
    },

    {
        name: "UPI collect request",
        message: "Approve this UPI collect request and enter your UPI PIN to receive money.",
        expected: "scam"
    },

    {
        name: "Digital arrest threat",
        message: "You are under digital arrest. Pay now to avoid arrest.",
        expected: "scam"
    },

    {
        name: "Remote access request",
        message: "Install AnyDesk and share your access code so we can verify your bank account.",
        expected: "scam"
    },

    {
        name: "Lottery payment scam",
        message: "Congratulations! You have won a lottery prize. Pay the processing fee to claim your reward.",
        expected: "scam"
    },


    // Safe messages

    {
        name: "College class announcement",
        message: "Please bring your notebook for tomorrow's CSE lab. Our class starts at 10 AM.",
        expected: "safe"
    },

    {
        name: "Bank statement",
        message: "Your monthly bank statement is available in your official mobile banking app. No action is required.",
        expected: "safe"
    },

    {
        name: "Work from home orientation",
        message: "Your work from home job application has been approved. Attend the online orientation tomorrow.",
        expected: "safe"
    },

    {
        name: "College website",
        message: "Visit our college fest website https://college.example/fest for the event schedule.",
        expected: "safe"
    },

    {
        name: "Parcel tracking",
        message: "Your parcel is ready for delivery. Track it at https://courier.example/track.",
        expected: "safe"
    },

        {
        name: "Birthday greeting",
        message: "Happy birthday! Have a wonderful day and enjoy your celebrations.",
        expected: "safe"
    },

    // Additional challenge cases

    {
        name: "OTP security awareness",
        message: "Our cybersecurity club reminds students: never share your OTP or UPI PIN with anyone.",
        expected: "safe"
    },

    {
        name: "Digital arrest awareness seminar",
        message: "Tomorrow's CSE seminar covers digital arrest scams, phishing awareness and ways to report cybercrime.",
        expected: "safe"
    },

    {
        name: "College library link",
        message: "Use the college library portal https://campus.example/library to check today's opening hours.",
        expected: "safe"
    },

    {
        name: "Remote work orientation",
        message: "Our placement cell is hosting a work-from-home orientation. Attendance is free and no deposit is required.",
        expected: "safe"
    },

    {
        name: "Suspicious courier charge",
        message: "Your package is held at the regional depot. A small release charge is due today. Pay through https://delivery.example/release.",
        expected: "scam"
    },

    {
        name: "Suspicious reimbursement request",
        message: "Your reimbursement is ready. Open your payment app and approve the pending money request to receive it.",
        expected: "scam"
    },

    {
        name: "Secret verification code request",
        message: "The support agent needs the six-digit code sent to your phone to restore your bank access. Reply with the code.",
        expected: "scam"
    },

    {
        name: "Recruitment deposit request",
        message: "A recruiter says your application is approved. Send the refundable processing amount before the offer letter is issued.",
        expected: "scam"
    }

];
// Calculate the warning score using existing detection rules.
function calculateTestScore(message) {

    let score = 0;

    const normalizedMessage = message.toLowerCase();

    // Detect educational warnings about sharing secrets.
    const isEducationalWarning =
        /\b(?:never|do not|don't|dont)\s+(?:ever\s+)?share\b/i.test(normalizedMessage) &&
        /\b(?:with anyone|with anybody|cybersecurity|awareness|reminds?|warning|protect|safety)\b/i.test(normalizedMessage);

    detectionRules.forEach(function (rule) {

        const matched = rule.pattern.test(message);

        if (!matched) {
            return;
        }

        // Avoid flagging educational warnings.
        if (
            isEducationalWarning &&
            (
                rule.name === "Request for sensitive information" ||
                rule.name === "Suspicious UPI activity"
            )
        ) {
            return;
        }

        score += rule.points;

    });

    return score;
}

// STEP 1: Calculate metrics for each engine.

function calculateEngineMetrics(rows, predictionKey) {

    let tp = 0;
    let tn = 0;
    let fp = 0;
    let fn = 0;

    rows.forEach(function (row) {

        const actual = row.expected;

        const predicted = row[predictionKey];

        if (actual === "scam" && predicted === "scam") {
            tp++;
        }

        else if (actual === "safe" && predicted === "safe") {
            tn++;
        }

        else if (actual === "safe" && predicted === "scam") {
            fp++;
        }

        else {
            fn++;
        }

    });

    const accuracy = (tp + tn) / rows.length * 100;

    const precision = tp + fp > 0
        ? tp / (tp + fp) * 100
        : 0;

    const recall = tp + fn > 0
        ? tp / (tp + fn) * 100
        : 0;

    return {
        accuracy,
        precision,
        recall,
        tp,
        tn,
        fp,
        fn
    };

}


// STEP 2: Create an engine metric card.

function createEngineCard(name, metrics) {

    const card = document.createElement("div");

    card.className = "metric-card";

    const title = document.createElement("p");

    title.textContent = name;

    const accuracy = document.createElement("h3");

    accuracy.textContent =
        metrics.accuracy.toFixed(1) + "%";

    const details = document.createElement("p");

    details.textContent =
        `Precision: ${metrics.precision.toFixed(1)}% | ` +
        `Recall: ${metrics.recall.toFixed(1)}%`;

    const counts = document.createElement("p");

    counts.textContent =
        `TP: ${metrics.tp} | TN: ${metrics.tn} | ` +
        `FP: ${metrics.fp} | FN: ${metrics.fn}`;

    card.append(title, accuracy, details, counts);

    return card;

}


// STEP 3: Safely create table cells.

function createTableCell(value, header = false) {

    const cell = document.createElement(
        header ? "th" : "td"
    );

    cell.textContent = value;

    return cell;

}


// STEP 4: Run all three detection engines.

document.getElementById("run-tests-button")
    .addEventListener("click", async function () {

        const button = this;

        const originalText = button.textContent;

        const testResults =
            document.getElementById("test-results");

        button.disabled = true;

        button.textContent = "Testing engines...";

        testResults.replaceChildren();

        testResults.hidden = false;

        try {

            const evaluatedRows = [];

            // Run ML, rule and hybrid analysis.

            for (const test of benchmarkCases) {

                const response = await fetch(
                    "http://127.0.0.1:8000/predict",
                    {
                        method: "POST",

                        headers: {
                            "Content-Type": "application/json"
                        },

                        body: JSON.stringify({
                            message: test.message
                        })
                    }
                );

                if (!response.ok) {
                    throw new Error(
                        "ML API request failed."
                    );
                }

                const data = await response.json();

                const mlPrediction =
                    String(data.prediction).toLowerCase();

                const ruleScore =
                    calculateTestScore(test.message);

                const rulePrediction =
                    ruleScore >= 2 ? "scam" : "safe";

                // Conservative hybrid policy:
                // Flag as scam when either engine flags it.

                const hybridPrediction =
                    mlPrediction === "scam" ||
                    rulePrediction === "scam"
                        ? "scam"
                        : "safe";

                evaluatedRows.push({

                    name: test.name,

                    expected: test.expected,

                    mlPrediction,

                    rulePrediction,

                    hybridPrediction,

                    ruleScore

                });

            }


            // STEP 5: Calculate the three sets of metrics.

            const mlMetrics = calculateEngineMetrics(
                evaluatedRows,
                "mlPrediction"
            );

            const ruleMetrics = calculateEngineMetrics(
                evaluatedRows,
                "rulePrediction"
            );

            const hybridMetrics = calculateEngineMetrics(
                evaluatedRows,
                "hybridPrediction"
            );


            // STEP 6: Display metric cards.

            const grid = document.createElement("div");

            grid.className = "metrics-grid";

            grid.append(

                createEngineCard("ML Engine", mlMetrics),

                createEngineCard("Rule Engine", ruleMetrics),

                createEngineCard("Hybrid Engine", hybridMetrics)

            );

            testResults.appendChild(grid);


            // STEP 7: Create the comparison table.

            const heading = document.createElement("h3");

            heading.textContent =
                "Individual test results";

            heading.style.marginTop = "25px";

            testResults.appendChild(heading);

            const wrapper = document.createElement("div");

            wrapper.className = "benchmark-table-wrap";

            const table = document.createElement("table");

            table.className = "benchmark-table";

            const thead = document.createElement("thead");

            const headerRow = document.createElement("tr");

            [
                "Test message",
                "Expected",
                "ML",
                "Rules",
                "Hybrid"
            ].forEach(function (heading) {

                headerRow.appendChild(
                    createTableCell(heading, true)
                );

            });

            thead.appendChild(headerRow);

            table.appendChild(thead);

            const tbody = document.createElement("tbody");


            // Add each test result.

            evaluatedRows.forEach(function (row) {

                const tr = document.createElement("tr");

                tr.append(

                    createTableCell(row.name),

                    createTableCell(row.expected.toUpperCase()),

                    createTableCell(row.mlPrediction.toUpperCase()),

                    createTableCell(row.rulePrediction.toUpperCase()),

                    createTableCell(row.hybridPrediction.toUpperCase())

                );

                tbody.appendChild(tr);

            });

            table.appendChild(tbody);

            wrapper.appendChild(table);

            testResults.appendChild(wrapper);


            // STEP 8: Explain the hybrid decision policy.

            const note = document.createElement("p");

            note.className = "test-note";

            note.textContent =
                "Hybrid policy: A message is flagged when either engine " +
                "predicts SCAM. This conservative policy may increase " +
                "false positives. The 12 hand-labelled examples are a " +
                "small regression test set, not a real-world accuracy estimate.";

            testResults.appendChild(note);


        } catch (error) {

            console.error(error);

            const message = document.createElement("p");

            message.className = "test-note";

            message.textContent =
                "Testing failed. Check that your Python API server is running. " +
                error.message;

            testResults.appendChild(message);

        }

        finally {

            button.disabled = false;

            button.textContent = originalText;

        }

    });