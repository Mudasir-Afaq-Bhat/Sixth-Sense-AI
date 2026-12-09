import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

const Privacy = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-4xl mx-auto">
        <Button 
          variant="ghost" 
          onClick={() => navigate(-1)}
          className="mb-4"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>

        <Card>
          <CardHeader>
            <CardTitle className="text-3xl">Privacy Policy</CardTitle>
            <p className="text-sm text-muted-foreground">Last updated: {new Date().toLocaleDateString()}</p>
          </CardHeader>
          <CardContent className="prose prose-sm dark:prose-invert max-w-none">
            <h2>1. Introduction</h2>
            <p>
              Sixth Sense AI ("we," "our," or "us") is committed to protecting your privacy. This Privacy Policy explains 
              how we collect, use, disclose, and safeguard your information when you use our Service.
            </p>

            <h2>2. Information We Collect</h2>
            
            <h3>2.1 Information You Provide</h3>
            <p>
              We collect information that you voluntarily provide to us, including:
            </p>
            <ul>
              <li><strong>Account Information:</strong> Email address, username, display name, password</li>
              <li><strong>Profile Information:</strong> Bio, avatar, website, account type (customer/brand)</li>
              <li><strong>Content:</strong> Posts, comments, messages, and other content you create</li>
              <li><strong>Transaction Data:</strong> Product interactions, likes, follows, and shopping activity</li>
            </ul>

            <h3>2.2 Automatically Collected Information</h3>
            <p>
              When you use the Service, we automatically collect:
            </p>
            <ul>
              <li><strong>Usage Data:</strong> Pages viewed, features used, time spent, interactions</li>
              <li><strong>Device Information:</strong> Device type, operating system, browser type</li>
              <li><strong>Location Data:</strong> General location based on IP address</li>
              <li><strong>Cookies:</strong> See our Cookie Policy below</li>
            </ul>

            <h3>2.3 AI and Machine Learning Data</h3>
            <p>
              We use AI to personalize your experience. This includes analyzing:
            </p>
            <ul>
              <li>Your interactions with posts and products</li>
              <li>Your preferences and interests based on behavior</li>
              <li>Content you view and engage with</li>
            </ul>

            <h2>3. How We Use Your Information</h2>
            <p>
              We use the information we collect to:
            </p>
            <ul>
              <li>Provide, maintain, and improve the Service</li>
              <li>Personalize your experience with AI-powered recommendations</li>
              <li>Process transactions and send notifications</li>
              <li>Communicate with you about updates and support</li>
              <li>Ensure security and prevent fraud</li>
              <li>Analyze usage patterns and improve our algorithms</li>
              <li>Comply with legal obligations</li>
            </ul>

            <h2>4. How We Share Your Information</h2>
            
            <h3>4.1 Public Information</h3>
            <p>
              Some information is publicly visible by design, including:
            </p>
            <ul>
              <li>Your username, display name, and avatar</li>
              <li>Posts and comments you create</li>
              <li>Your bio and website (if provided)</li>
              <li>Your account type (customer/brand)</li>
            </ul>

            <h3>4.2 With Other Users</h3>
            <p>
              Other users can see your public profile and content. Brand accounts may see aggregated analytics about 
              how users interact with their content.
            </p>

            <h3>4.3 Service Providers</h3>
            <p>
              We share information with third-party service providers who help us operate the Service, including:
            </p>
            <ul>
              <li>Cloud hosting and storage providers</li>
              <li>Analytics providers</li>
              <li>AI and machine learning services</li>
              <li>Payment processors (if applicable)</li>
            </ul>

            <h3>4.4 Legal Requirements</h3>
            <p>
              We may disclose your information if required by law or in response to valid legal requests.
            </p>

            <h2>5. Your Privacy Rights</h2>
            
            <h3>5.1 Access and Control</h3>
            <p>
              You have the right to:
            </p>
            <ul>
              <li><strong>Access:</strong> Request a copy of your personal data</li>
              <li><strong>Correction:</strong> Update or correct your information</li>
              <li><strong>Deletion:</strong> Request deletion of your account and data</li>
              <li><strong>Export:</strong> Download your data in a portable format</li>
              <li><strong>Opt-out:</strong> Unsubscribe from marketing communications</li>
            </ul>

            <h3>5.2 Data Retention</h3>
            <p>
              We retain your information for as long as your account is active or as needed to provide services. 
              After account deletion, we may retain some information for legal compliance and security purposes.
            </p>

            <h2>6. Cookies and Tracking</h2>
            <p>
              We use cookies and similar technologies to:
            </p>
            <ul>
              <li>Remember your preferences and settings</li>
              <li>Authenticate your sessions</li>
              <li>Analyze usage patterns</li>
              <li>Improve the Service</li>
            </ul>
            <p>
              You can control cookies through your browser settings, but this may affect Service functionality.
            </p>

            <h2>7. Data Security</h2>
            <p>
              We implement industry-standard security measures to protect your information, including:
            </p>
            <ul>
              <li>Encryption of data in transit and at rest</li>
              <li>Secure authentication systems</li>
              <li>Regular security audits</li>
              <li>Access controls and monitoring</li>
            </ul>
            <p>
              However, no method of transmission over the internet is 100% secure. We cannot guarantee absolute security.
            </p>

            <h2>8. Children's Privacy</h2>
            <p>
              The Service is intended for users aged 13 and older. We do not knowingly collect information from children 
              under 13. If we learn that we have collected information from a child under 13, we will delete it promptly.
            </p>

            <h2>9. International Data Transfers</h2>
            <p>
              Your information may be transferred to and processed in countries other than your own. We ensure appropriate 
              safeguards are in place to protect your data in accordance with this Privacy Policy.
            </p>

            <h2>10. Third-Party Links</h2>
            <p>
              The Service may contain links to third-party websites. We are not responsible for the privacy practices of 
              these external sites. We encourage you to review their privacy policies.
            </p>

            <h2>11. AI and Automated Decision-Making</h2>
            <p>
              We use AI to personalize your feed and provide recommendations. These automated decisions are based on your 
              interactions and preferences. You can influence these recommendations by adjusting your interactions with content.
            </p>

            <h2>12. Changes to This Privacy Policy</h2>
            <p>
              We may update this Privacy Policy from time to time. We will notify you of any material changes by posting 
              the new Privacy Policy on this page and updating the "Last updated" date.
            </p>

            <h2>13. Contact Us</h2>
            <p>
              If you have questions about this Privacy Policy or want to exercise your privacy rights, please contact us at:
            </p>
            <p>
              <strong>Email:</strong> privacy@sixthsense.ai<br />
              <strong>Address:</strong> [Your Address]
            </p>

            <h2>14. GDPR Compliance (European Users)</h2>
            <p>
              If you are located in the European Economic Area (EEA), you have additional rights under the General Data 
              Protection Regulation (GDPR), including:
            </p>
            <ul>
              <li>The right to data portability</li>
              <li>The right to object to processing</li>
              <li>The right to lodge a complaint with a supervisory authority</li>
            </ul>

            <h2>15. CCPA Compliance (California Users)</h2>
            <p>
              If you are a California resident, you have additional rights under the California Consumer Privacy Act (CCPA), 
              including the right to know what personal information we collect and the right to opt-out of the sale of your 
              personal information. We do not sell your personal information.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Privacy;
