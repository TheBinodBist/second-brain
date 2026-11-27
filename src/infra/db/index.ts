import { Database } from "@nozbe/watermelondb";
import SQLiteAdapter from "@nozbe/watermelondb/adapters/sqlite";

import Task from "../models/Task";
import Note from "../models/Note";
import Bookmark from "../models/Bookmark";
import { schema } from "../schemas/schema";
import { migrations } from "./migrations";

const adapter = new SQLiteAdapter({
  dbName: "second_brain",
  schema,
  migrations,
  jsi: true,

  onSetUpError: (error) => {
    console.error("Database failed to load:", error);
  },
});

export const database = new Database({
  adapter,
  modelClasses: [Task, Note, Bookmark],
});
