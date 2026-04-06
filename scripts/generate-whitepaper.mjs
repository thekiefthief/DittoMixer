import PDFDocument from "pdfkit";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outputPath = path.join(__dirname, "..", "client", "public", "dittotumbler-whitepaper.pdf");

const doc = new PDFDocument({
  size: "A4",
  margins: { top: 60, bottom: 60, left: 60, right: 60 },
  info: {
    Title: "DittoTumbler Protocol — Whitepaper v1.0",
    Author: "DittoTumbler",
    Subject: "Privacy-First Crypto Anonymizing Protocol",
  },
});

const stream = fs.createWriteStream(outputPath);
doc.pipe(stream);

const PAGE_WIDTH = 595.28;
const CONTENT_WIDTH = PAGE_WIDTH - 120;

const COLORS = {
  bg: "#0a0a0f",
  text: "#c8c8d0",
  heading: "#e8e8ef",
  accent: "#6d9e37",
  muted: "#808090",
  mono: "#a0a0b0",
};

function heading(text, size = 22) {
  doc.moveDown(1.5);
  doc.font("Helvetica-Bold").fontSize(size).fillColor(COLORS.heading).text(text);
  doc.moveDown(0.3);
  doc.strokeColor(COLORS.accent).lineWidth(1)
    .moveTo(doc.x, doc.y)
    .lineTo(doc.x + 80, doc.y)
    .stroke();
  doc.moveDown(0.8);
}

function subheading(text) {
  doc.moveDown(0.8);
  doc.font("Helvetica-Bold").fontSize(13).fillColor(COLORS.heading).text(text);
  doc.moveDown(0.4);
}

function para(text) {
  doc.font("Helvetica").fontSize(10.5).fillColor(COLORS.text).text(text, {
    lineGap: 4,
    width: CONTENT_WIDTH,
    align: "left",
  });
  doc.moveDown(0.5);
}

function mono(text) {
  doc.font("Courier").fontSize(9.5).fillColor(COLORS.mono).text(text, {
    lineGap: 3,
    width: CONTENT_WIDTH,
  });
  doc.moveDown(0.5);
}

function bullet(text) {
  doc.font("Helvetica").fontSize(10.5).fillColor(COLORS.text);
  doc.text(`  •  ${text}`, { lineGap: 3, width: CONTENT_WIDTH - 20 });
  doc.moveDown(0.2);
}

function addPageBg() {
  doc.save();
  doc.rect(0, 0, PAGE_WIDTH, 841.89).fill(COLORS.bg);
  doc.restore();
}

addPageBg();
doc.on("pageAdded", addPageBg);

doc.moveDown(6);
doc.font("Helvetica-Bold").fontSize(36).fillColor(COLORS.heading)
  .text("DittoTumbler", { align: "center" });
doc.moveDown(0.3);
doc.font("Helvetica").fontSize(14).fillColor(COLORS.accent)
  .text("Break the chain. Own your privacy.", { align: "center" });
doc.moveDown(2);
doc.font("Courier").fontSize(11).fillColor(COLORS.muted)
  .text("WHITEPAPER v1.0", { align: "center" });
doc.moveDown(0.5);
doc.font("Courier").fontSize(10).fillColor(COLORS.muted)
  .text("Privacy-First Crypto Anonymizing Protocol", { align: "center" });
doc.moveDown(4);
doc.font("Helvetica").fontSize(9).fillColor(COLORS.muted)
  .text("This document is provided for informational purposes only.", { align: "center" });
doc.text("No accounts. No KYC. No masters.", { align: "center" });

doc.addPage();
heading("0. Abstract", 24);
para(
  "Financial privacy is not a preference — it is a prerequisite for freedom. Every transaction broadcast to a public ledger is a confession. Every wallet address is a surveillance endpoint. The tools of chain analysis have turned the promise of decentralized money into an open book for corporations, states, and anyone willing to pay for the data."
);
para(
  "DittoTumbler exists because privacy should not require permission. We are a community-funded, zero-knowledge anonymizing protocol that severs the on-chain link between source and destination wallets. No accounts. No KYC. No logs. Just math, time, and liquidity."
);
para(
  "This whitepaper outlines the protocol's architecture, security model, economic incentives, and the principles that drive its design. If you believe that what you do with your money is your business — and no one else's — then you are already one of us."
);

doc.addPage();
heading("1. The Problem", 24);
para(
  "Bitcoin was supposed to be freedom money. Peer-to-peer. Censorship-resistant. Pseudonymous. The reality is different."
);
para(
  "Public blockchains are surveillance infrastructure. Every transaction is permanently inscribed on an immutable ledger visible to anyone with a block explorer. Pseudonymity is a paper mask: a single de-anonymization event — an exchange withdrawal, a merchant payment, a social media slip — and every transaction in a wallet's history becomes attributable."
);

subheading("The Surveillance Stack");
bullet("Chain analytics firms (Chainalysis, Elliptic, CipherTrace) sell transaction graph analysis to governments, banks, and corporations.");
bullet("Exchanges comply with ever-expanding KYC/AML regimes, creating honeypots of identity-linked wallet data.");
bullet("Governments use this data for mass financial surveillance under the banner of 'compliance.'");
bullet("Employers, landlords, insurers — anyone — can trace your financial life if they have a single address.");

para(
  "The narrative that 'if you have nothing to hide, you have nothing to fear' is the language of control. Privacy is not about hiding wrongdoing. It is about preserving autonomy. A journalist paying a source. A dissident donating to a cause. A worker keeping their savings from an abusive partner. These are not criminal acts — they are acts that require financial privacy to be possible."
);
para(
  "The problem is clear: public ledgers are incompatible with financial freedom unless privacy is restored at the protocol layer."
);

doc.addPage();
heading("2. The DittoTumbler Protocol", 24);
para(
  "DittoTumbler is a non-custodial, session-based anonymizing protocol. It breaks the deterministic link between deposit and withdrawal addresses using a combination of community-funded liquidity pools, multi-hop transfers, configurable time delays, and cross-chain swaps."
);

subheading("Core Mechanism");
para(
  "When a user initiates an anonymizing transaction, they deposit cryptocurrency to a unique, single-use deposit address. After a configurable delay period, funds from the community liquidity pool — not the user's original deposit — are distributed to up to five destination addresses. The user's deposit replenishes the pool. The result: the on-chain connection between sender and receiver is severed."
);

subheading("Session-Code Access");
para(
  "There are no accounts. No usernames, passwords, or emails. Each anonymizing transaction is assigned a unique session code — a cryptographic identifier that allows the user to check the status of their transaction. Session codes expire after completion and all associated data is purged within 72 hours."
);

subheading("Cross-Chain Anonymizing (BTC ↔ ETH)");
para(
  "Users can deposit in one currency and receive in another. A BTC deposit can result in ETH payouts (and vice versa), adding an additional layer of obfuscation. Cross-chain anonymizing leverages independent liquidity pools for each asset, making correlation analysis across chains computationally infeasible."
);

subheading("Multi-Destination Splitting");
para(
  "Funds can be split across up to five destination addresses with user-defined ratios. Each destination receives its payout from the pool independently and at different times, further breaking any pattern an observer could detect."
);

doc.addPage();
heading("3. Architecture & Security", 24);

subheading("Zero-Knowledge Design");
para(
  "DittoTumbler operates on a strict zero-knowledge principle: the system knows only what it needs to execute the current transaction, and retains nothing after completion."
);
bullet("No IP address logging.");
bullet("No browser fingerprinting.");
bullet("No user accounts or identity linkage.");
bullet("No transaction history beyond the active session.");

subheading("No-Logs Policy & 72-Hour Data Purge");
para(
  "All transaction metadata — deposit addresses, destination addresses, amounts, session codes — is automatically and irreversibly purged 72 hours after the transaction is created. This is not a policy choice but a technical enforcement: the data is deleted at the database level by automated processes. What does not exist cannot be subpoenaed."
);

subheading("Temporal Decorrelation");
para(
  "Users configure a time delay (measured in hours) between deposit confirmation and payout initiation. This delay breaks the temporal correlation that chain analysis tools rely on. A deposit at 14:00 with a 6-hour delay means payouts begin at 20:00 — anonymized into a pool of other transactions occurring across that window."
);

subheading("Multi-Hop Routing");
para(
  "Funds from the liquidity pool pass through multiple intermediary wallet addresses before reaching the destination. Each hop is an independent on-chain transaction with its own timing, making graph-based analysis exponentially more difficult."
);

mono("deposit → [pool] → hop_1 → hop_2 → ... → hop_n → destination");

subheading("Address Isolation");
para(
  "Every deposit address is generated uniquely per session and is never reused. Destination addresses are validated and each receives its payout from a different pool source address. No two transactions share infrastructure."
);

doc.addPage();
heading("4. Liquidity & Incentive Model", 24);
para(
  "DittoTumbler's anonymizing capability depends on deep liquidity pools. Without sufficient pool depth, anonymizing effectiveness is reduced. The protocol incentivizes liquidity provision through a transparent fee-sharing model."
);

subheading("Fee Structure");
mono("Anonymizing Fee: 2% of transaction amount");
mono("LP Share:       50% of fee (1%)");
mono("Operations:     50% of fee (1%)");
mono("Network Fees:   Passed through at cost");

subheading("How Liquidity Provision Works");
para(
  "Anyone can deposit BTC or ETH into the DittoTumbler liquidity pool. Depositors receive a session code to track their stake and accumulated rewards. There is no minimum lock-up period — funds can be withdrawn at any time along with earned rewards."
);

bullet("Rewards are distributed proportionally to each provider's share of the total pool.");
bullet("Rewards accrue with each completed anonymizing transaction.");
bullet("Providers can monitor their position and earnings via their session code.");
bullet("Withdrawal is instant and includes both principal and accumulated rewards.");

subheading("Pool Depth & Anonymizing Quality");
para(
  "Larger pools mean better privacy. When the pool contains significantly more funds than any single anonymizing transaction, the anonymity set grows proportionally. DittoTumbler displays live pool statistics so users can assess anonymizing quality before initiating a transaction."
);

subheading("Minimum Thresholds");
mono("BTC minimum:        0.001 BTC");
mono("ETH minimum:        0.01  ETH");
mono("BTC minimum stake:  0.001 BTC");
mono("ETH minimum stake:  0.01  ETH");

doc.addPage();
heading("5. Threat Model & Limitations", 24);
para(
  "Transparency builds trust. DittoTumbler is designed to protect against specific, well-defined threats. It is not magic, and users should understand both its strengths and limitations."
);

subheading("What DittoTumbler Protects Against");
bullet("On-chain transaction graph analysis linking source to destination wallets.");
bullet("Temporal correlation attacks (via configurable delays).");
bullet("Amount-based correlation (via multi-destination splitting and pool-based payouts).");
bullet("Passive blockchain surveillance by analytics firms.");
bullet("Address clustering heuristics used by chain analysis tools.");

subheading("What DittoTumbler Does NOT Protect Against");
bullet("Compromise of the user's own operational security (e.g., reusing addresses outside the protocol, broadcasting intentions publicly).");
bullet("Nation-state level adversaries with the ability to monitor all network traffic in real-time and correlate off-chain metadata.");
bullet("Bugs or vulnerabilities in the protocol implementation itself (we mitigate this through audits and open development, but perfection is not guaranteed).");
bullet("Targeted surveillance where an adversary has prior knowledge of both the source and destination addresses.");

subheading("Honest Assessment");
para(
  "No privacy tool provides absolute anonymity. DittoTumbler dramatically raises the cost and complexity of tracing transactions, but it operates within the constraints of public blockchains. Users who require maximum operational security should combine DittoTumbler with additional measures: Tor or VPN usage, avoiding address reuse, and maintaining strict separation between pseudonymous and real-world identities."
);

doc.addPage();
heading("6. The Ethos", 24);
para(
  "DittoTumbler is not a product. It is a response to a broken promise."
);
para(
  "Cryptocurrency was supposed to return financial sovereignty to individuals. Instead, public ledgers became the perfect surveillance tool — more comprehensive than any banking system, more permanent than any filing cabinet, more accessible than any government database."
);
para(
  "We reject the premise that financial privacy is suspicious. We reject the surveillance apparatus that treats every transaction as evidence. We reject the idea that compliance with invasive data collection is the price of participation in the financial system."
);
para(
  "Privacy is not optional. It is the foundation of autonomy, dignity, and freedom. Without it, every financial decision is made under observation — and observation changes behavior. A watched populace is a compliant populace."
);

doc.moveDown(0.5);
doc.font("Courier").fontSize(11).fillColor(COLORS.accent).text(
  "No gods. No masters. No chain analysis.",
  { align: "center" }
);
doc.moveDown(1);

para(
  "DittoTumbler will continue to operate as long as the community funds its liquidity pools and the protocol serves its users. We answer to no board, no shareholders, and no regulator. We answer to the principle that what you do with your money is your business."
);
para(
  "If you believe in financial privacy, use the protocol. Provide liquidity. Spread the word. The chain is only as strong as our willingness to break it."
);

doc.moveDown(2);
doc.font("Courier").fontSize(9).fillColor(COLORS.muted)
  .text("—", { align: "center" });
doc.moveDown(0.3);
doc.font("Courier").fontSize(9).fillColor(COLORS.muted)
  .text("DittoTumbler Protocol — Whitepaper v1.0", { align: "center" });
doc.moveDown(0.3);
doc.font("Courier").fontSize(9).fillColor(COLORS.muted)
  .text("https://dittotumbler.com", { align: "center" });

doc.end();

stream.on("finish", () => {
  console.log(`Whitepaper generated: ${outputPath}`);
  const stats = fs.statSync(outputPath);
  console.log(`File size: ${(stats.size / 1024).toFixed(1)} KB`);
});
