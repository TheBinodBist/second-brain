import { Model } from '@nozbe/watermelondb';
import { date, readonly, text } from '@nozbe/watermelondb/decorators';

export default class Bookmark extends Model {
  static table = 'bookmarks';

  @text('title') title: string;
  @text('url') url: string;
  @text('category') category: string;
  @readonly @date('created_at') createdAt: Date;
  @readonly @date('updated_at') updatedAt: Date;
}
