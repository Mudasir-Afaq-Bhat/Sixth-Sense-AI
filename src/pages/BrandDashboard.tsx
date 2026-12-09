import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowLeft, BarChart3, Package, Download } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import BrandAnalytics from '@/components/BrandAnalytics';
import BrandProductCatalog from '@/components/BrandProductCatalog';

export default function BrandDashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadProfile = async () => {
      if (!user) {
        navigate('/');
        return;
      }

      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (error || data?.user_type !== 'brand') {
        toast({
          title: 'Access Denied',
          description: 'Only brand accounts can access this page',
          variant: 'destructive',
        });
        navigate('/');
        return;
      }

      setProfile(data);
      setLoading(false);
    };

    loadProfile();
  }, [user, navigate]);

  const handleExportData = async () => {
    if (!profile) return;

    try {
      // Fetch all brand data
      const [postsRes, productsRes] = await Promise.all([
        supabase
          .from('posts')
          .select('*, likes(count), comments(count)')
          .eq('author_id', profile.id),
        supabase
          .from('brand_products')
          .select('*')
          .eq('brand_id', profile.id),
      ]);

      const exportData = {
        brand: {
          username: profile.username,
          display_name: profile.display_name,
          created_at: profile.created_at,
        },
        posts: postsRes.data || [],
        products: productsRes.data || [],
        exported_at: new Date().toISOString(),
      };

      // Create downloadable JSON file
      const blob = new Blob([JSON.stringify(exportData, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `brand-data-${profile.username}-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast({
        title: 'Data Exported',
        description: 'Your brand data has been downloaded',
      });
    } catch (error) {
      console.error('Export error:', error);
      toast({
        title: 'Export Failed',
        description: 'Failed to export data',
        variant: 'destructive',
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate('/')}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-2xl font-bold">Brand Dashboard</h1>
              <p className="text-sm text-muted-foreground">{profile?.display_name}</p>
            </div>
          </div>
          <Button onClick={handleExportData} variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Export Data
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <Tabs defaultValue="analytics" className="w-full">
          <TabsList className="grid w-full max-w-md grid-cols-2">
            <TabsTrigger value="analytics" className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              Analytics
            </TabsTrigger>
            <TabsTrigger value="products" className="flex items-center gap-2">
              <Package className="h-4 w-4" />
              Products
            </TabsTrigger>
          </TabsList>

          <TabsContent value="analytics" className="mt-6">
            <BrandAnalytics brandId={profile.id} />
          </TabsContent>

          <TabsContent value="products" className="mt-6">
            <BrandProductCatalog brandId={profile.id} />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
