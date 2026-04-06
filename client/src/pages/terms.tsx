import { Layout } from "@/components/layout";
import { SEO } from "@/components/seo";

export default function TermsPage() {
  return (
    <Layout>
      <SEO
        title="Terms of Service | DittoTumbler"
        description="DittoTumbler Terms of Service. Read the terms and conditions governing your use of the DittoTumbler crypto tumbler and mixer platform."
        canonical="/terms"
        keywords="crypto tumbler terms, cryptocurrency mixer terms of service, DittoTumbler legal, Bitcoin tumbler terms"
      />
      <main className="pt-24 pb-16 px-4 sm:px-6">
        <article className="max-w-3xl mx-auto">
          <h1 className="text-3xl sm:text-4xl font-black uppercase tracking-tight mb-2">Terms of Service</h1>
          <p className="text-sm text-muted-foreground font-medium mb-10">Last updated: March 29, 2026</p>

          <div className="space-y-8 text-sm leading-relaxed text-muted-foreground">
            <section>
              <h2 className="text-lg font-bold text-foreground uppercase tracking-wider mb-3">1. Acceptance of Terms</h2>
              <p>By accessing or using DittoTumbler ("the Service"), you agree to be bound by these Terms of Service. If you do not agree to these terms, do not use the Service. The Service is provided on an "as-is" and "as-available" basis.</p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-foreground uppercase tracking-wider mb-3">2. Description of Service</h2>
              <p>DittoTumbler is a decentralized cryptocurrency tumbler and mixer platform that enhances transaction privacy across multiple blockchain networks. The Service includes tumbling and mixing operations, community liquidity pools, and related features. DittoTumbler is non-custodial — we never hold, control, or have access to your funds at any point during the mixing process.</p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-foreground uppercase tracking-wider mb-3">3. Eligibility</h2>
              <p>You must be at least 18 years of age (or the age of majority in your jurisdiction) to use the Service. By using DittoTumbler, you represent and warrant that you are legally permitted to use cryptocurrency services in your jurisdiction. It is your sole responsibility to determine whether your use of the Service is lawful in your jurisdiction.</p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-foreground uppercase tracking-wider mb-3">4. User Responsibilities</h2>
              <p>You are solely responsible for:</p>
              <ul className="list-disc pl-5 mt-2 space-y-1">
                <li>Ensuring the accuracy of wallet addresses you provide</li>
                <li>Maintaining the security of your wallet credentials</li>
                <li>Complying with all applicable laws and regulations in your jurisdiction</li>
                <li>Understanding the risks associated with cryptocurrency transactions</li>
                <li>Any tax obligations arising from your use of the Service</li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-bold text-foreground uppercase tracking-wider mb-3">5. Fees</h2>
              <p>DittoTumbler charges a service fee on mixing transactions as displayed at the time of each transaction. Fee rates are subject to change. 50% of all fees are distributed to liquidity providers, and 50% support platform operations. All fees are clearly disclosed before you confirm any transaction.</p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-foreground uppercase tracking-wider mb-3">6. Liquidity Pools</h2>
              <p>Participation in liquidity pools involves risk, including but not limited to smart contract risk, market volatility, and potential loss of staked assets. Yield rates are variable and not guaranteed. Past performance does not indicate future results. You should only stake funds you can afford to lose.</p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-foreground uppercase tracking-wider mb-3">7. Prohibited Uses</h2>
              <p>You agree not to use the Service for:</p>
              <ul className="list-disc pl-5 mt-2 space-y-1">
                <li>Money laundering or terrorist financing</li>
                <li>Any activity that violates applicable laws or regulations</li>
                <li>Circumventing sanctions or embargoes</li>
                <li>Fraud, deception, or any dishonest activity</li>
                <li>Interfering with or disrupting the Service infrastructure</li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-bold text-foreground uppercase tracking-wider mb-3">8. Data Purge Policy</h2>
              <p>All transaction data, including order details, wallet addresses, and mixing records, is automatically and permanently purged from our systems 72 hours after transaction creation. Once purged, this data cannot be recovered by anyone, including DittoTumbler.</p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-foreground uppercase tracking-wider mb-3">9. Limitation of Liability</h2>
              <p>To the maximum extent permitted by law, DittoTumbler and its operators shall not be liable for any indirect, incidental, special, consequential, or punitive damages, including but not limited to loss of funds, data, or profits, arising from your use of the Service. The Service is provided without warranties of any kind, express or implied.</p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-foreground uppercase tracking-wider mb-3">10. Irreversibility of Transactions</h2>
              <p>Cryptocurrency transactions are irreversible by nature. Once a mixing transaction has been initiated and confirmed on the blockchain, it cannot be reversed, cancelled, or refunded. DittoTumbler is not responsible for transactions sent to incorrect addresses.</p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-foreground uppercase tracking-wider mb-3">11. Service Availability</h2>
              <p>We do not guarantee uninterrupted availability of the Service. DittoTumbler may be temporarily unavailable due to maintenance, updates, or circumstances beyond our control. We reserve the right to modify, suspend, or discontinue the Service at any time without notice.</p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-foreground uppercase tracking-wider mb-3">12. Changes to Terms</h2>
              <p>We reserve the right to update these Terms of Service at any time. Changes will be effective immediately upon posting. Your continued use of the Service after changes constitutes acceptance of the revised terms. We recommend reviewing these terms periodically.</p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-foreground uppercase tracking-wider mb-3">13. Governing Law</h2>
              <p>These Terms shall be governed by and construed in accordance with applicable laws. Any disputes arising from or relating to these Terms or the Service shall be resolved through binding arbitration.</p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-foreground uppercase tracking-wider mb-3">14. Contact</h2>
              <p>For questions regarding these Terms of Service, please open an issue on our <a href="https://github.com/thekiefthief/dittotumbler" target="_blank" rel="noopener noreferrer" className="text-foreground underline hover:text-[var(--memphis-purple)] transition-colors">GitHub repository</a>.</p>
            </section>
          </div>
        </article>
      </main>
    </Layout>
  );
}
