import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import { ThemeProvider } from "next-themes";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import { Messages } from "./components/Messages";
import Profile from "./pages/Profile";
import PostDetail from "./pages/PostDetail";
import Admin from "./pages/Admin";
import Analytics from "./pages/admin/Analytics";
import Users from "./pages/admin/Users";
import UserDetail from "./pages/admin/UserDetail";
import Posts from "./pages/admin/Posts";
import PostTags from "./pages/admin/PostTags";
import ContentModeration from "./pages/admin/ContentModeration";
import BrandDashboard from "./pages/BrandDashboard";
import Terms from "./pages/Terms";
import Privacy from "./pages/Privacy";
import FAQ from "./pages/FAQ";
import SupportChat from "./pages/SupportChat";
import Feedback from "./pages/Feedback";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/messages" element={<Messages />} />
              <Route path="/profile/:username" element={<Profile />} />
              <Route path="/post/:postId" element={<PostDetail />} />
              <Route path="/terms" element={<Terms />} />
              <Route path="/privacy" element={<Privacy />} />
              <Route path="/faq" element={<FAQ />} />
              <Route path="/support-chat" element={<SupportChat />} />
              <Route path="/feedback" element={<Feedback />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/admin/analytics" element={<Analytics />} />
          <Route path="/admin/users" element={<Users />} />
          <Route path="/admin/users/:userId" element={<UserDetail />} />
          <Route path="/admin/posts" element={<Posts />} />
          <Route path="/admin/tags" element={<PostTags />} />
          <Route path="/admin/moderation" element={<ContentModeration />} />
          <Route path="/brand-dashboard" element={<BrandDashboard />} />
              {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </TooltipProvider>
      </AuthProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
