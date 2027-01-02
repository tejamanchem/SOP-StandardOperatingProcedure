export const API_ORIGIN = (import.meta.env.VITE_API_ORIGIN || '').replace(/\/$/, '');
const API_BASE = `${API_ORIGIN}/api/v1`;

/**
 * Resolves relative asset paths (e.g. /uploads/...) against VITE_API_ORIGIN
 * so uploaded evidence photos and avatars load properly inside the mobile APK
 * and when the frontend is hosted on a different domain than the backend.
 */
export function resolveAssetUrl(url?: string): string {
  if (!url) return '';
  if (/^(https?:|data:|blob:)/i.test(url)) return url;
  return `${API_ORIGIN}${url.startsWith('/') ? '' : '/'}${url}`;
}

function getAuthHeader(): Record<string, string> {
  const token = localStorage.getItem('avani_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function handleResponse<T>(res: Response): Promise<T> {
  const raw = await res.text();
  const trimmed = raw.trim();
  const isHtml = /^<!doctype/i.test(trimmed) || /^<html/i.test(trimmed);

  let data: any = null;
  if (trimmed && !isHtml) {
    try {
      data = JSON.parse(trimmed);
    } catch {
      data = null;
    }
  }

  if (!res.ok) {
    if (isHtml) {
      throw new Error(`API server returned an unexpected response (HTTP ${res.status}). Please verify the backend is running and up to date.`);
    }
    throw new Error(data?.message || `Request failed with status ${res.status}`);
  }

  if (isHtml || data === null) {
    throw new Error('Received an invalid non-JSON response from server. Please check API connection.');
  }

  return data as T;
}

export const api = {
  // Auth
  async login(email: string, password: string) {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    return handleResponse<any>(res);
  },

  async getMe() {
    const res = await fetch(`${API_BASE}/auth/me`, {
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any>(res);
  },

  async getAssignableStaff(storeId?: string) {
    const query = storeId ? `?storeId=${storeId}` : '';
    const res = await fetch(`${API_BASE}/stores/staff/assignable${query}`, {
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any>(res);
  },

  async clockIn() {
    const res = await fetch(`${API_BASE}/auth/shift/clock-in`, {
      method: 'POST',
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any>(res);
  },

  async clockOut() {
    const res = await fetch(`${API_BASE}/auth/shift/clock-out`, {
      method: 'POST',
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any>(res);
  },

  // Stores
  async getStores() {
    const res = await fetch(`${API_BASE}/stores`, {
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any>(res);
  },

  async getStoreDetails(storeId: string) {
    const res = await fetch(`${API_BASE}/stores/${storeId}`, {
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any>(res);
  },

  // SOPs
  async getSOPs(params?: { category?: string; priority?: string; search?: string }) {
    const query = new URLSearchParams(params as any).toString();
    const res = await fetch(`${API_BASE}/sops${query ? `?${query}` : ''}`, {
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any>(res);
  },

  async createSOP(sopData: any) {
    const res = await fetch(`${API_BASE}/sops`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(sopData),
    });
    return handleResponse<any>(res);
  },

  // Tasks
  async getMyTasks() {
    const res = await fetch(`${API_BASE}/tasks/my-tasks`, {
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any>(res);
  },

  async getStoreTasks(params?: { status?: string; departmentId?: string; isOverdue?: boolean; priority?: string }) {
    const query = new URLSearchParams(params as any).toString();
    const res = await fetch(`${API_BASE}/tasks/store-overview${query ? `?${query}` : ''}`, {
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any>(res);
  },

  async getTaskById(taskId: string) {
    const res = await fetch(`${API_BASE}/tasks/${taskId}`, {
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any>(res);
  },

  async assignTask(taskData: {
    sopDefinitionId: string;
    assignedUserId: string;
    storeId?: string;
    departmentId?: string;
    customCompletionMinutes?: number;
  }) {
    const res = await fetch(`${API_BASE}/tasks/assign`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(taskData),
    });
    return handleResponse<any>(res);
  },

  async acknowledgeTask(taskId: string) {
    const res = await fetch(`${API_BASE}/tasks/${taskId}/acknowledge`, {
      method: 'POST',
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any>(res);
  },

  async submitTask(taskId: string, payload: {
    checklistAnswers: Record<string, boolean>;
    checklistPhotos?: Record<string, string[]>;
    photoEvidenceUrls: string[];
    employeeNotes?: string;
  }) {
    const res = await fetch(`${API_BASE}/tasks/${taskId}/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(payload),
    });
    return handleResponse<any>(res);
  },

  async uploadPhoto(file: File) {
    const formData = new FormData();
    formData.append('photo', file);
    const res = await fetch(`${API_BASE}/tasks/upload-photo`, {
      method: 'POST',
      headers: { ...getAuthHeader() },
      body: formData,
    });
    return handleResponse<any>(res);
  },

  async uploadVoiceNote(blob: Blob, filename = 'voice-note.webm') {
    const formData = new FormData();
    formData.append('audio', blob, filename);
    const res = await fetch(`${API_BASE}/tasks/upload-voice`, {
      method: 'POST',
      headers: { ...getAuthHeader() },
      body: formData,
    });
    return handleResponse<any>(res);
  },

  async addTaskComment(
    taskId: string,
    payload: { text?: string; voiceUrl?: string; voiceDurationSec?: number }
  ) {
    const res = await fetch(`${API_BASE}/tasks/${taskId}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(payload),
    });
    return handleResponse<any>(res);
  },

  async deleteTaskComment(taskId: string, commentId: string) {
    const res = await fetch(`${API_BASE}/tasks/${taskId}/comments/${commentId}`, {
      method: 'DELETE',
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any>(res);
  },

  // Automated Daily SOP Schedules
  async getSchedules() {
    const res = await fetch(`${API_BASE}/schedules`, {
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any>(res);
  },

  async createSchedule(payload: {
    sopDefinitionId: string;
    storeId: string;
    name?: string;
    assignedUserIds: string[];
    runTime: string;
    daysOfWeek: number[];
    completionDeadlineMinutes: number;
    ackDeadlineMinutes?: number;
    priority?: string;
    isActive?: boolean;
  }) {
    const res = await fetch(`${API_BASE}/schedules`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(payload),
    });
    return handleResponse<any>(res);
  },

  async updateSchedule(id: string, payload: any) {
    const res = await fetch(`${API_BASE}/schedules/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(payload),
    });
    return handleResponse<any>(res);
  },

  async toggleSchedule(id: string) {
    const res = await fetch(`${API_BASE}/schedules/${id}/toggle`, {
      method: 'PATCH',
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any>(res);
  },

  async deleteSchedule(id: string) {
    const res = await fetch(`${API_BASE}/schedules/${id}`, {
      method: 'DELETE',
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any>(res);
  },

  async runScheduleNow(id: string) {
    const res = await fetch(`${API_BASE}/schedules/${id}/run-now`, {
      method: 'POST',
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any>(res);
  },

  // Internal Employee Messaging & Free WebRTC Voice Calling
  async getMessageContacts() {
    const res = await fetch(`${API_BASE}/messages/contacts`, {
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any>(res);
  },

  async getUnreadMessageCount() {
    const res = await fetch(`${API_BASE}/messages/unread-count`, {
      headers: { ...getAuthHeader() },
    });
    return handleResponse<{ success: boolean; count: number }>(res);
  },

  async getMessageThread(peerId: string) {
    const res = await fetch(`${API_BASE}/messages/thread/${peerId}`, {
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any>(res);
  },

  async sendDirectMessage(
    peerId: string,
    payload: { text?: string; voiceUrl?: string; voiceDurationSec?: number }
  ) {
    const res = await fetch(`${API_BASE}/messages/thread/${peerId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(payload),
    });
    return handleResponse<any>(res);
  },

  async deleteDirectMessage(messageId: string) {
    const res = await fetch(`${API_BASE}/messages/${messageId}`, {
      method: 'DELETE',
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any>(res);
  },

  async startVoiceCall(calleeId: string, offer: RTCSessionDescriptionInit) {
    const res = await fetch(`${API_BASE}/messages/calls/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ calleeId, offer }),
    });
    return handleResponse<any>(res);
  },

  async getIncomingCall() {
    const res = await fetch(`${API_BASE}/messages/calls/incoming`, {
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any>(res);
  },

  async getCallStatus(callId: string) {
    const res = await fetch(`${API_BASE}/messages/calls/${callId}`, {
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any>(res);
  },

  async answerVoiceCall(callId: string, answer: RTCSessionDescriptionInit) {
    const res = await fetch(`${API_BASE}/messages/calls/${callId}/answer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ answer }),
    });
    return handleResponse<any>(res);
  },

  async sendIceCandidate(callId: string, candidate: RTCIceCandidateInit) {
    const res = await fetch(`${API_BASE}/messages/calls/${callId}/candidate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ candidate }),
    });
    return handleResponse<any>(res);
  },

  async endVoiceCall(callId: string, reason: 'ENDED' | 'DECLINED' = 'ENDED') {
    const res = await fetch(`${API_BASE}/messages/calls/${callId}/end`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ reason }),
    });
    return handleResponse<any>(res);
  },

  async reviewTask(
    taskId: string,
    decision: 'APPROVED' | 'REJECTED' | 'CORRECTION_REQUIRED',
    remarks: string,
    voiceUrl?: string,
    voiceDurationSec?: number,
    fixItemIds?: string[]
  ) {
    const res = await fetch(`${API_BASE}/tasks/${taskId}/review`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ decision, remarks, voiceUrl, voiceDurationSec, fixItemIds }),
    });
    return handleResponse<any>(res);
  },

  async manualApproveTask(taskId: string, remarks?: string) {
    const res = await fetch(`${API_BASE}/tasks/${taskId}/manual-approve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ remarks }),
    });
    return handleResponse<any>(res);
  },

  async reassignTask(taskId: string, newUserId: string) {
    const res = await fetch(`${API_BASE}/tasks/${taskId}/reassign`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ newUserId }),
    });
    return handleResponse<any>(res);
  },

  // Profile Management
  async updateProfile(profileData: {
    fullName?: string;
    email?: string;
    phone?: string;
    jobTitle?: string;
    avatarUrl?: string;
    notificationPreferences?: any;
  }) {
    const res = await fetch(`${API_BASE}/auth/profile`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(profileData),
    });
    return handleResponse<any>(res);
  },

  async uploadAvatar(file: File) {
    const formData = new FormData();
    formData.append('avatar', file);
    const res = await fetch(`${API_BASE}/auth/avatar`, {
      method: 'POST',
      headers: { ...getAuthHeader() },
      body: formData,
    });
    return handleResponse<any>(res);
  },

  // Notifications
  async getNotifications(params?: { isRead?: boolean; type?: string; search?: string; page?: number; limit?: number }) {
    const query = new URLSearchParams(params as any).toString();
    const res = await fetch(`${API_BASE}/notifications${query ? `?${query}` : ''}`, {
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any>(res);
  },

  async getUnreadNotificationCount() {
    const res = await fetch(`${API_BASE}/notifications/unread-count`, {
      headers: { ...getAuthHeader() },
    });
    return handleResponse<{ success: boolean; count: number }>(res);
  },

  async markNotificationAsRead(id: string) {
    const res = await fetch(`${API_BASE}/notifications/${id}/read`, {
      method: 'PATCH',
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any>(res);
  },

  async markAllNotificationsAsRead() {
    const res = await fetch(`${API_BASE}/notifications/read-all`, {
      method: 'PATCH',
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any>(res);
  },

  async deleteNotification(id: string) {
    const res = await fetch(`${API_BASE}/notifications/${id}`, {
      method: 'DELETE',
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any>(res);
  },

  async registerPushToken(token: string) {
    const res = await fetch(`${API_BASE}/notifications/register-token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ token }),
    });
    return handleResponse<any>(res);
  },

  async unregisterPushToken(token: string) {
    const res = await fetch(`${API_BASE}/notifications/unregister-token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ token }),
    });
    return handleResponse<any>(res);
  },

  // Dashboard
  async getDashboardMetrics() {
    const res = await fetch(`${API_BASE}/dashboard/metrics`, {
      headers: { ...getAuthHeader() },
    });
    return handleResponse<any>(res);
  },
};
