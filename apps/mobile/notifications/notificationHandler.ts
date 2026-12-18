import * as Notifications from "expo-notifications";
import { router } from "expo-router";
import { initDatabase, reconcileNotifications } from "../utils/db";
import { parseDeepLink } from "../utils/deepLinks";

// Configure how notifications are handled when the app is in the foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export interface NotificationPayload {
  type:
    | "NEW_FOLLOWER"
    | "TIP_RECEIVED"
    | "LIKE_RECEIVED"
    | "POOL_ACTIVITY"
    | "POST_REPORTED"
    | "REPORT_DISMISSED"
    | "POST_REMOVED_BY_MODERATION";
  followerAddress?: string;
  senderAddress?: string;
  amount?: string;
  asset?: string;
  poolId?: string;
  postId?: string;
  activityType?: string;
  reason?: string;
  moderatorNotes?: string;
  deepLink?: string;
}

/** Screen shown when a notification's payload can't be resolved to a specific route. */
const FALLBACK_ROUTE = "/(tabs)/explore";

export type NotificationRoute =
  | { type: "post"; path: `/post/${string}` }
  | { type: "profile"; path: `/profile/${string}` }
  | { type: "pool"; path: `/pools/${string}` }
  | { type: "dm"; path: `/dm/${string}` };

const POSITIVE_ID_PATTERN = /^[1-9]\d*$/;
const STELLAR_ADDRESS_PATTERN = /^G[A-Z2-7]{55}$/;

export function buildNotificationPostRoute(postId: unknown): NotificationRoute | null {
  if (typeof postId !== "string" && typeof postId !== "number") return null;
  const value = String(postId);
  return POSITIVE_ID_PATTERN.test(value) ? { type: "post", path: `/post/${value}` } : null;
}

export function buildNotificationProfileRoute(address: unknown): NotificationRoute | null {
  if (typeof address !== "string" || !STELLAR_ADDRESS_PATTERN.test(address)) return null;
  return { type: "profile", path: `/profile/${address}` };
}

export function buildNotificationPoolRoute(poolId: unknown): NotificationRoute | null {
  if (typeof poolId !== "string" && typeof poolId !== "number") return null;
  const value = String(poolId);
  return POSITIVE_ID_PATTERN.test(value) ? { type: "pool", path: `/pools/${value}` } : null;
}

function navigateToDeepLink(value?: string): boolean {
  if (!value) {
    return false;
  }

  const parsed = parseDeepLink(value);
  if (!parsed) {
    return false;
  }

  router.push(parsed.path as Parameters<typeof router.push>[0]);
  return true;
}

/**
 * Explicit notification type -> route fallback, used when `deepLink` is missing or
 * fails to parse. Centralized here so route-building logic doesn't drift between the
 * notification handler and `utils/deepLinks.ts`.
 */
function fallbackRouteFor(data: NotificationPayload): string | null {
  switch (data.type) {
    case "NEW_FOLLOWER":
      return buildNotificationProfileRoute(data.followerAddress)?.path ?? null;
    case "TIP_RECEIVED":
    case "LIKE_RECEIVED":
    case "POST_REPORTED":
    case "REPORT_DISMISSED":
    case "POST_REMOVED_BY_MODERATION":
      return buildNotificationPostRoute(data.postId)?.path ?? null;
    case "POOL_ACTIVITY":
      return buildNotificationPoolRoute(data.poolId)?.path ?? null;
    default:
      return null;
  }
}

/** Navigate to the screen a tapped notification should open, with a safe fallback. */
function navigateForNotification(data: NotificationPayload): void {
  if (navigateToDeepLink(data.deepLink)) {
    return;
  }

  const fallback = fallbackRouteFor(data);
  router.push((fallback ?? FALLBACK_ROUTE) as Parameters<typeof router.push>[0]);
}

async function cacheNotification(notification: Notifications.Notification): Promise<void> {
  const { request, date } = notification;
  const { body, title, data } = request.content;
  const type = data?.type;
  if (typeof type !== "string" || !request.identifier) return;
  await initDatabase();
  await reconcileNotifications([
    { id: request.identifier, type, body: body ?? title ?? "", read: false, createdAt: date },
  ]);
}

export function setupNotificationListeners() {
  // Listener for foreground notifications
  const notificationListener = Notifications.addNotificationReceivedListener((notification) => {
    void cacheNotification(notification).catch(() => {});
  });

  // Listener for notification taps (when user interacts with a notification)
  const responseListener = Notifications.addNotificationResponseReceivedListener((response) => {
    void cacheNotification(response.notification).catch(() => {});
    const data = response.notification.request.content.data as unknown as NotificationPayload;
    console.log("Notification response (tap) received:", data);

    if (!data || !data.type) {
      router.push(FALLBACK_ROUTE as Parameters<typeof router.push>[0]);
      return;
    }

    navigateForNotification(data);
  });

  return () => {
    notificationListener.remove();
    responseListener.remove();
  };
}
