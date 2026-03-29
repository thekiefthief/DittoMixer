import { Layout } from "@/components/layout";
import { SEO } from "@/components/seo";

export default function PrivacyPage() {
  return (
    <Layout>
      <SEO
        title="Privacy Policy | CryptoShaker"
        description="CryptoShaker Privacy Policy. Learn how we protect your privacy and handle data on our cryptocurrency anonymizer platform."
        canonical="/privacy"
        keywords="crypto anonymizer privacy, cryptocurrency anonymizer privacy policy, CryptoShaker data protection"
      />
      <main className="pt-24 pb-16 px-4 sm:px-6">
        <article className="max-w-3xl mx-auto">
          <h1 className="text-3xl sm:text-4xl font-black uppercase tracking-tight mb-2">Privacy Policy</h1>
          <p className="text-sm text-muted-foreground font-medium mb-10">Last updated: March 29, 2026</p>

          <div className="space-y-8 text-sm leading-relaxed text-muted-foreground">
            <section>
              <h2 className="text-lg font-bold text-foreground uppercase tracking-wider mb-3">1. Our Commitment to Privacy</h2>
              <p>CryptoShaker is built with privacy as its core principle. We collect the absolute minimum data necessary to facilitate anonymizing transactions and operate the platform. We do not sell, share, or monetize any user data. Your financial privacy is not a feature — it is our foundation.</p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-foreground uppercase tracking-wider mb-3">2. Data We Collect</h2>
              <p>During the anonymizing process, we temporarily process:</p>
              <ul className="list-disc pl-5 mt-2 space-y-1">
                <li><strong className="text-foreground">Wallet addresses</strong> — Source and destination addresses required to execute the transaction</li>
                <li><strong className="text-foreground">Transaction amounts</strong> — The amount being anonymized, used for pool matching</li>
                <li><strong className="text-foreground">Transaction status</strong> — Order state tracking (pending, processing, completed)</li>
              </ul>
              <p className="mt-3">We do <strong className="text-foreground">not</strong> collect:</p>
              <ul className="list-disc pl-5 mt-2 space-y-1">
                <li>Names, email addresses, or personal identification</li>
                <li>IP addresses or geolocation data</li>
                <li>Browser fingerprints or device identifiers</li>
                <li>Browsing history or referral sources</li>
                <li>Cookies for tracking or analytics</li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-bold text-foreground uppercase tracking-wider mb-3">3. 72-Hour Data Purge</h2>
              <p>All transaction data is <strong className="text-foreground">automatically and permanently deleted</strong> 72 hours after creation. This includes order details, wallet addresses, amounts, and all associated metadata. Once purged, this data cannot be recovered by anyone — including CryptoShaker operators. This policy is enforced programmatically and cannot be overridden.</p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-foreground uppercase tracking-wider mb-3">4. No Account Required</h2>
              <p>CryptoShaker does not require account registration. You can use the Service by connecting a Web3 wallet or by providing destination addresses directly. No signup, no email, no KYC. We cannot identify you and we do not want to.</p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-foreground uppercase tracking-wider mb-3">5. Non-Custodial Architecture</h2>
              <p>CryptoShaker is non-custodial. At no point do we hold, control, or have custody of your cryptocurrency. Funds flow through smart contracts and community liquidity pools. We cannot freeze, seize, or redirect your assets.</p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-foreground uppercase tracking-wider mb-3">6. Liquidity Pool Data</h2>
              <p>If you participate in liquidity pools, we store staking records (wallet address, amount staked, rewards earned) for the duration of your active stake. This data is necessary to calculate and distribute yields. Upon withdrawal, staking records follow the same 72-hour purge schedule.</p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-foreground uppercase tracking-wider mb-3">7. Blockchain Data</h2>
              <p>Cryptocurrency transactions are recorded on public blockchains. While CryptoShaker purges all internal records, on-chain transaction data is permanent and publicly accessible. The anonymizing process is designed to break the on-chain link between source and destination addresses.</p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-foreground uppercase tracking-wider mb-3">8. Third-Party Services</h2>
              <p>CryptoShaker may integrate with third-party wallet providers (e.g., MetaMask, WalletConnect, Phantom) for transaction signing. These providers have their own privacy policies. We do not share any data with these providers beyond what is required for transaction execution.</p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-foreground uppercase tracking-wider mb-3">9. Security Measures</h2>
              <p>We employ industry-standard security practices including:</p>
              <ul className="list-disc pl-5 mt-2 space-y-1">
                <li>End-to-end encryption for all data in transit</li>
                <li>Encrypted storage for temporary transaction data</li>
                <li>Regular security audits and penetration testing</li>
                <li>Zero-knowledge proof integration where applicable</li>
                <li>Automated data purge enforcement</li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-bold text-foreground uppercase tracking-wider mb-3">10. Law Enforcement Requests</h2>
              <p>Due to our 72-hour automatic data purge policy, we are unable to comply with data requests for transactions older than 72 hours — the data simply does not exist. For transactions within the 72-hour window, we will evaluate requests on a case-by-case basis in accordance with applicable law.</p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-foreground uppercase tracking-wider mb-3">11. Children's Privacy</h2>
              <p>CryptoShaker is not intended for use by individuals under the age of 18. We do not knowingly process data from minors.</p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-foreground uppercase tracking-wider mb-3">12. Changes to This Policy</h2>
              <p>We may update this Privacy Policy from time to time. Changes will be posted on this page with an updated revision date. Your continued use of the Service constitutes acceptance of the revised policy.</p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-foreground uppercase tracking-wider mb-3">13. Contact</h2>
              <p>For privacy-related questions or concerns, please open an issue on our <a href="https://github.com/thekiefthief/cryptoshaker" target="_blank" rel="noopener noreferrer" className="text-foreground underline hover:text-[var(--memphis-purple)] transition-colors">GitHub repository</a>.</p>
            </section>
          </div>
        </article>
      </main>
    </Layout>
  );
}
