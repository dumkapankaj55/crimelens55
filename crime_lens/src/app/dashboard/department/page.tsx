'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';

type Report = {
  id: string;
  reportId: string;
  type: 'EMERGENCY' | 'NON_EMERGENCY';
  title: string;
  description?: string;
  location?: string | null;
  status: 'PENDING' | 'IN_PROGRESS' | 'RESOLVED' | 'DISMISSED';
  reporterName?: string | null;
  reporterEmail?: string | null;
  reporterPhone?: string | null;
  createdAt: string;
  departmentName?: string | null;
};

const allowedRoles = ['DEPARTMENT', 'DEPARTMENT_HEAD', 'MUNICIPALITY_HEAD'];

export default function DepartmentDashboard() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const departmentName = (session?.user as any)?.department || null;

  const [reports, setReports] = useState<Report[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'ALL' | Report['status']>('ALL');
  const [typeFilter, setTypeFilter] = useState<'ALL' | Report['type']>('ALL');
  const [updatingStatus, setUpdatingStatus] = useState<Record<string, boolean>>({});
  const [showStatusDialog, setShowStatusDialog] = useState<{ show: boolean, reportId: string | null, newStatus: Report['status'] | null }>({ show: false, reportId: null, newStatus: null });
  const [sentiments, setSentiments] = useState<Record<string, string | null>>({});

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/signin');
    } else if (status === 'authenticated') {
      const role = session?.user?.role || '';
      console.log('Department Dashboard - User role:', role);
      console.log('Department Dashboard - Allowed roles:', allowedRoles);
      console.log('Department Dashboard - Role allowed?', allowedRoles.includes(role));
      if (!allowedRoles.includes(role)) {
        if (role === 'DEPARTMENT_STAFF') {
          router.push('/dashboard/staff');
        } else {
          router.push('/dashboard');
        }
      }
    }
  }, [router, session, status]);

  useEffect(() => {
    if (status === 'authenticated' && allowedRoles.includes(session?.user?.role || '')) {
      fetchReports();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, session, statusFilter, typeFilter]);

  const fetchReports = async () => {
    try {
      setIsLoading(true);
      const params = new URLSearchParams();
      if (statusFilter !== 'ALL') params.append('status', statusFilter);
      if (typeFilter !== 'ALL') params.append('type', typeFilter);

      // Department users should only see their department reports.
      if (departmentName) params.append('department', departmentName);

      const res = await fetch(`/api/reports?${params.toString()}`, {
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
      });

      if (!res.ok) {
        console.error('Failed to fetch department reports');
        return;
      }

      const data = await res.json();
      setReports(Array.isArray(data) ? data : []);
      try {
        const entries = await Promise.all(
          (Array.isArray(data) ? data : []).map(async (r: any) => {
            const f = await fetch(`/api/feedback?reportId=${encodeURIComponent(r.reportId)}`);
            if (!f.ok) return [r.id, null] as [string, string | null];
            const list = await f.json();
            const latest = Array.isArray(list) && list.length ? list[0] : null;
            return [r.id, latest?.sentimentLabel ?? null] as [string, string | null];
          })
        );
        const map: Record<string, string | null> = {};
        entries.forEach(([id, label]) => { map[id] = label; });
        setSentiments(map);
      } catch (e) {
        console.error('Failed to load sentiments', e);
      }
    } catch (error) {
      console.error('Error fetching department reports:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const updateStatus = async (reportId: string, newStatus: Report['status']) => {
    // If we're in the middle of an update, don't do anything
    if (updatingStatus[reportId]) {
      console.log('Update already in progress for:', reportId);
      return;
    }

    // If dialog is already open, close it
    if (showStatusDialog.show) {
      setShowStatusDialog({ show: false, reportId: null, newStatus: null });
      return;
    }

    // Show confirmation dialog for all status changes
    console.log('Opening status dialog for:', reportId, 'newStatus:', newStatus);
    setShowStatusDialog({ show: true, reportId, newStatus });
  };

  const confirmStatusUpdate = async () => {
    if (showStatusDialog.reportId && showStatusDialog.newStatus) {
      await performStatusUpdate(showStatusDialog.reportId, showStatusDialog.newStatus);
      setShowStatusDialog({ show: false, reportId: null, newStatus: null });
    }
  };

  const performStatusUpdate = async (reportId: string, newStatus: Report['status']) => {
    try {
      setUpdatingStatus((prev) => ({ ...prev, [reportId]: true }));
      const res = await fetch(`/api/reports/${reportId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!res.ok) {
        console.error('Failed to update status');
        return;
      }

      await fetchReports();
    } catch (error) {
      console.error('Error updating status:', error);
    } finally {
      setUpdatingStatus((prev) => ({ ...prev, [reportId]: false }));
    }
  };

  const filteredReports = useMemo(() => {
    return reports.filter((report) => {
      const statusMatch = statusFilter === 'ALL' || report.status === statusFilter;
      const typeMatch = typeFilter === 'ALL' || report.type === typeFilter;
      return statusMatch && typeMatch;
    });
  }, [reports, statusFilter, typeFilter]);

  const metrics = useMemo(() => {
    const total = reports.length;
    const pending = reports.filter((r) => r.status === 'PENDING').length;
    const inProgress = reports.filter((r) => r.status === 'IN_PROGRESS').length;
    const resolved = reports.filter((r) => r.status === 'RESOLVED').length;
    return { total, pending, inProgress, resolved };
  }, [reports]);

  const getStatusColor = (status: Report['status']) => {
    const colors = {
      PENDING: 'bg-amber-500/10 text-amber-400 border border-amber-500/30',
      IN_PROGRESS: 'bg-blue-500/10 text-blue-400 border border-blue-500/30',
      RESOLVED: 'bg-green-500/10 text-green-400 border border-green-500/30',
      DISMISSED: 'bg-neutral-500/10 text-neutral-400 border border-neutral-500/30',
    };
    return colors[status] || '';
  };

  const getTypeColor = (type: Report['type']) =>
    type === 'EMERGENCY'
      ? 'bg-red-500/10 text-red-400 border border-red-500/30'
      : 'bg-orange-500/10 text-orange-300 border border-orange-500/30';

  const formatDate = (dateString: string) => new Date(dateString).toLocaleString();

  // Status update confirmation dialog
  const StatusUpdateDialog = () => {
    console.log('StatusUpdateDialog render check:', {
      show: showStatusDialog.show,
      newStatus: showStatusDialog.newStatus,
      reportId: showStatusDialog.reportId
    });

    if (!showStatusDialog.show || !showStatusDialog.newStatus || !showStatusDialog.reportId) {
      return null;
    }

    const getStatusText = (status: Report['status']) => {
      switch (status) {
        case 'PENDING': return 'Pending';
        case 'IN_PROGRESS': return 'In Progress';
        case 'RESOLVED': return 'Resolved';
        case 'DISMISSED': return 'Dismissed';
        default: return status;
      }
    };

    const getStatusColor = (status: Report['status']) => {
      switch (status) {
        case 'RESOLVED': return 'text-green-400';
        case 'IN_PROGRESS': return 'text-blue-400';
        case 'DISMISSED': return 'text-neutral-400';
        case 'PENDING': return 'text-amber-400';
        default: return 'text-neutral-400';
      }
    };

    const getButtonColor = (status: Report['status']) => {
      switch (status) {
        case 'RESOLVED': return 'bg-green-600 hover:bg-green-700 text-white';
        case 'IN_PROGRESS': return 'bg-blue-600 hover:bg-blue-700 text-white';
        case 'DISMISSED': return 'bg-neutral-600 hover:bg-neutral-700 text-white';
        case 'PENDING': return 'bg-amber-600 hover:bg-amber-700 text-white';
        default: return 'bg-neutral-600 hover:bg-neutral-700 text-white';
      }
    };

    const statusText = getStatusText(showStatusDialog.newStatus);
    const isUpdating = updatingStatus[showStatusDialog.reportId];

    return (
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4"
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            setShowStatusDialog({ show: false, reportId: null, newStatus: null });
          }
        }}
      >
        <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6 max-w-md w-full animate-fade-in">
          <h3 className="text-xl font-semibold text-white mb-3">Confirm Status Update</h3>
          <p className="text-neutral-300 mb-6">
            Are you sure you want to mark this report as{' '}
            <span className={`font-medium ${getStatusColor(showStatusDialog.newStatus)}`}>
              {statusText}
            </span>?
            <span className="block mt-2 text-sm text-neutral-400">
              This action will be recorded and cannot be undone.
            </span>
          </p>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowStatusDialog({ show: false, reportId: null, newStatus: null })}
              disabled={isUpdating}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-neutral-700 hover:bg-neutral-600 text-white transition-colors disabled:opacity-50"
              style={{ backgroundColor: '#404040', color: '#ffffff' }}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirmStatusUpdate}
              disabled={isUpdating}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${getButtonColor(showStatusDialog.newStatus)} ${isUpdating ? 'opacity-50 cursor-not-allowed' : ''}`}
              style={(() => {
                const status = showStatusDialog.newStatus;
                const colorMap: Record<string, string> = {
                  'RESOLVED': '#16a34a', // green-600
                  'IN_PROGRESS': '#2563eb', // blue-600
                  'DISMISSED': '#d97706', // amber-600
                  'PENDING': '#d97706', // amber-600
                };
                return { backgroundColor: colorMap[status || ''] || '#525252', color: '#ffffff' };
              })()}
            >
              {isUpdating ? 'Updating...' : `Mark as ${statusText}`}
            </button>
          </div>
        </div>
      </div>
    );
  };

  if (status === 'loading') {
    return (
      <div className="flex items-center justify-center min-h-[60vh] bg-black">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (status === 'unauthenticated' || !allowedRoles.includes(session?.user?.role || '')) {
    if (status === 'unauthenticated') {
      router.push('/auth/signin');
    }
    return (
      <div className="flex items-center justify-center min-h-[60vh] bg-black text-white">
        <p>Unauthorized. Redirecting...</p>
      </div>
    );
  }

  return (
    <div className="p-4 max-w-7xl mx-auto">
      <StatusUpdateDialog />
      {isLoading && (
        <div className="fixed inset-0 z-40 flex flex-col items-center justify-center gap-4 bg-black/70 backdrop-blur-sm">
          <div className="h-16 w-16 rounded-full border-4 border-blue-500/40 border-t-blue-500 animate-spin" />
          <p className="text-neutral-200 font-medium">Loading reports...</p>
        </div>
      )}

      <div className="flex flex-col gap-2 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-foreground">{departmentName || 'Department'} Dashboard</h1>
        </div>
        <div className="text-sm text-muted-foreground">
          Logged in as <span className="font-medium text-foreground">{session?.user?.name}</span>
          {departmentName && <span className="ml-1">({departmentName})</span>}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Total Reports', value: metrics.total },
          { label: 'Pending', value: metrics.pending },
          { label: 'In Progress', value: metrics.inProgress },
          { label: 'Resolved', value: metrics.resolved },
        ].map((card) => (
          <div key={card.label} className="bg-neutral-900/50 border border-neutral-800 rounded-xl p-4">
            <p className="text-sm text-neutral-400">{card.label}</p>
            <p className="text-2xl font-semibold text-neutral-50">{card.value}</p>
          </div>
        ))}
      </div>

      <div className="bg-card rounded-xl p-6 mb-8 border border-border">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex flex-col md:flex-row gap-3">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'ALL' | Report['type'])}
              className="px-4 py-2 rounded-lg border border-border bg-background text-foreground focus:ring-2 focus:ring-primary/50 focus:outline-none"
            >
              <option value="ALL">All Types</option>
              <option value="EMERGENCY">Emergency</option>
              <option value="NON_EMERGENCY">Non-Emergency</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'ALL' | Report['status'])}
              className="px-4 py-2 rounded-lg border border-border bg-background text-foreground focus:ring-2 focus:ring-primary/50 focus:outline-none"
            >
              <option value="ALL">All Statuses</option>
              <option value="PENDING">Pending</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="RESOLVED">Resolved</option>
              <option value="DISMISSED">Dismissed</option>
            </select>
          </div>
          <div className="text-sm text-muted-foreground">
            Showing {filteredReports.length} {filteredReports.length === 1 ? 'report' : 'reports'}
          </div>
        </div>
      </div>

      <div className="grid gap-4">
        {filteredReports.length === 0 ? (
          <div className="text-center py-12 bg-neutral-900/50 backdrop-blur-sm rounded-xl p-6 border border-neutral-800">
            <div className="mx-auto w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-neutral-200 mb-1">No reports found</h3>
            <p className="text-neutral-400">Adjust filters or check back later.</p>
          </div>
        ) : (
          filteredReports.map((report) => (
            <div key={report.id} className="bg-neutral-900/50 backdrop-blur-sm rounded-xl p-6 border border-neutral-800 hover:border-neutral-700 transition-all">
              <div className="flex justify-between items-start gap-6">
                <div className="space-y-4 flex-1">
                  <div className="flex flex-wrap items-center gap-3">
                    <h2 className="text-lg font-medium text-neutral-200">{report.title}</h2>
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(report.status)}`}>
                      {report.status.replace('_', ' ')}
                    </span>
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${getTypeColor(report.type)}`}>
                      {report.type.replace('_', ' ')}
                    </span>
                    {sentiments[report.id] && (
                      <span className={`ml-auto px-3 py-1 rounded-full text-xs font-medium ${sentiments[report.id] === 'POSITIVE' ? 'bg-green-500/10 text-green-500 border border-green-500/20' :
                          sentiments[report.id] === 'NEGATIVE' ? 'bg-red-500/10 text-red-500 border border-red-500/20' :
                            'bg-blue-500/10 text-blue-500 border border-blue-500/20'
                        }`}>
                        {String(sentiments[report.id]).toLowerCase()}
                      </span>
                    )}
                  </div>

                  {report.description && (
                    <p className="text-neutral-400 text-sm">
                      {report.description.length > 200
                        ? `${report.description.substring(0, 200)}...`
                        : report.description}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-4 text-sm text-neutral-400">
                    <span>Reported by: {report.reporterName || 'Anonymous'}</span>
                    {report.location && <span>Location: {report.location}</span>}
                    <span>{formatDate(report.createdAt)}</span>
                  </div>

                  {/*@ts-ignore */}
                  {report.image && (
                    <div className="mt-2">
                      <img
                        // @ts-ignore
                        src={report.image}
                        alt="Report"
                        className="rounded-lg border border-neutral-800 max-w-md max-h-48 object-cover"
                      />
                    </div>
                  )}
                </div>

                <div className="flex flex-col items-end gap-3 min-w-[220px]">
                  <div className="flex items-center gap-3 w-full">
                    <Link
                      href={`/dashboard/department/reports/${report.reportId}`}
                      className="inline-flex flex-shrink-0 items-center px-3 py-1.5 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                    >
                      View Details
                    </Link>
                    <select
                      value={report.status}
                      disabled={updatingStatus[report.reportId]}
                      onChange={(event) => updateStatus(report.reportId, event.target.value as Report['status'])}
                      className="flex-1 px-3 py-1.5 text-sm rounded-lg border border-border bg-background text-foreground"
                    >
                      {['PENDING', 'IN_PROGRESS', 'RESOLVED', 'DISMISSED'].map((statusOption) => (
                        <option key={statusOption} value={statusOption}>
                          {statusOption.replace('_', ' ')}
                        </option>
                      ))}
                    </select>
                  </div>
                  {updatingStatus[report.reportId] && (
                    <div className="text-xs text-blue-400">Updating status...</div>
                  )}

                  <div className="text-xs text-neutral-500 mt-2 text-right space-y-1">
                    <div>ID: {report.reportId}</div>
                    {report.departmentName && <div>Dept: {report.departmentName}</div>}
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
