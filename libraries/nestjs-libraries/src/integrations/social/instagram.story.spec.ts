// Studio Caillou: tests of the Instagram "also publish as a story" helper.
// The repository has no jest project for the providers, so this file runs with
// the Node test runner (type stripping, Node 23.6 or later):
//   node --test libraries/nestjs-libraries/src/integrations/social/instagram.story.spec.ts
// It is excluded from every build by the `**/*spec.ts` pattern.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { instagramStoryFollowUp, storyIdOf } from './instagram.story.ts';

const carousel = (settings: any = {}, extra: any = {}) => ({
  id: 'post1',
  parentPostId: null,
  settings: { post_type: 'post', also_story: true, ...settings },
  media: [
    { id: 'm1', path: 'https://cdn.test/slide-1.jpg', alt: 'first slide' },
    { id: 'm2', path: 'https://cdn.test/slide-2.jpg' },
    { id: 'm3', path: 'https://cdn.test/slide-3.jpg' },
  ],
  ...extra,
});

const reel = (settings: any = {}) => ({
  id: 'post2',
  parentPostId: null,
  settings: { post_type: 'post', also_story: true, ...settings },
  media: [
    {
      id: 'v1',
      path: 'https://cdn.test/reel.mp4',
      thumbnail: 'https://cdn.test/cover.jpg',
    },
  ],
});

test('a carousel gives a story with its first image only', () => {
  const story = instagramStoryFollowUp(carousel());
  assert.ok(story);
  assert.deepEqual(story.media, [
    { id: 'm1', path: 'https://cdn.test/slide-1.jpg' },
  ]);
});

test('a reel gives a story with the reel video itself', () => {
  const story = instagramStoryFollowUp(reel());
  assert.ok(story);
  assert.deepEqual(story.media, [
    { id: 'v1', path: 'https://cdn.test/reel.mp4' },
  ]);
});

test('a single image post gives a story with that image', () => {
  const story = instagramStoryFollowUp({
    id: 'post3',
    settings: { post_type: 'post', also_story: true },
    media: [{ id: 'i1', path: 'https://cdn.test/one.jpg' }],
  });
  assert.deepEqual(story?.media, [
    { id: 'i1', path: 'https://cdn.test/one.jpg' },
  ]);
});

test('the flag arrives as a boolean or as text depending on the door', () => {
  assert.ok(instagramStoryFollowUp(carousel({ also_story: true })));
  assert.ok(instagramStoryFollowUp(carousel({ also_story: 'true' })));
  assert.ok(instagramStoryFollowUp(carousel({ also_story: 'TRUE' })));
  assert.equal(instagramStoryFollowUp(carousel({ also_story: false })), undefined);
  assert.equal(instagramStoryFollowUp(carousel({ also_story: 'false' })), undefined);
  assert.equal(instagramStoryFollowUp(carousel({ also_story: '' })), undefined);
  assert.equal(instagramStoryFollowUp(carousel({ also_story: 1 })), undefined);
  assert.equal(
    instagramStoryFollowUp(carousel({ also_story: undefined })),
    undefined
  );
});

test('without the flag, nothing is asked (the behaviour before caillou4)', () => {
  assert.equal(
    instagramStoryFollowUp({
      id: 'post4',
      settings: { post_type: 'post' },
      media: [{ id: 'i1', path: 'https://cdn.test/one.jpg' }],
    }),
    undefined
  );
});

test('a story never asks for a story', () => {
  assert.equal(
    instagramStoryFollowUp(carousel({ post_type: 'story' })),
    undefined
  );
});

test('a trial reel never asks for a story', () => {
  assert.equal(instagramStoryFollowUp(reel({ is_trial_reel: true })), undefined);
  assert.equal(
    instagramStoryFollowUp(reel({ is_trial_reel: 'true' })),
    undefined
  );
  assert.ok(instagramStoryFollowUp(reel({ is_trial_reel: false })));
  assert.ok(instagramStoryFollowUp(reel({ is_trial_reel: 'false' })));
});

test('a comment never asks for a story', () => {
  assert.equal(
    instagramStoryFollowUp(carousel({}, { parentPostId: 'post0' })),
    undefined
  );
});

test('a post without a usable media asks for nothing', () => {
  assert.equal(instagramStoryFollowUp(carousel({}, { media: [] })), undefined);
  assert.equal(
    instagramStoryFollowUp(carousel({}, { media: undefined })),
    undefined
  );
  assert.equal(
    instagramStoryFollowUp(carousel({}, { media: [{ id: 'm0' }, { id: 'm1', path: '' }] })),
    undefined
  );
});

test('the first media that has a path is used', () => {
  const story = instagramStoryFollowUp(
    carousel({}, { media: [{ id: 'm0' }, { id: 'm1', path: 'https://cdn.test/a.jpg' }] })
  );
  assert.deepEqual(story?.media, [{ id: 'm1', path: 'https://cdn.test/a.jpg' }]);
});

test('the story settings are built from scratch, nothing is copied from the post', () => {
  const story = instagramStoryFollowUp(
    carousel({
      collaborators: [{ label: 'studiocaillou' }],
      audio: { id: 'a1' },
      graduation_strategy: 'MANUAL',
      'plug--x--active': true,
    })
  );
  assert.deepEqual(story?.settings, { post_type: 'story' });
});

test('the story id is derived from the post id, the same at every call', () => {
  assert.equal(storyIdOf('post1'), 'post1-story');
  assert.equal(instagramStoryFollowUp(carousel())?.id, 'post1-story');
  assert.equal(instagramStoryFollowUp(carousel())?.id, 'post1-story');
});

test('the story it asks for never asks for another one (no loop)', () => {
  const story = instagramStoryFollowUp(carousel())!;
  assert.equal(
    instagramStoryFollowUp({
      id: story.id,
      parentPostId: null,
      settings: story.settings,
      media: story.media,
    }),
    undefined
  );
});

// A reel over 60 s or 100 MB is refused as a story by Instagram: the publish
// skill cuts a story version and sends it in story_media.
test('a story version in story_media replaces the first media', () => {
  const story = instagramStoryFollowUp(
    reel({ story_media: { id: 's1', path: 'https://cdn.test/reel-story.mp4' } })
  );
  assert.deepEqual(story?.media, [
    { id: 's1', path: 'https://cdn.test/reel-story.mp4' },
  ]);
  assert.deepEqual(story?.settings, { post_type: 'story' });
});

test('a story_media without a path is ignored, the first media is used', () => {
  for (const story_media of [{ id: 's1' }, { id: 's1', path: '' }, 'x', null]) {
    assert.deepEqual(instagramStoryFollowUp(reel({ story_media }))?.media, [
      { id: 'v1', path: 'https://cdn.test/reel.mp4' },
    ]);
  }
});

test('a trial reel with a story version still never asks for a story', () => {
  assert.equal(
    instagramStoryFollowUp(
      reel({
        is_trial_reel: true,
        story_media: { id: 's1', path: 'https://cdn.test/reel-story.mp4' },
      })
    ),
    undefined
  );
});

test('a missing post, id or settings never throws', () => {
  assert.equal(instagramStoryFollowUp(undefined as any), undefined);
  assert.equal(instagramStoryFollowUp(null as any), undefined);
  assert.equal(instagramStoryFollowUp({} as any), undefined);
  assert.equal(
    instagramStoryFollowUp({ id: '', settings: { also_story: true }, media: [{ path: 'x' }] } as any),
    undefined
  );
  assert.equal(
    instagramStoryFollowUp({ id: 'p', settings: null, media: [{ path: 'x' }] } as any),
    undefined
  );
});
