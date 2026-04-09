import { NextResponse } from 'next/server';
import db from '@/lib/db';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);

    const { reportId, comment, isPublic = true } = await request.json();

    if (!reportId || !comment) {
      return new NextResponse(JSON.stringify({ error: 'Missing required fields' }), { status: 400 });
    }

    const report = db.getReportByReportId(reportId);
    if (!report) {
      return new NextResponse(JSON.stringify({ error: 'Report not found' }), { status: 404 });
    }

    let userId: number | null = null;
    if (session?.user?.email) {
      const user = db.getUserByEmail(session.user.email);
      if (user) userId = user.id;
    }

    const created = db.createFeedback({
      reportId: report.id,
      userId: userId ?? undefined,
      comment,
      isPublic,
    });

    try {
      const origin = new URL(request.url).origin;
      const sentimentResp = await fetch(`${origin}/api/sentiment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: comment }),
      });

      if (sentimentResp.ok) {
        const sentiment = await sentimentResp.json();
        db.updateFeedbackSentiment(created.id, sentiment.score ?? null, sentiment.label ?? null);
        const updated = db.getFeedbackById(created.id);
        return NextResponse.json(updated);
      }
    } catch (err) {
      console.error('Sentiment analysis failed, saving without sentiment:', err);
    }

    return NextResponse.json(created);
  } catch (error) {
    console.error('Error submitting feedback:', error);
    return new NextResponse(JSON.stringify({ error: 'Internal server error' }), { status: 500 });
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const reportId = searchParams.get('reportId');
    
    if (!reportId) {
      return new NextResponse(JSON.stringify({ error: 'Report ID is required' }), { status: 400 });
    }

    const session = await getServerSession(authOptions);
    const isAdmin = session?.user?.email ? 
      (db.getUserByEmail(session.user.email)?.role === 'ADMIN') : false;
    const report = db.getReportByReportId(reportId);
    if (!report) {
      return new NextResponse(JSON.stringify({ error: 'Report not found' }), { status: 404 });
    }
    const currentUserId = session?.user?.email ? db.getUserByEmail(session.user.email)?.id : undefined;
    const feedbacks = db.getFeedbacksByReportId(report.id, isAdmin, currentUserId);
    
    return NextResponse.json(feedbacks);
  } catch (error) {
    console.error('Error fetching feedbacks:', error);
    return new NextResponse(JSON.stringify({ error: 'Internal server error' }), { status: 500 });
  }
}
