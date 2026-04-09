'use client';

import { useEffect, useState } from 'react';
// Simple date formatter
const formatDate = (dateString: string) => {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};
import { Loader2, MessageSquare, User, Lock } from 'lucide-react';

interface FeedbackListProps {
  reportId: string;
  isAdmin?: boolean;
}

interface Feedback {
  id: number;
  userId?: number | null;
  comment: string;
  sentimentLabel?: string | null;
  isPublic: boolean;
  createdAt: string;
  userName?: string;
}

export function FeedbackList({ reportId, isAdmin = false }: FeedbackListProps) {
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchFeedbacks = async () => {
    try {
      setIsLoading(true);
      const response = await fetch(`/api/feedback?reportId=${reportId}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch feedbacks');
      }
      
      const data = await response.json();
      setFeedbacks(data);
    } catch (err) {
      console.error('Error fetching feedbacks:', err);
      setError('Failed to load feedbacks. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (reportId) {
      fetchFeedbacks();
    }
  }, [reportId]);

  const getSentimentColor = (sentiment?: string | null) => {
    switch (sentiment) {
      case 'POSITIVE':
        return 'bg-green-100 text-green-800';
      case 'NEGATIVE':
        return 'bg-red-100 text-red-800';
      case 'NEUTRAL':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center p-4">
        <Loader2 className="h-6 w-6 animate-spin text-gray-500" />
      </div>
    );
  }

  if (error) {
    return <div className="text-red-500 p-4">{error}</div>;
  }

  if (feedbacks.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        <MessageSquare className="mx-auto h-12 w-12 text-gray-300" />
        <p className="mt-2">No feedback yet. Be the first to leave a comment!</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-medium">Feedback & Comments</h3>
      <div className="space-y-4">
        {feedbacks.map((feedback) => (
          <div 
            key={feedback.id} 
            className={`p-4 rounded-lg border ${
              feedback.sentimentLabel ? 'border-l-4' : ''
            } ${
              feedback.sentimentLabel === 'POSITIVE' 
                ? 'border-l-green-500' 
                : feedback.sentimentLabel === 'NEGATIVE' 
                ? 'border-l-red-500' 
                : feedback.sentimentLabel === 'NEUTRAL'
                ? 'border-l-blue-500'
                : 'border-gray-200'
            }`}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center space-x-2">
                <div className="bg-gray-100 p-2 rounded-full">
                  <User className="h-4 w-4 text-gray-500" />
                </div>
                <div>
                  <p className="font-medium">
                    {feedback.userName || 'Anonymous User'}
                  </p>
                  <p className="text-xs text-gray-500">
                    {formatDate(feedback.createdAt)}
                  </p>
                </div>
              </div>
              {!feedback.isPublic && (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                  <Lock className="h-3 w-3 mr-1" /> Private
                </span>
              )}
            </div>
            <p className="mt-2 text-gray-700">{feedback.comment}</p>
            {feedback.sentimentLabel && (
              <div className="mt-2">
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getSentimentColor(feedback.sentimentLabel)}`}>
                  {feedback.sentimentLabel?.toLowerCase()}
                </span>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
