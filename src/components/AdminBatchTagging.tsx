import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Tag, Play, Loader2, CheckCircle, XCircle } from "lucide-react";

export const AdminBatchTagging = () => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stats, setStats] = useState({
    total: 0,
    successful: 0,
    failed: 0,
    remaining: 0,
  });

  const processBatch = async (startFrom: number = 0): Promise<boolean> => {
    try {
      console.log(`Processing batch starting from ${startFrom}...`);
      
      const { data, error } = await supabase.functions.invoke('batch-ai-tag-posts', {
        body: { batchSize: 10, startFrom }
      });

      if (error) {
        console.error('Supabase function error:', error);
        throw error;
      }

      console.log('Batch result:', data);

      if (!data) {
        throw new Error('No data returned from batch processing');
      }

      setStats(prev => {
        const newStats = {
          total: prev.total + (data.processed || 0),
          successful: prev.successful + (data.successful || 0),
          failed: prev.failed + (data.failed || 0),
          remaining: data.remaining || 0,
        };

        const totalPosts = newStats.total + newStats.remaining;
        const processedSoFar = newStats.total;
        setProgress(totalPosts > 0 ? (processedSoFar / totalPosts) * 100 : 0);

        return newStats;
      });

      if (data.failed > 0 && data.errors?.length > 0) {
        console.error('Batch errors:', data.errors);
      }

      // Continue if there are more posts to process
      return data.remaining > 0;

    } catch (error) {
      console.error('Batch processing error:', error);
      toast.error(`Batch processing failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      return false;
    }
  };

  const startBatchProcessing = async () => {
    setIsProcessing(true);
    setProgress(0);
    setStats({ total: 0, successful: 0, failed: 0, remaining: 0 });

    toast.info('Starting batch AI tagging process...');

    let startFrom = 0;
    let hasMore = true;

    while (hasMore && isProcessing) {
      hasMore = await processBatch(startFrom);
      startFrom += 10;

      // Add delay between batches to respect rate limits
      if (hasMore) {
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
    }

    setIsProcessing(false);
    setProgress(100);

    if (stats.failed === 0) {
      toast.success(`Successfully tagged all posts! Total: ${stats.successful}`);
    } else {
      toast.warning(`Processing complete. Success: ${stats.successful}, Failed: ${stats.failed}`);
    }
  };

  // Fallback: client-side forced tagging if batch function mis-detects remaining
  const forceClientTagging = async () => {
    try {
      setIsProcessing(true);
      setProgress(0);
      setStats({ total: 0, successful: 0, failed: 0, remaining: 0 });

      // Fetch all post ids and already tagged ids from the client
      const [{ data: posts, error: postsErr }, { data: tags, error: tagsErr }] = await Promise.all([
        supabase.from('posts').select('id').order('created_at', { ascending: true }),
        supabase.from('post_tags').select('post_id'),
      ]);

      if (postsErr) throw postsErr;
      if (tagsErr) throw tagsErr;

      const allIds = (posts || []).map((p: any) => p.id as string);
      const taggedSet = new Set<string>((tags || []).map((r: any) => r.post_id as string));
      const targets = allIds.filter((id) => !taggedSet.has(id));

      setStats((prev) => ({ ...prev, remaining: targets.length }));

      if (targets.length === 0) {
        toast.info('No untagged posts found.');
        setIsProcessing(false);
        return;
      }

      let successful = 0;
      let failed = 0;

      for (let i = 0; i < targets.length; i++) {
        const id = targets[i];
        try {
          const { data, error } = await supabase.functions.invoke('ai-tag-post', {
            body: { postId: id },
          });

          if (error || !data?.success) {
            failed++;
            console.error('ai-tag-post error for', id, error || data);
          } else {
            successful++;
          }
        } catch (e) {
          failed++;
          console.error('Exception tagging', id, e);
        }

        setStats((prev) => ({
          ...prev,
          total: i + 1,
          successful,
          failed,
          remaining: Math.max(0, targets.length - (i + 1)),
        }));
        setProgress(((i + 1) / targets.length) * 100);

        // Gentle delay to avoid rate limits
        await new Promise((r) => setTimeout(r, 600));
      }

      setIsProcessing(false);
      if (failed === 0) {
        toast.success(`Client-side tagging complete. Tagged ${successful} posts.`);
      } else {
        toast.warning(`Client-side tagging complete. Success: ${successful}, Failed: ${failed}`);
      }
    } catch (err) {
      console.error('forceClientTagging error:', err);
      toast.error(`Client-side tagging failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
      setIsProcessing(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Tag className="h-5 w-5" />
          Batch AI Tagging
        </CardTitle>
        <CardDescription>
          Process all existing posts through the AI tagging system
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span>Progress</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <Progress value={progress} className="h-2" />
        </div>

        <div className="grid grid-cols-2 gap-4 text-sm">
          <div className="flex items-center gap-2">
            <CheckCircle className="h-4 w-4 text-green-500" />
            <span>Successful: {stats.successful}</span>
          </div>
          <div className="flex items-center gap-2">
            <XCircle className="h-4 w-4 text-red-500" />
            <span>Failed: {stats.failed}</span>
          </div>
          <div className="flex items-center gap-2">
            <Loader2 className="h-4 w-4 text-blue-500" />
            <span>Total Processed: {stats.total}</span>
          </div>
          <div className="flex items-center gap-2">
            <Tag className="h-4 w-4 text-orange-500" />
            <span>Remaining: {stats.remaining}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Button
            onClick={startBatchProcessing}
            disabled={isProcessing}
            className="w-full"
          >
            {isProcessing ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <Play className="mr-2 h-4 w-4" />
                Start Batch Tagging
              </>
            )}
          </Button>

          <Button
            variant="outline"
            onClick={forceClientTagging}
            disabled={isProcessing}
            className="w-full"
          >
            <Tag className="mr-2 h-4 w-4" />
            Force Tag All (Client)
          </Button>
        </div>

        <p className="text-xs text-muted-foreground">
          This will process all untagged posts through the AI tagging system in batches of 10.
          The process includes rate limiting to respect API quotas.
        </p>
      </CardContent>
    </Card>
  );
};
