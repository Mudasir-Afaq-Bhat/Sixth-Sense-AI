import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { useNavigate } from "react-router-dom"
import { ArrowLeft, MessageCircle } from "lucide-react"

const FAQ = () => {
  const navigate = useNavigate()

  const faqs = [
    {
      category: "Getting Started",
      questions: [
        {
          q: "What is Sixth Sense AI?",
          a: "Sixth Sense AI is an intelligent social commerce platform that combines social networking with AI-powered shopping recommendations. Our platform helps you discover products based on your interests and connects you with brands and other users in a visual, interactive way."
        },
        {
          q: "How do I create an account?",
          a: "Click on 'Get Started' on the homepage, then choose to sign up with your email or Google account. You'll be asked to choose between a Customer account (for shopping and browsing) or a Brand account (for businesses selling products)."
        },
        {
          q: "What's the difference between Customer and Brand accounts?",
          a: "Customer accounts are for individuals who want to discover products, follow brands, and interact with the community. Brand accounts are for businesses to showcase their products, manage catalogs, and access analytics about their audience and performance."
        }
      ]
    },
    {
      category: "Using the Platform",
      questions: [
        {
          q: "How does the Sixth Sense navigation work?",
          a: "The Sixth Sense view is an interactive canvas where posts are spatially organized by category. You can pan around to explore different product clusters, zoom in to see details, and interact with posts. Posts in similar categories appear closer together, creating natural discovery zones."
        },
        {
          q: "How do I create a post?",
          a: "Click the '+' button in the top navigation bar. You can upload images or videos, add product details (name, price, category), write a description, and publish. Brand accounts can link posts to products in their catalog."
        },
        {
          q: "Can I message other users?",
          a: "Yes! Click on any user's profile and select 'Message' to start a conversation. You can also access all your conversations from the Messages page in the main navigation."
        },
        {
          q: "How do I follow brands or users?",
          a: "Visit any profile and click the 'Follow' button. You'll see their posts in your personalized feed, and they'll be notified that you followed them."
        }
      ]
    },
    {
      category: "AI Features",
      questions: [
        {
          q: "What is the Personal AI Assistant?",
          a: "Your Personal AI Assistant is a conversational AI that helps you discover products, answer questions about items you're viewing, and provide personalized shopping recommendations based on your interests and browsing history."
        },
        {
          q: "How does the AI learn my preferences?",
          a: "The AI learns from your interactions - posts you like, products you view, categories you explore, and brands you follow. Over time, it provides increasingly personalized recommendations that match your style and interests."
        }
      ]
    },
    {
      category: "Brand Features",
      questions: [
        {
          q: "How do I add products to my brand catalog?",
          a: "From your Brand Dashboard, navigate to the 'Products' tab and click 'Add Product'. Fill in the product details including name, description, price, category, images, and stock status. Your products will be available to link to posts and visible in your catalog."
        },
        {
          q: "What analytics are available for brands?",
          a: "Brand accounts have access to comprehensive analytics including post engagement, follower growth, product views, audience demographics, and performance trends over time. Access these from your Brand Dashboard."
        }
      ]
    },
    {
      category: "Privacy & Safety",
      questions: [
        {
          q: "How is my data protected?",
          a: "We use industry-standard encryption and security practices. Your personal information is never sold to third parties. Read our Privacy Policy for full details on data handling and your rights."
        },
        {
          q: "How do I report inappropriate content?",
          a: "Click the three-dot menu on any post and select 'Report'. Choose the reason for your report and provide details. Our moderation team reviews all reports within 24 hours."
        },
        {
          q: "Can I make my profile private?",
          a: "Yes, you can adjust your privacy settings from your account settings. Choose between Public, Private, or Custom visibility options for your profile and posts."
        }
      ]
    }
  ]

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-10 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-14 items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-lg font-semibold">Frequently Asked Questions</h1>
        </div>
      </header>

      <main className="container py-8 max-w-4xl">
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="text-2xl">How can we help you?</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground mb-4">
              Find answers to common questions about Sixth Sense AI. If you can't find what you're looking for, 
              check our <button onClick={() => navigate('/troubleshooting')} className="text-primary hover:underline">Troubleshooting Guide</button> or <button onClick={() => navigate('/feedback')} className="text-primary hover:underline">contact us</button>.
            </p>
            <Button onClick={() => navigate('/feedback')} className="gap-2">
              <MessageCircle className="h-4 w-4" />
              Send Feedback
            </Button>
          </CardContent>
        </Card>

        {faqs.map((category, idx) => (
          <Card key={idx} className="mb-6">
            <CardHeader>
              <CardTitle className="text-xl">{category.category}</CardTitle>
            </CardHeader>
            <CardContent>
              <Accordion type="single" collapsible className="w-full">
                {category.questions.map((faq, qIdx) => (
                  <AccordionItem key={qIdx} value={`item-${idx}-${qIdx}`}>
                    <AccordionTrigger className="text-left">
                      {faq.q}
                    </AccordionTrigger>
                    <AccordionContent className="text-muted-foreground">
                      {faq.a}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </CardContent>
          </Card>
        ))}

        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <h3 className="text-lg font-semibold mb-2">Still have questions?</h3>
              <p className="text-muted-foreground mb-4">
                We're here to help! Send us your feedback or questions.
              </p>
              <Button onClick={() => navigate('/feedback')} variant="outline" className="gap-2">
                <MessageCircle className="h-4 w-4" />
                Contact Support
              </Button>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}

export default FAQ
