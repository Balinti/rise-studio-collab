import { NextRequest, NextResponse } from 'next/server';
import { getReviewLinkByToken, addComment } from '@/lib/supabaseAppServer';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { token, body: commentBody, authorName, timeStartMs, timeEndMs, authorId } = body;

    if (!token && !authorId) {
      return NextResponse.json({ error: 'Token or authorId required' }, { status: 400 });
    }

    if (!commentBody?.trim()) {
      return NextResponse.json({ error: 'Comment body required' }, { status: 400 });
    }

    if (!authorName?.trim() && !authorId) {
      return NextResponse.json({ error: 'Author name required' }, { status: 400 });
    }

    let versionId: string | null = null;

    // If token provided, validate review link and get version
    if (token) {
      const reviewLink = await getReviewLinkByToken(token);

      if (!reviewLink) {
        return NextResponse.json({ error: 'Review link not found' }, { status: 404 });
      }

      if (reviewLink.permissions === 'view_only') {
        return NextResponse.json({ error: 'Comments not allowed on this review' }, { status: 403 });
      }

      versionId = reviewLink.version_id;
    } else {
      // Direct comment (authenticated user)
      versionId = body.versionId;
    }

    if (!versionId) {
      return NextResponse.json({ error: 'Version ID required' }, { status: 400 });
    }

    const comment = await addComment(
      versionId,
      commentBody.trim(),
      authorId || null,
      authorName?.trim() || 'Anonymous',
      timeStartMs,
      timeEndMs
    );

    if (!comment) {
      return NextResponse.json({ error: 'Failed to add comment' }, { status: 500 });
    }

    return NextResponse.json(comment);
  } catch (error) {
    console.error('Error adding comment:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
