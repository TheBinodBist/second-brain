import { Model } from '@nozbe/watermelondb';
import { date, field, readonly, text, writer } from '@nozbe/watermelondb/decorators';

export default class Task extends Model {
  static table = 'tasks';

  @text('title') title: string;
  @field('is_done') isDone: boolean;
  @readonly @date('created_at') createdAt: Date;
  @readonly @date('updated_at') updatedAt: Date;

  @writer async toggle() {
    await this.update((task) => {
      task.isDone = !task.isDone;
    });
  }

  @writer async remove() {
    await this.markAsDeleted(); // soft delete, so sync can pick it up
  }
}