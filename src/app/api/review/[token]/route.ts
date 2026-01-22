import { NextRequest, NextResponse } from 'next/server';
import {
  getReviewLinkByToken,
  getVersionComments,
  getVersionTasks,
  createSignedUrl,
  getUserSubscription,
} from '@/lib/supabaseAppServer';
import { getPlanLimits } from '@/lib/limits';

export async function GET(
  request: NextRequest,
  { params }: { params: { token: string } }
) {
  const { token } = params;

  if (!token) {
    return NextResponse.json({ error: 'Token required' }, { status: 400 });
  }

  try {
    const reviewLink = await getReviewLinkByToken(token);

    if (!reviewLink) {
      return NextResponse.json({ error: 'Review link not found' }, { status: 404 });
    }

    const version = reviewLink.versions;
    const project = version?.projects;

    if (!version || !project) {
      return NextResponse.json({ error: 'Version or project not found' }, { status: 404 });
    }

    // Get comments and tasks
    const [comments, tasks] = await Promise.all([
      getVersionComments(version.id),
      getVersionTasks(version.id),
    ]);

    // Get signed URL for audio if available
    let audioUrl = null;
    if (version.bounce_path) {
      audioUrl = await createSignedUrl('reference-bounces', version.bounce_path);
    }

    // Check if branding should be shown (free plan)
    let showBranding = true;
    if (reviewLink.created_by) {
      const subscription = await getUserSubscription(reviewLink.created_by);
      const limits = getPlanLimits(subscription);
      showBranding = limits.showBranding;
    }

    return NextResponse.json({
      version: {
        id: version.id,
        number: version.number,
        notes: version.notes,
        bounce_path: version.bounce_path,
        created_at: version.created_at,
        projects: {
          id: project.id,
          name: project.name,
        },
      },
      comments,
      tasks,
      audioUrl,
      permissions: reviewLink.permissions,
      showBranding,
    });
  } catch (error) {
    console.error('Error fetching review:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
