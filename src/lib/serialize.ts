import type { Platform, PostStatus } from "@/db/schema";
import { postMediaSrc } from "./media";
import type { PostRow } from "./data";

export type ClientPost = {
  id: string;
  title: string;
  caption: string;
  hashtags: string[];
  platforms: Platform[];
  status: PostStatus;
  scheduledAt: string | null;
  publishedAt: string | null;
  updatedAt: string;
  mediaSrc: string | null;
  mediaThumb: string | null;
  mediaKind: "image" | "video";
  campaignId: string | null;
  campaignTitle: string | null;
  campaignColor: string | null;
  failureReason: string | null;
  metrics: { reach: number; impressions: number; engagement: number; clicks: number } | null;
  authorName: string | null;
};

export function toClientPost(post: PostRow): ClientPost {
  return {
    id: post.id,
    title: post.title,
    caption: post.caption,
    hashtags: post.hashtags,
    platforms: post.platforms,
    status: post.status,
    scheduledAt: post.scheduledAt ? post.scheduledAt.toISOString() : null,
    publishedAt: post.publishedAt ? post.publishedAt.toISOString() : null,
    updatedAt: post.updatedAt.toISOString(),
    mediaSrc: postMediaSrc(post),
    mediaThumb: post.mediaThumb ?? postMediaSrc(post),
    mediaKind: post.mediaKind,
    campaignId: post.campaignId,
    campaignTitle: post.campaignTitle,
    campaignColor: post.campaignColor,
    failureReason: post.failureReason,
    metrics: post.metrics,
    authorName: post.authorName,
  };
}

export type ClientEvent = {
  id: string;
  postId: string;
  action: string;
  message: string;
  actorName: string;
  createdAt: string;
};
