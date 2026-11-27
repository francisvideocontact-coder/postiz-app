import { Type } from 'class-transformer';
import {
  IsArray,
  IsDefined,
  IsIn,
  IsNumber,
  IsString,
  Max,
  Min,
  ValidateNested,
  IsOptional,
} from 'class-validator';
import { JSONSchema } from 'class-validator-jsonschema';

export class Collaborators {
  @IsDefined()
  @IsString()
  label: string;
}

export class InstagramAudio {
  @IsDefined()
  @IsString()
  id: string;

  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  artist?: string;

  @IsOptional()
  @IsString()
  image?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  audio_volume?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  video_volume?: number;
}
export class InstagramDto {
  @IsIn(['post', 'story'])
  @IsDefined()
  post_type: 'post' | 'story';

  @IsOptional()
  is_trial_reel?: boolean;

  @IsIn(['MANUAL', 'SS_PERFORMANCE'])
  @IsOptional()
  graduation_strategy?: 'MANUAL' | 'SS_PERFORMANCE';

  // Studio Caillou: once the post is live, its first media is also published
  // as a story (see instagram.story.ts)
  @IsOptional()
  @JSONSchema({
    description:
      'When true and post_type is post, the first media of the post is also published as a story as soon as the post is live (the reel video for a reel, the first image for a carousel). Ignored for stories and trial reels. A story video is limited to 60 seconds by Instagram.',
  })
  also_story?: boolean;

  // Studio Caillou: a reel over 60 s or 100 MB is refused as a story by
  // Instagram, the publish skill then uploads a cut story version
  @IsOptional()
  @JSONSchema({
    description:
      'Optional uploaded media ({ id, path }) used for the story of also_story instead of the first media of the post, for a reel longer than 60 seconds or heavier than 100 MB.',
  })
  story_media?: { id?: string; path: string };

  @Type(() => Collaborators)
  @ValidateNested({ each: true })
  @IsArray()
  @IsOptional()
  collaborators: Collaborators[];

  @Type(() => InstagramAudio)
  @ValidateNested()
  @IsOptional()
  audio?: InstagramAudio;
}
