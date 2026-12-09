import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

const Terms = () => {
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
            <CardTitle className="text-3xl">Terms of Service</CardTitle>
            <p className="text-sm text-muted-foreground">Last updated: {new Date().toLocaleDateString()}</p>
          </CardHeader>
          <CardContent className="prose prose-sm dark:prose-invert max-w-none">
            <h2>1. Acceptance of Terms</h2>
            <p>
              By accessing and using Sixth Sense AI ("the Service"), you accept and agree to be bound by the terms and 
              provision of this agreement. If you do not agree to these Terms of Service, please do not use the Service.
            </p>

            <h2>2. Description of Service</h2>
            <p>
              Sixth Sense AI is a social commerce platform that connects brands with customers through an innovative 
              spatial interface powered by AI. The Service allows users to:
            </p>
            <ul>
              <li>Browse and discover products in a spatial feed</li>
              <li>Interact with brands and other users</li>
              <li>Use AI-powered shopping assistants</li>
              <li>Create and share content related to products</li>
            </ul>

            <h2>3. User Accounts</h2>
            <h3>3.1 Account Types</h3>
            <p>
              The Service offers two types of accounts: Customer and Brand accounts. Each account type has different 
              features and responsibilities.
            </p>
            
            <h3>3.2 Age Requirement</h3>
            <p>
              You must be at least 13 years old to use the Service. By creating an account, you represent and warrant 
              that you meet this age requirement.
            </p>

            <h3>3.3 Account Security</h3>
            <p>
              You are responsible for maintaining the confidentiality of your account credentials and for all activities 
              that occur under your account. You must immediately notify us of any unauthorized use of your account.
            </p>

            <h2>4. User Content</h2>
            <h3>4.1 Your Content</h3>
            <p>
              You retain all rights to the content you post on the Service. By posting content, you grant us a 
              non-exclusive, worldwide, royalty-free license to use, display, and distribute your content on the platform.
            </p>

            <h3>4.2 Content Guidelines</h3>
            <p>
              You agree not to post content that:
            </p>
            <ul>
              <li>Is illegal, harmful, or violates any applicable laws</li>
              <li>Infringes on intellectual property rights</li>
              <li>Contains spam, malware, or deceptive content</li>
              <li>Harasses, abuses, or threatens other users</li>
              <li>Is sexually explicit or inappropriate</li>
            </ul>

            <h2>5. Brand Accounts</h2>
            <p>
              Brand accounts have additional responsibilities including:
            </p>
            <ul>
              <li>Accurately representing products and pricing</li>
              <li>Responding to customer inquiries in a timely manner</li>
              <li>Complying with all applicable e-commerce and advertising regulations</li>
              <li>Maintaining accurate business information</li>
            </ul>

            <h2>6. AI Features</h2>
            <p>
              The Service uses AI to power various features including product recommendations, content tagging, and 
              shopping assistants. AI-generated content may not always be accurate and should be verified independently.
            </p>

            <h2>7. Prohibited Activities</h2>
            <p>
              You agree not to:
            </p>
            <ul>
              <li>Violate any laws or regulations</li>
              <li>Impersonate others or create fake accounts</li>
              <li>Attempt to gain unauthorized access to the Service</li>
              <li>Interfere with the Service's operation</li>
              <li>Scrape or collect user data without permission</li>
              <li>Use the Service for any commercial purpose without authorization</li>
            </ul>

            <h2>8. Intellectual Property</h2>
            <p>
              The Service and its original content, features, and functionality are owned by Sixth Sense AI and are 
              protected by international copyright, trademark, and other intellectual property laws.
            </p>

            <h2>9. Termination</h2>
            <p>
              We reserve the right to suspend or terminate your account at any time, with or without cause, including 
              but not limited to violations of these Terms of Service.
            </p>

            <h2>10. Disclaimers</h2>
            <p>
              THE SERVICE IS PROVIDED "AS IS" WITHOUT WARRANTIES OF ANY KIND. WE DO NOT GUARANTEE THAT THE SERVICE WILL 
              BE ERROR-FREE OR UNINTERRUPTED.
            </p>

            <h2>11. Limitation of Liability</h2>
            <p>
              TO THE MAXIMUM EXTENT PERMITTED BY LAW, SIXTH SENSE AI SHALL NOT BE LIABLE FOR ANY INDIRECT, INCIDENTAL, 
              SPECIAL, OR CONSEQUENTIAL DAMAGES ARISING OUT OF YOUR USE OF THE SERVICE.
            </p>

            <h2>12. Changes to Terms</h2>
            <p>
              We reserve the right to modify these Terms at any time. We will notify users of any material changes. 
              Your continued use of the Service after such modifications constitutes acceptance of the updated Terms.
            </p>

            <h2>13. Governing Law</h2>
            <p>
              These Terms shall be governed by and construed in accordance with applicable laws, without regard to 
              conflict of law provisions.
            </p>

            <h2>14. Contact Information</h2>
            <p>
              For questions about these Terms, please contact us at: support@sixthsense.ai
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Terms;
