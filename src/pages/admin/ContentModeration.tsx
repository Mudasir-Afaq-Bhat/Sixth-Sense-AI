import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft, CheckCircle, XCircle, Eye, AlertTriangle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useAdmin } from "@/hooks/useAdmin";
import { useToast } from "@/hooks/use-toast";

interface Report {
  id: string;
  reason: string;
  description?: string;
  status: string;
  created_at: string;
  reporter: {
    username: string;
    display_name: string;
  };
  reported_post?: {
    id: string;
    content: string;
    image_url?: string;
    author: {
      username: string;
      display_name: string;
      avatar_url?: string;
    };
  };
  reported_user?: {
    id: string;
    username: string;
    display_name: string;
    avatar_url?: string;
  };
}

interface FlaggedPost {
  id: string;
  content: string;
  image_url?: string;
  video_url?: string;
  moderation_status: string;
  moderation_reason?: string;
  created_at: string;
  author: {
    username: string;
    display_name: string;
    avatar_url?: string;
  };
}

const ContentModeration = () => {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { isAdmin, loading: adminLoading } = useAdmin();
  const { toast } = useToast();
  const [reports, setReports] = useState<Report[]>([]);
  const [flaggedPosts, setFlaggedPosts] = useState<FlaggedPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [actionNote, setActionNote] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    if (!adminLoading && !isAdmin) {
      navigate('/');
    }
  }, [isAdmin, adminLoading, navigate]);

  useEffect(() => {
    if (profile && isAdmin) {
      loadReports();
      loadFlaggedPosts();
    }
  }, [profile, isAdmin]);

  const loadReports = async () => {
    try {
      const { data, error } = await supabase
        .from('reports')
        .select(`
          *,
          reporter:profiles!reports_reporter_id_fkey(username, display_name),
          reported_post:posts(
            id,
            content,
            image_url,
            author:profiles!posts_author_id_fkey(username, display_name, avatar_url)
          ),
          reported_user:profiles!reports_reported_user_id_fkey(
            id,
            username,
            display_name,
            avatar_url
          )
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setReports(data || []);
    } catch (error) {
      console.error('Error loading reports:', error);
      toast({
        title: "Error",
        description: "Failed to load reports",
        variant: "destructive"
      });
    }
  };

  const loadFlaggedPosts = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('posts')
        .select(`
          *,
          author:profiles!posts_author_id_fkey(username, display_name, avatar_url)
        `)
        .in('moderation_status', ['pending_review', 'flagged', 'rejected'])
        .order('created_at', { ascending: false });

      if (error) throw error;
      setFlaggedPosts(data || []);
    } catch (error) {
      console.error('Error loading flagged posts:', error);
      toast({
        title: "Error",
        description: "Failed to load flagged posts",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (reportId: string, action: 'dismiss' | 'action', deleteContent?: boolean) => {
    if (!profile) return;

    setIsProcessing(true);
    try {
      const report = reports.find(r => r.id === reportId);
      if (!report) return;

      // If action is to delete content, delete the post/user first
      if (action === 'action' && deleteContent) {
        if (report.reported_post) {
          const { error: deleteError } = await supabase
            .from('posts')
            .delete()
            .eq('id', report.reported_post.id);

          if (deleteError) throw deleteError;
        }
        // Note: User deletion should be handled more carefully in production
      }

      // Update report status
      const { error } = await supabase
        .from('reports')
        .update({
          status: action === 'dismiss' ? 'dismissed' : 'actioned',
          reviewed_by: profile.id,
          reviewed_at: new Date().toISOString(),
          action_taken: actionNote || (deleteContent ? 'Content removed' : 'Warning issued')
        })
        .eq('id', reportId);

      if (error) throw error;

      toast({
        title: "Report processed",
        description: action === 'dismiss' ? "Report has been dismissed" : "Action has been taken"
      });

      setSelectedReport(null);
      setActionNote('');
      await loadReports();
    } catch (error) {
      console.error('Error processing report:', error);
      toast({
        title: "Error",
        description: "Failed to process report",
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePostModeration = async (postId: string, action: 'approve' | 'reject' | 'delete') => {
    if (!profile) return;

    setIsProcessing(true);
    try {
      if (action === 'delete') {
        const { error } = await supabase
          .from('posts')
          .delete()
          .eq('id', postId);

        if (error) throw error;

        toast({
          title: "Post deleted",
          description: "The post has been permanently removed"
        });
      } else {
        const { error } = await supabase
          .from('posts')
          .update({
            moderation_status: action === 'approve' ? 'approved' : 'rejected',
            moderated_by: profile.id,
            moderated_at: new Date().toISOString(),
          })
          .eq('id', postId);

        if (error) throw error;

        toast({
          title: action === 'approve' ? "Post approved" : "Post rejected",
          description: action === 'approve' 
            ? "The post is now visible to all users" 
            : "The post has been hidden from users"
        });
      }

      await loadFlaggedPosts();
    } catch (error) {
      console.error('Error moderating post:', error);
      toast({
        title: "Error",
        description: "Failed to moderate post",
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const filterReports = (status: string) => {
    if (status === 'all') return reports;
    return reports.filter(r => r.status === status);
  };

  const getReasonBadgeColor = (reason: string) => {
    switch (reason) {
      case 'spam': return 'default';
      case 'inappropriate': return 'destructive';
      case 'harassment': return 'destructive';
      case 'misinformation': return 'secondary';
      default: return 'outline';
    }
  };

  if (adminLoading || loading) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }

  if (!isAdmin) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center gap-4 mb-6">
          <Button variant="ghost" onClick={() => navigate('/admin')}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Admin
          </Button>
          <h1 className="text-3xl font-bold">Content Moderation</h1>
        </div>

        <Tabs defaultValue="ai-flagged" className="w-full">
          <TabsList>
            <TabsTrigger value="ai-flagged">
              <AlertTriangle className="h-4 w-4 mr-2" />
              AI Flagged ({flaggedPosts.length})
            </TabsTrigger>
            <TabsTrigger value="pending">
              User Reports - Pending ({filterReports('pending').length})
            </TabsTrigger>
            <TabsTrigger value="reviewed">
              User Reports - Reviewed ({filterReports('reviewed').length + filterReports('actioned').length + filterReports('dismissed').length})
            </TabsTrigger>
            <TabsTrigger value="all">All Reports ({reports.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="ai-flagged">
            <div className="space-y-4">
              {flaggedPosts.map(post => (
                <Card key={post.id}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <Badge variant="destructive">
                            <AlertTriangle className="h-3 w-3 mr-1" />
                            AI Flagged
                          </Badge>
                          <span className="text-sm text-muted-foreground">
                            {new Date(post.created_at).toLocaleString()}
                          </span>
                        </div>
                        {post.moderation_reason && (
                          <p className="text-sm font-medium text-destructive">
                            Reason: {post.moderation_reason}
                          </p>
                        )}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="border rounded-lg p-4 space-y-3">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8">
                          <AvatarImage src={post.author.avatar_url} />
                          <AvatarFallback>
                            {post.author.display_name.charAt(0)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium text-sm">{post.author.display_name}</p>
                          <p className="text-xs text-muted-foreground">@{post.author.username}</p>
                        </div>
                      </div>
                      <p className="text-sm">{post.content}</p>
                      {post.image_url && (
                        <img 
                          src={post.image_url} 
                          alt="Flagged content"
                          className="rounded-lg max-h-96 object-cover w-full"
                        />
                      )}
                      {post.video_url && (
                        <video 
                          src={post.video_url} 
                          controls
                          className="rounded-lg max-h-96 w-full"
                        />
                      )}
                    </div>

                    <div className="mt-4 flex gap-2">
                      <Button
                        variant="default"
                        onClick={() => handlePostModeration(post.id, 'approve')}
                        disabled={isProcessing}
                      >
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Approve Post
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => handlePostModeration(post.id, 'reject')}
                        disabled={isProcessing}
                      >
                        <XCircle className="h-4 w-4 mr-2" />
                        Reject (Hide)
                      </Button>
                      <Button
                        variant="destructive"
                        onClick={() => handlePostModeration(post.id, 'delete')}
                        disabled={isProcessing}
                      >
                        Delete Permanently
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
              {flaggedPosts.length === 0 && (
                <Card>
                  <CardContent className="py-8 text-center text-muted-foreground">
                    No posts flagged for review
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>

          <TabsContent value="pending">
            <div className="space-y-4">
              {filterReports('pending').map(report => (
                <Card key={report.id}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <Badge variant={getReasonBadgeColor(report.reason)}>
                            {report.reason}
                          </Badge>
                          <span className="text-sm text-muted-foreground">
                            Reported by @{report.reporter.username}
                          </span>
                        </div>
                        {report.description && (
                          <p className="text-sm">{report.description}</p>
                        )}
                        <p className="text-xs text-muted-foreground">
                          {new Date(report.created_at).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {report.reported_post && (
                      <div className="border rounded-lg p-4 space-y-3">
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8">
                            <AvatarImage src={report.reported_post.author.avatar_url} />
                            <AvatarFallback>
                              {report.reported_post.author.display_name.charAt(0)}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium text-sm">
                              {report.reported_post.author.display_name}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              @{report.reported_post.author.username}
                            </p>
                          </div>
                        </div>
                        <p className="text-sm">{report.reported_post.content}</p>
                        {report.reported_post.image_url && (
                          <img 
                            src={report.reported_post.image_url} 
                            alt="Reported content"
                            className="rounded-lg max-h-48 object-cover"
                          />
                        )}
                      </div>
                    )}

                    {report.reported_user && (
                      <div className="border rounded-lg p-4">
                        <div className="flex items-center gap-3">
                          <Avatar className="h-10 w-10">
                            <AvatarImage src={report.reported_user.avatar_url} />
                            <AvatarFallback>
                              {report.reported_user.display_name.charAt(0)}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium">{report.reported_user.display_name}</p>
                            <p className="text-sm text-muted-foreground">
                              @{report.reported_user.username}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="mt-4 space-y-3">
                      <Textarea
                        placeholder="Add notes about your decision (optional)..."
                        value={selectedReport?.id === report.id ? actionNote : ''}
                        onChange={(e) => {
                          setSelectedReport(report);
                          setActionNote(e.target.value);
                        }}
                        rows={2}
                      />
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          onClick={() => handleAction(report.id, 'dismiss')}
                          disabled={isProcessing}
                        >
                          <XCircle className="h-4 w-4 mr-2" />
                          Dismiss
                        </Button>
                        <Button
                          variant="default"
                          onClick={() => handleAction(report.id, 'action', false)}
                          disabled={isProcessing}
                        >
                          <Eye className="h-4 w-4 mr-2" />
                          Warning Only
                        </Button>
                        {report.reported_post && (
                          <Button
                            variant="destructive"
                            onClick={() => handleAction(report.id, 'action', true)}
                            disabled={isProcessing}
                          >
                            <CheckCircle className="h-4 w-4 mr-2" />
                            Remove Content
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
              {filterReports('pending').length === 0 && (
                <Card>
                  <CardContent className="py-8 text-center text-muted-foreground">
                    No pending reports
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>

          <TabsContent value="reviewed">
            <div className="space-y-4">
              {filterReports('reviewed').concat(filterReports('actioned'), filterReports('dismissed')).map(report => (
                <Card key={report.id}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <Badge variant={getReasonBadgeColor(report.reason)}>
                            {report.reason}
                          </Badge>
                          <Badge variant={report.status === 'dismissed' ? 'secondary' : 'default'}>
                            {report.status}
                          </Badge>
                        </div>
                        {report.description && (
                          <p className="text-sm">{report.description}</p>
                        )}
                      </div>
                    </div>
                  </CardHeader>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="all">
            <div className="space-y-4">
              {reports.map(report => (
                <Card key={report.id}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <Badge variant={getReasonBadgeColor(report.reason)}>
                            {report.reason}
                          </Badge>
                          <Badge variant={report.status === 'pending' ? 'default' : 'secondary'}>
                            {report.status}
                          </Badge>
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                </Card>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default ContentModeration;
