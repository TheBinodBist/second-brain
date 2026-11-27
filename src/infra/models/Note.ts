import { Model } from '@nozbe/watermelondb';
import { date, field, readonly, text } from '@nozbe/watermelondb/decorators';

export default class Note extends Model {
  static table = 'notes';

  @text('title') title: string;
  @text('content') content: string;
  @text('category') category: string;
  @field('is_pinned') isPinned: boolean;
  @readonly @date('created_at') createdAt: Date;
  @readonly @date('updated_at') updatedAt: Date;
}
