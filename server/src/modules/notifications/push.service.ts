import crypto from 'crypto';
import { Types } from 'mongoose';
import { User } from '../../models/User.js';

interface ServiceAccount {
  project_id: string;
  client_email: string;
  private_key: string;
}

let cachedAccessToken: { token: string; expiresAt: number } | null = null;

function getServiceAccount(): ServiceAccount | null {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw || !raw.trim()) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed.project_id || !parsed.client_email || !parsed.private_key) return null;
    return parsed;
  } catch (err) {
    console.error('[Push] Invalid FIREBASE_SERVICE_ACCOUNT_JSON:', err);
    return null;
  }
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

async function getGoogleAccessToken(sa: ServiceAccount): Promise<string | null> {
  if (cachedAccessToken && cachedAccessToken.expiresAt > Date.now() + 60_000) {
    return cachedAccessToken.token;
  }
  const now = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claimSet = base64UrlEncode(
    JSON.stringify({
      iss: sa.client_email,
      scope: 'https://www.googleapis.com/auth/firebase.messaging',
      aud: 'https://oauth2.googleapis.com/token',
      iat: now,
      exp: now + 3600,
    })
  );
  const unsignedJwt = `${header}.${claimSet}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(unsignedJwt);
  const signature = base64UrlEncode(signer.sign(sa.private_key.replace(/\\n/g, '\n')));
  const assertion = `${unsignedJwt}.${signature}`;

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  });
  if (!res.ok) {
    console.error('[Push] Failed to obtain FCM OAuth token:', res.status, await res.text());
    return null;
  }
  const data: any = await res.json();
  cachedAccessToken = {
    token: data.access_token,
    expiresAt: Date.now() + (data.expires_in || 3600) * 1000,
  };
  return data.access_token;
}

/**
 * Sends a Firebase Cloud Messaging (HTTP v1) push notification to all registered
 * Android device tokens for a user when FIREBASE_SERVICE_ACCOUNT_JSON is set.
 * Safely no-ops when Firebase is not yet configured.
 */
export async function sendPushToUser(
  userId: Types.ObjectId | string,
  payload: { title: string; body: string; data?: Record<string, string> }
): Promise<void> {
  const sa = getServiceAccount();
  if (!sa) return;

  try {
    const user = await User.findById(userId).select('pushTokens');
    const tokens = user?.pushTokens?.filter(Boolean) || [];
    if (tokens.length === 0) return;

    const accessToken = await getGoogleAccessToken(sa);
    if (!accessToken) return;

    const endpoint = `https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`;
    const invalidTokens: string[] = [];

    const isCall = payload.data?.type === 'INCOMING_CALL';
    const channelId = isCall ? 'avani_sop_calls_v1' : 'avani_sop_alerts_v2';

    await Promise.all(
      tokens.map(async (token) => {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            message: {
              token,
              notification: {
                title: payload.title,
                body: payload.body,
              },
              android: {
                priority: 'HIGH',
                ...(isCall ? { ttl: '45s' } : {}),
                notification: {
                  channel_id: channelId,
                  default_sound: true,
                  default_vibrate_timings: true,
                  notification_priority: isCall ? 'PRIORITY_MAX' : 'PRIORITY_HIGH',
                  visibility: 'PUBLIC',
                },
              },
              data: payload.data || {},
            },
          }),
        });

        if (!res.ok) {
          const text = await res.text();
          if (text.includes('UNREGISTERED') || text.includes('NOT_FOUND')) {
            invalidTokens.push(token);
          } else {
            console.error('[Push] FCM send failed:', res.status, text);
          }
        }
      })
    );

    if (invalidTokens.length > 0) {
      await User.findByIdAndUpdate(userId, { $pull: { pushTokens: { $in: invalidTokens } } });
    }
  } catch (err) {
    console.error('[Push] Unexpected push error:', err);
  }
}
