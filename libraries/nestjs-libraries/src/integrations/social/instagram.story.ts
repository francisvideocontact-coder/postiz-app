// Studio Caillou: Instagram "also publish as a story".
// Once a post is confirmed live, PostsService.createFollowUpPost asks the
// provider whether one more post of the same channel is wanted; this file is
// the answer of Instagram. Its only import is a type (erased at run time), so
// it runs with the Node test runner (see instagram.story.spec.ts).
import type {
  FollowUpPost,
  FollowUpSource,
} from '@gitroom/nestjs-libraries/integrations/social/social.integrations.interface';

// Settings arrive as a boolean from the dashboard and may arrive as text from
// the public API or the MCP (same reading as SocialAbstract.assetBoolean).
const isTrue = (value: unknown): boolean =>
  typeof value === 'string' ? value.toLowerCase() === 'true' : value === true;

export const storyIdOf = (postId: string): string => `${postId}-story`;

export function instagramStoryFollowUp(
  post: FollowUpSource
): FollowUpPost | undefined {
  const settings = post?.settings || {};

  // a comment never triggers a story, and without an id nothing can be derived
  if (!post?.id || post.parentPostId) {
    return undefined;
  }

  if (!isTrue(settings.also_story)) {
    return undefined;
  }

  // a story never triggers a story
  if (settings.post_type === 'story') {
    return undefined;
  }

  // a trial reel is shown to non-followers first: a story would announce it
  // to the followers it is hidden from
  if (isTrue(settings.is_trial_reel)) {
    return undefined;
  }

  // a reel over 60 s or 100 MB is refused as a story by Instagram: the publish
  // skill then cuts a story version and sends it in story_media. Otherwise the
  // first media only: a story post with several media would publish one story
  // per media.
  const first = settings.story_media?.path
    ? settings.story_media
    : (post.media || []).find((m) => m?.path);
  if (!first?.path) {
    return undefined;
  }

  return {
    id: storyIdOf(post.id),
    // built from scratch: a copied also_story would loop, a copied
    // is_trial_reel would send trial_params on a STORIES container
    settings: { post_type: 'story' },
    media: [{ ...(first.id ? { id: first.id } : {}), path: first.path }],
  };
}
