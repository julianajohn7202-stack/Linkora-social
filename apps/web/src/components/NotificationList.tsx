"use client";

import Link from "next/link";
import type { Notification } from "@/contexts/NotificationsContext";

const POST_ID_PATTERN = /^[1-9]\d*$/;
const STELLAR_ADDRESS_PATTERN = /^G[A-Z2-7]{55}$/;

export type NotificationRoute =
  | { kind: "post"; href: `/posts/${string}` }
  | { kind: "profile"; href: `/profile/${string}` };

export function buildPostRoute(postId: unknown): NotificationRoute | null {
  if (typeof postId !== "number" && typeof postId !== "string") return null;
  const value = String(postId);
  if (!POST_ID_PATTERN.test(value)) return null;
  return { kind: "post", href: `/posts/${value}` };
}

export function buildProfileRoute(address: unknown): NotificationRoute | null {
  if (typeof address !== "string" || !STELLAR_ADDRESS_PATTERN.test(address)) return null;
  return { kind: "profile", href: `/profile/${address}` };
}

function truncateAddress(addr: string): string {
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

export function NotificationUnavailable({ label = "Target unavailable" }: { label?: string }) {
  return (
    <span className="font-medium text-[var(--text-muted)]" data-testid="notification-unavailable" title={label}>
      {label}
    </span>
  );
}

export function buildNotificationMessage(notification: Notification): React.ReactNode {
  const profileRoute = buildProfileRoute(notification.actor);
  const actor = truncateAddress(notification.actor);
  const { type, postId, proposalId, parameter, amountXlm, excerpt } = notification;

  const actorLink = profileRoute ? (
    <Link href={profileRoute.href} className="font-medium text-violet-400 hover:underline">
      @{actor}
    </Link>
  ) : (
    <span className="font-medium text-[var(--text-muted)]">@{actor}</span>
  );

  const postRoute = buildPostRoute(postId);
  const postRef = postRoute ? (
    <Link href={postRoute.href} className="font-medium text-violet-400 hover:underline">
      {excerpt ? `"${excerpt}"` : `post #${postId}`}
    </Link>
  ) : (
    <NotificationUnavailable label="this post" />
  );

  switch (type) {
    case "follow":
      return <>{actorLink} started following you</>;
    case "like":
      return <>{actorLink} liked your post — {postRef}</>;
    case "tip":
      return <>{actorLink} tipped {amountXlm ?? "?"} XLM on {postRef}</>;
    case "governance":
      return (
        <>
          {actorLink}{" "}
          {parameter ? `executed proposal for ${parameter}` : "created a new governance proposal"} —{" "}
          {typeof proposalId === "number" && Number.isInteger(proposalId) && proposalId >= 0 ? (
            <Link href="/governance" className="font-medium text-violet-400 hover:underline">
              view proposal #{proposalId}
            </Link>
          ) : (
            <NotificationUnavailable label="proposal unavailable" />
          )}
        </>
      );
    default:
      return <NotificationUnavailable label="Unsupported notification" />;
  }
}
