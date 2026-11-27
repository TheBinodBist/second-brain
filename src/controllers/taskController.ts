import { Q, type Database } from '@nozbe/watermelondb';
import Task from '../infra/models/Task';

export const observeTasks = (database: Database) =>
  database.get<Task>('tasks').query(Q.sortBy('created_at', Q.desc)).observe();

export async function createTask(database: Database, title: string) {
  const trimmedTitle = title.trim();
  if (!trimmedTitle) {
    throw new Error('A task title is required.');
  }

  await database.write(() =>
    database.get<Task>('tasks').create((task) => {
      task.title = trimmedTitle;
      task.isDone = false;
    }),
  );
}
