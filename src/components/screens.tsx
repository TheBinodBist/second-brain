import { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useDatabase, withObservables } from '@nozbe/watermelondb/react';
import { router, useLocalSearchParams } from 'expo-router';
import type { Database } from '@nozbe/watermelondb';
import Bookmark from '../infra/models/Bookmark';
import Note from '../infra/models/Note';
import Task from '../infra/models/Task';
import * as contentController from '../controllers/contentController';
import * as taskController from '../controllers/taskController';
import {
  Chip,
  colors,
  Header,
  Icon,
  IconButton,
  Page,
  PrimaryButton,
  SectionHeading,
} from './ui';

function PageTitle({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <View style={screenStyles.pageTitle}>
      <Text style={screenStyles.title}>{title}</Text>
      {subtitle ? <Text style={screenStyles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

function HorizontalChips({
  options,
  selected,
  onSelect,
}: {
  options: string[];
  selected: string;
  onSelect: (value: string) => void;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={screenStyles.chipRow}
    >
      {options.map((option) => (
        <Chip
          key={option}
          label={option}
          selected={selected === option}
          onPress={() => onSelect(option)}
        />
      ))}
    </ScrollView>
  );
}

function ActivityRow({
  title,
  description,
  time,
  icon,
  tint,
  onPress,
}: {
  title: string;
  description: string;
  time: string;
  icon: string;
  tint: string;
  onPress?: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={screenStyles.activityRow}>
      <View style={[screenStyles.activityIcon, { backgroundColor: tint }]}>
        <Text style={screenStyles.activityEmoji}>{icon}</Text>
      </View>
      <View style={screenStyles.activityCopy}>
        <Text numberOfLines={1} style={screenStyles.rowTitle}>{title}</Text>
        <Text numberOfLines={1} style={screenStyles.rowDescription}>{description}</Text>
        <Text style={screenStyles.rowTime}>{time}</Text>
      </View>
      <Icon name="more" size={20} color={colors.faint} />
    </Pressable>
  );
}

export function WelcomeScreen() {
  return (
    <View style={screenStyles.welcome}>
      <View style={screenStyles.welcomeGlow} />
      <View style={screenStyles.welcomeMain}>
        <View style={screenStyles.logoCircle}>
          <Text style={screenStyles.logoEmoji}>🧠</Text>
        </View>
        <Text style={screenStyles.brandName}>Second Brain</Text>
        <Text style={screenStyles.welcomeTagline}>Capture. Organize. Remember.</Text>
      </View>
      <View style={screenStyles.welcomeActions}>
        <PrimaryButton label="Get Started" onPress={() => router.replace('/(tabs)')} />
        <Pressable onPress={() => router.replace('/(tabs)')} style={screenStyles.signInButton}>
          <Text style={screenStyles.signInText}>Sign In</Text>
        </Pressable>
      </View>
      <View pointerEvents="none" style={screenStyles.welcomeWaveA} />
      <View pointerEvents="none" style={screenStyles.welcomeWaveB} />
    </View>
  );
}

const ObservedTaskRow = withObservables(['task'], ({ task }: { task: Task }) => ({
  task,
}))(({ task }: { task: Task }) => (
  <Pressable
    onPress={() => task.toggle()}
    onLongPress={() => task.remove()}
    style={screenStyles.taskRow}
  >
    <View style={[screenStyles.taskCheck, task.isDone && screenStyles.taskCheckDone]}>
      {task.isDone ? <Icon name="check" size={14} color={colors.surface} /> : null}
    </View>
    <Text numberOfLines={1} style={[screenStyles.taskText, task.isDone && screenStyles.taskTextDone]}>
      {task.title}
    </Text>
    <Text style={screenStyles.taskHint}>hold to delete</Text>
  </Pressable>
));

const ObservedTaskList = withObservables([], ({ database }: { database: ReturnType<typeof useDatabase> }) => ({
  tasks: taskController.observeTasks(database),
}))(({ tasks }: { tasks: Task[] }) => (
  <View style={screenStyles.taskList}>
    {tasks.length ? tasks.map((task) => <ObservedTaskRow key={task.id} task={task} />) : (
      <Text style={screenStyles.emptyTasks}>Your tasks will show up here.</Text>
    )}
  </View>
));

function QuickTasks() {
  const database = useDatabase();
  const [title, setTitle] = useState('');
  const [error, setError] = useState('');

  const addTask = async () => {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) return;

    try {
      await taskController.createTask(database, trimmedTitle);
      setTitle('');
      setError('');
    } catch (cause) {
      console.error('Unable to create task:', cause);
      setError('Could not save this task. Please try again.');
    }
  };

  return (
    <View style={screenStyles.quickTasks}>
      <SectionHeading title="Quick tasks" />
      <View style={screenStyles.taskInputRow}>
        <TextInput
          value={title}
          onChangeText={setTitle}
          onSubmitEditing={addTask}
          returnKeyType="done"
          placeholder="Add a task to remember..."
          placeholderTextColor={colors.faint}
          style={screenStyles.taskInput}
        />
        <Pressable accessibilityRole="button" onPress={addTask} style={screenStyles.taskAdd}>
          <Icon name="plus" color={colors.surface} />
        </Pressable>
      </View>
      {error ? <Text style={screenStyles.rowDescription}>{error}</Text> : null}
      <ObservedTaskList database={database} />
    </View>
  );
}

function openContent(id: string, type: 'note' | 'bookmark' = 'note') {
  router.push({ pathname: '/note', params: { id, type } });
}

function relativeTime(date: Date) {
  const elapsedMinutes = Math.max(0, Math.floor((Date.now() - date.getTime()) / 60_000));
  if (elapsedMinutes < 1) return 'Just now';
  if (elapsedMinutes < 60) return `${elapsedMinutes}m ago`;
  const elapsedHours = Math.floor(elapsedMinutes / 60);
  if (elapsedHours < 24) return `${elapsedHours}h ago`;
  const elapsedDays = Math.floor(elapsedHours / 24);
  return `${elapsedDays}d ago`;
}

function HomeScreenView({
  notes,
  bookmarks,
  tasks,
}: {
  notes: Note[];
  bookmarks: Bookmark[];
  tasks: Task[];
}) {
  const recentItems = [
    ...notes.map((note) => ({
      id: note.id,
      type: 'note' as const,
      title: note.title,
      description: note.content || note.category,
      updatedAt: note.updatedAt,
      icon: '📝',
      tint: '#FFF0DB',
    })),
    ...bookmarks.map((bookmark) => ({
      id: bookmark.id,
      type: 'bookmark' as const,
      title: bookmark.title,
      description: bookmark.url,
      updatedAt: bookmark.updatedAt,
      icon: '🔖',
      tint: '#EEE8FF',
    })),
  ].sort((first, second) => second.updatedAt.getTime() - first.updatedAt.getTime()).slice(0, 3);

  return (
    <Page contentStyle={screenStyles.homeContent}>
      <Header
        right={
          <>
            <IconButton name="search" onPress={() => router.push('/(tabs)/search')} />
            <IconButton name="bell" onPress={() => router.push('/(tabs)/settings')} />
          </>
        }
      />
      <View style={screenStyles.greeting}>
        <Pressable onPress={() => router.push('/menu')} style={screenStyles.menuButton}>
          <Icon name="menu" size={19} />
        </Pressable>
        <View>
          <Text style={screenStyles.greetingTitle}>Your Second Brain</Text>
          <Text style={screenStyles.greetingSub}>Your knowledge hub</Text>
        </View>
      </View>
      <View style={screenStyles.statsCard}>
        <Stat icon="▤" value={String(notes.length)} label="Notes" tint="#EEE8FF" />
        <View style={screenStyles.statDivider} />
        <Stat icon="▮" value={String(bookmarks.length)} label="Bookmarks" tint="#EEE8FF" />
        <View style={screenStyles.statDivider} />
        <Stat icon="✓" value={String(tasks.length)} label="Tasks" tint="#FFF0DB" />
      </View>
      <SectionHeading
        title="Recent Activity"
        action="See all →"
        onAction={() => router.push('/(tabs)/notes')}
      />
      <View style={screenStyles.activityCard}>
        {recentItems.length ? recentItems.map((item) => (
          <ActivityRow
            key={`${item.type}:${item.id}`}
            title={item.title}
            description={item.description}
            time={relativeTime(item.updatedAt)}
            icon={item.icon}
            tint={item.tint}
            onPress={() => openContent(item.id, item.type)}
          />
        )) : <Text style={screenStyles.emptyTasks}>Your recent notes and bookmarks will appear here.</Text>}
      </View>
      <Pressable style={screenStyles.graphBanner} onPress={() => router.push('/knowledge-graph')}>
        <View style={screenStyles.graphBannerIcon}><Icon name="graph" color={colors.purple} /></View>
        <View style={screenStyles.graphBannerCopy}>
          <Text style={screenStyles.graphBannerTitle}>Explore your knowledge graph</Text>
          <Text style={screenStyles.graphBannerText}>Open your saved notes</Text>
        </View>
        <Text style={screenStyles.graphArrow}>›</Text>
      </Pressable>
      <QuickTasks />
      <Pressable accessibilityRole="button" onPress={() => router.push('/create')} style={screenStyles.fab}>
        <Icon name="plus" size={28} color={colors.surface} />
      </Pressable>
    </Page>
  );
}

const ObservedHomeScreen = withObservables(
  [],
  ({ database }: { database: Database }) => ({
    notes: contentController.observeNotes(database),
    bookmarks: contentController.observeBookmarks(database),
    tasks: taskController.observeTasks(database),
  }),
)(HomeScreenView);

export function HomeScreen() {
  const database = useDatabase();
  return <ObservedHomeScreen database={database} />;
}

function Stat({ icon, value, label, tint }: { icon: string; value: string; label: string; tint: string }) {
  return (
    <View style={screenStyles.statItem}>
      <View style={[screenStyles.statIcon, { backgroundColor: tint }]}>
        <Text style={screenStyles.statGlyph}>{icon}</Text>
      </View>
      <Text style={screenStyles.statValue}>{value}</Text>
      <Text style={screenStyles.statLabel}>{label}</Text>
    </View>
  );
}

function NotesScreenView({ notes }: { notes: Note[] }) {
  const [filter, setFilter] = useState('All');
  const categories = ['All', ...new Set(notes.map((note) => note.category).filter(Boolean))];
  const visibleNotes = filter === 'All' ? notes : notes.filter((note) => note.category === filter);

  return (
    <Page>
      <Header
        title="Notes"
        right={
          <>
            <IconButton name="search" onPress={() => router.push('/(tabs)/search')} />
            <IconButton name="filter" onPress={() => setFilter(filter === 'All' ? categories[1] ?? 'All' : 'All')} />
          </>
        }
      />
      <HorizontalChips options={categories} selected={filter} onSelect={setFilter} />
      <View style={screenStyles.listCard}>
        {visibleNotes.length ? visibleNotes.map((note) => (
          <Pressable key={note.id} onPress={() => openContent(note.id)} style={screenStyles.noteListRow}>
            <View style={screenStyles.noteListCopy}>
              <Text style={screenStyles.rowTitle}>{note.title}</Text>
              <Text numberOfLines={1} style={screenStyles.rowDescription}>{note.content || note.category}</Text>
              <Text style={screenStyles.rowTime}>{relativeTime(note.updatedAt)}</Text>
            </View>
            {note.isPinned ? <Text style={screenStyles.pin}>•</Text> : null}
            <Icon name="more" size={20} color={colors.faint} />
          </Pressable>
        )) : <Text style={screenStyles.emptyTasks}>{notes.length ? 'No notes in this category.' : 'No notes yet. Create one to get started.'}</Text>}
      </View>
      <Pressable accessibilityRole="button" onPress={() => router.push('/create')} style={screenStyles.fab}>
        <Icon name="plus" size={28} color={colors.surface} />
      </Pressable>
    </Page>
  );
}

const ObservedNotesScreen = withObservables(
  [],
  ({ database }: { database: Database }) => ({
    notes: contentController.observeNotes(database),
  }),
)(NotesScreenView);

export function NotesScreen() {
  const database = useDatabase();
  return <ObservedNotesScreen database={database} />;
}

function BookmarksScreenView({ bookmarks }: { bookmarks: Bookmark[] }) {
  const [filter, setFilter] = useState('All');
  const categories = ['All', ...new Set(bookmarks.map((item) => item.category).filter(Boolean))];
  const visibleBookmarks = filter === 'All' ? bookmarks : bookmarks.filter((item) => item.category === filter);

  return (
    <Page>
      <Header
        title="Bookmarks"
        right={
          <>
            <IconButton name="search" onPress={() => router.push('/(tabs)/search')} />
            <IconButton name="filter" onPress={() => setFilter(filter === 'All' ? categories[1] ?? 'All' : 'All')} />
          </>
        }
      />
      <HorizontalChips options={categories} selected={filter} onSelect={setFilter} />
      <View style={screenStyles.bookmarkList}>
        {visibleBookmarks.length ? visibleBookmarks.map((item) => (
          <Pressable key={item.id} onPress={() => openContent(item.id, 'bookmark')} style={screenStyles.bookmarkRow}>
            <View style={[screenStyles.bookmarkThumb, { backgroundColor: '#EEE8FF' }]}>
              <Text style={screenStyles.bookmarkEmoji}>🔖</Text>
            </View>
            <View style={screenStyles.bookmarkCopy}>
              <Text style={screenStyles.rowTitle}>{item.title}</Text>
              <Text style={screenStyles.rowDescription}>{item.url}</Text>
            </View>
            <Icon name="more" size={20} color={colors.faint} />
          </Pressable>
        )) : <Text style={screenStyles.emptyTasks}>{bookmarks.length ? 'No bookmarks in this category.' : 'No bookmarks yet. Save a link to get started.'}</Text>}
      </View>
      <Pressable accessibilityRole="button" onPress={() => router.push('/create')} style={screenStyles.fab}>
        <Icon name="plus" size={28} color={colors.surface} />
      </Pressable>
    </Page>
  );
}

const ObservedBookmarksScreen = withObservables(
  [],
  ({ database }: { database: Database }) => ({
    bookmarks: contentController.observeBookmarks(database),
  }),
)(BookmarksScreenView);

export function BookmarksScreen() {
  const database = useDatabase();
  return <ObservedBookmarksScreen database={database} />;
}

function SearchScreenView({
  notes,
  bookmarks,
}: {
  notes: Note[];
  bookmarks: Bookmark[];
}) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('Notes');
  const normalizedQuery = query.trim().toLowerCase();
  const matches = normalizedQuery
    ? filter === 'Notes'
      ? notes.filter((note) => `${note.title} ${note.content} ${note.category}`.toLowerCase().includes(normalizedQuery))
        .map((note) => ({ id: note.id, type: 'note' as const, title: note.title }))
      : bookmarks.filter((bookmark) => `${bookmark.title} ${bookmark.url} ${bookmark.category}`.toLowerCase().includes(normalizedQuery))
        .map((bookmark) => ({ id: bookmark.id, type: 'bookmark' as const, title: bookmark.title }))
    : [];

  return (
    <Page>
      <PageTitle title="Search Everything" />
      <View style={screenStyles.searchBox}>
        <Icon name="search" size={19} color={colors.muted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search notes, bookmarks..."
          placeholderTextColor={colors.muted}
          returnKeyType="search"
          style={screenStyles.searchInput}
        />
        {query ? (
          <Pressable onPress={() => setQuery('')}><Icon name="close" size={20} color={colors.muted} /></Pressable>
        ) : null}
      </View>
      <HorizontalChips options={['Notes', 'Bookmarks']} selected={filter} onSelect={setFilter} />
      {query ? (
        <View style={screenStyles.searchResults}>
          <SectionHeading title={matches.length ? 'Results' : 'No results'} />
          {matches.map((item) => (
            <Pressable
              key={`${item.type}:${item.id}`}
              onPress={() => openContent(item.id, item.type)}
              style={screenStyles.searchResultRow}
            >
              <Text style={screenStyles.rowTitle}>{item.title}</Text>
              <Icon name="back" size={18} color={colors.faint} />
            </Pressable>
          ))}
        </View>
      ) : (
        <>
          <SectionHeading title="Search your saved content" />
          <Text style={screenStyles.rowDescription}>Find matching notes and bookmarks by title, content, category, or URL.</Text>
        </>
      )}
    </Page>
  );
}

const ObservedSearchScreen = withObservables(
  [],
  ({ database }: { database: Database }) => ({
    notes: contentController.observeNotes(database),
    bookmarks: contentController.observeBookmarks(database),
  }),
)(SearchScreenView);

export function SearchScreen() {
  const database = useDatabase();
  return <ObservedSearchScreen database={database} />;
}

export function SettingsScreen() {
  const rows = [
    { icon: '▤', title: 'Data location', detail: 'Stored on this device' },
    { icon: '◐', title: 'Appearance', detail: 'System' },
    { icon: '♧', title: 'Notifications', detail: '' },
    { icon: '▤', title: 'Data & Storage', detail: '' },
    { icon: '↓', title: 'Export Data', detail: '' },
    { icon: '↑', title: 'Import Data', detail: '' },
    { icon: 'ⓘ', title: 'About Second Brain', detail: 'Version 1.0.0' },
    { icon: '?', title: 'Help & Support', detail: '' },
  ];

  return (
    <Page>
      <Header title="Settings" />
      <Pressable style={screenStyles.profileCard}>
        <View style={screenStyles.avatar}><Text style={screenStyles.avatarText}>🧠</Text></View>
        <View style={screenStyles.profileCopy}>
          <Text style={screenStyles.profileName}>On-device profile</Text>
          <Text style={screenStyles.rowDescription}>No account connected</Text>
        </View>
        <Text style={screenStyles.chevron}>›</Text>
      </Pressable>
      <View style={screenStyles.settingsList}>
        {rows.map((row) => (
          <Pressable key={row.title} style={screenStyles.settingRow}>
            <Text style={screenStyles.settingIcon}>{row.icon}</Text>
            <Text style={screenStyles.settingTitle}>{row.title}</Text>
            {row.detail ? <Text style={screenStyles.settingDetail}>{row.detail}</Text> : null}
            {row.title === 'Notifications' ? <View style={screenStyles.toggle}><View style={screenStyles.toggleKnob} /></View> : null}
            <Text style={screenStyles.chevron}>›</Text>
          </Pressable>
        ))}
      </View>
      <Pressable onPress={() => router.replace('/')} style={screenStyles.logoutRow}>
        <Icon name="logout" size={18} color={colors.muted} />
        <Text style={screenStyles.logoutText}>Log Out</Text>
      </Pressable>
    </Page>
  );
}

function KnowledgeGraphView({ notes }: { notes: Note[] }) {
  const graphSlots = [
    { left: '51%', top: 26 },
    { right: '2%', top: 133 },
    { left: '50%', top: 154 },
    { left: '5%', top: 167 },
    { left: '50%', top: 286 },
  ];
  const graphTints = ['#EEE8FF', '#E8F3FF', '#F6E8D6', '#F0E9FF', '#E9E5FF'];

  return (
    <Page contentStyle={screenStyles.graphPage}>
      <Header title="Knowledge Graph" onBack={() => router.back()} />
      <Text style={screenStyles.graphDescription}>Your latest notes. Tap a node to open it.</Text>
      <View style={screenStyles.graphCanvas}>
        {notes.slice(0, graphSlots.length).map((note, index) => (
          <GraphNode
            key={note.id}
            note={note}
            style={graphSlots[index]}
            tint={graphTints[index]}
            onPress={() => openContent(note.id)}
          />
        ))}
        {!notes.length ? <Text style={screenStyles.emptyTasks}>Create notes to see them here.</Text> : null}
      </View>
      {notes.length > graphSlots.length ? (
        <Text style={screenStyles.graphDescription}>Showing the {graphSlots.length} latest notes above.</Text>
      ) : null}
      <SectionHeading
        title="Saved notes"
        action="See all →"
        onAction={() => router.push('/(tabs)/notes')}
      />
    </Page>
  );
}

const ObservedKnowledgeGraph = withObservables(
  [],
  ({ database }: { database: Database }) => ({
    notes: contentController.observeNotes(database),
  }),
)(KnowledgeGraphView);

export function KnowledgeGraphScreen() {
  const database = useDatabase();
  return <ObservedKnowledgeGraph database={database} />;
}

function GraphNode({
  note,
  style,
  tint,
  onPress,
}: {
  note: Note;
  style: object;
  tint: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={[screenStyles.graphNode, style, { backgroundColor: tint }]}
    >
      <Text numberOfLines={2} style={screenStyles.graphNodeText}>{note.title}</Text>
      <Text numberOfLines={1} style={screenStyles.graphNodeCategory}>{note.category}</Text>
    </Pressable>
  );
}

function NoteDetailView({ note, database }: { note: Note; database: Database }) {
  const [title, setTitle] = useState(note.title);
  const [content, setContent] = useState(note.content);
  const [category, setCategory] = useState(note.category);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!title.trim()) {
      setError('A note title is required.');
      return;
    }

    setSaving(true);
    try {
      await contentController.updateNote(database, note, { title, content, category });
      setError('');
    } catch (cause) {
      console.error('Unable to update note:', cause);
      setError('Could not save your changes. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    try {
      await contentController.deleteNote(database, note);
      router.back();
    } catch (cause) {
      console.error('Unable to delete note:', cause);
      setError('Could not delete this note. Please try again.');
    }
  };

  const togglePin = async () => {
    try {
      await contentController.toggleNotePin(database, note);
    } catch (cause) {
      console.error('Unable to update note pin:', cause);
      setError('Could not update the pinned state. Please try again.');
    }
  };

  return (
    <Page>
      <Header title="Note" onBack={() => router.back()} />
      <TextInput
        accessibilityLabel="Note title"
        value={title}
        onChangeText={setTitle}
        placeholder="Give it a title"
        placeholderTextColor={colors.faint}
        style={screenStyles.detailTitleInput}
      />
      <TextInput
        accessibilityLabel="Note category"
        value={category}
        onChangeText={setCategory}
        placeholder="Category"
        placeholderTextColor={colors.faint}
        style={screenStyles.categoryInput}
      />
      <TextInput
        accessibilityLabel="Note content"
        value={content}
        onChangeText={setContent}
        placeholder="Start writing..."
        placeholderTextColor={colors.faint}
        multiline
        textAlignVertical="top"
        style={screenStyles.detailContentInput}
      />
      <Pressable onPress={() => void togglePin()} style={screenStyles.pinAction}>
        <Text style={screenStyles.pinActionText}>{note.isPinned ? 'Unpin note' : 'Pin note'}</Text>
      </Pressable>
      {error ? <Text style={screenStyles.formError}>{error}</Text> : null}
      <PrimaryButton
        label={saving ? 'Saving...' : 'Save changes'}
        onPress={() => void save()}
      />
      <Pressable onPress={() => void remove()} style={screenStyles.cancelButton}>
        <Text style={screenStyles.deleteText}>Delete note</Text>
      </Pressable>
    </Page>
  );
}

function BookmarkDetailView({
  bookmark,
  database,
}: {
  bookmark: Bookmark;
  database: Database;
}) {
  const [error, setError] = useState('');

  const remove = async () => {
    try {
      await contentController.deleteBookmark(database, bookmark);
      router.back();
    } catch (cause) {
      console.error('Unable to delete bookmark:', cause);
      setError('Could not remove this bookmark. Please try again.');
    }
  };

  return (
    <Page>
      <Header title="Bookmark" onBack={() => router.back()} />
      <Text style={screenStyles.detailTitle}>{bookmark.title}</Text>
      <Chip label={bookmark.category} selected />
      <Text style={screenStyles.articleText}>{bookmark.url}</Text>
      {error ? <Text style={screenStyles.formError}>{error}</Text> : null}
      <Pressable onPress={() => void remove()} style={screenStyles.cancelButton}>
        <Text style={screenStyles.deleteText}>Remove bookmark</Text>
      </Pressable>
    </Page>
  );
}

const ObservedNoteDetail = withObservables(
  ['id'],
  ({ id, database }: { id: string; database: Database }) => ({
    note: contentController.observeNote(database, id),
  }),
)(NoteDetailView);

const ObservedBookmarkDetail = withObservables(
  ['id'],
  ({ id, database }: { id: string; database: Database }) => ({
    bookmark: contentController.observeBookmark(database, id),
  }),
)(BookmarkDetailView);

export function NoteDetailScreen() {
  const { id, type } = useLocalSearchParams<{ id?: string; type?: string }>();
  const database = useDatabase();

  if (!id) {
    return (
      <Page>
        <Header title="Content not found" onBack={() => router.back()} />
        <Text style={screenStyles.emptyTasks}>Open a note or bookmark from your library.</Text>
      </Page>
    );
  }

  return type === 'bookmark'
    ? <ObservedBookmarkDetail id={id} database={database} />
    : <ObservedNoteDetail id={id} database={database} />;
}

export function CreateScreen() {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [type, setType] = useState('New Note');
  const [url, setUrl] = useState('');
  const [category, setCategory] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const database = useDatabase();

  const save = async () => {
    if (!title.trim()) {
      setError(type === 'Save Link' ? 'A bookmark title is required.' : 'A note title is required.');
      return;
    }

    setSaving(true);
    try {
      if (type === 'Save Link') {
        await contentController.createBookmark(database, { title, url, category });
      } else {
        await contentController.createNote(database, { title, content: body, category });
      }
      router.back();
    } catch (cause) {
      console.error('Unable to save content:', cause);
      setError(cause instanceof Error ? cause.message : 'Could not save. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Page contentStyle={screenStyles.createPage}>
      <Header title="Create New" onBack={() => router.back()} />
      <Text style={screenStyles.createSubtitle}>Capture something worth remembering.</Text>
      <View style={screenStyles.createOptions}>
        {[
          { title: 'New Note', subtitle: 'Write a note', icon: '📝' },
          { title: 'Save Link', subtitle: 'Add a bookmark', icon: '🔗' },
        ].map((option) => (
          <Pressable
            key={option.title}
            onPress={() => setType(option.title)}
            style={[screenStyles.createOption, type === option.title && screenStyles.createOptionSelected]}
          >
            <Text style={screenStyles.createOptionIcon}>{option.icon}</Text>
            <View>
              <Text style={screenStyles.createOptionTitle}>{option.title}</Text>
              <Text style={screenStyles.createOptionSubtitle}>{option.subtitle}</Text>
            </View>
          </Pressable>
        ))}
      </View>
      <TextInput
        value={title}
        onChangeText={setTitle}
        placeholder="Give it a title"
        placeholderTextColor={colors.faint}
        style={screenStyles.createTitleInput}
      />
      {type === 'Save Link' ? (
        <TextInput
          value={url}
          onChangeText={setUrl}
          placeholder="https://example.com"
          placeholderTextColor={colors.faint}
          autoCapitalize="none"
          keyboardType="url"
          style={screenStyles.createTitleInput}
        />
      ) : null}
      <TextInput
        value={category}
        onChangeText={setCategory}
        placeholder="Category (optional)"
        placeholderTextColor={colors.faint}
        style={screenStyles.createTitleInput}
      />
      {type === 'New Note' ? (
        <TextInput
          value={body}
          onChangeText={setBody}
          placeholder="Start writing..."
          placeholderTextColor={colors.faint}
          multiline
          textAlignVertical="top"
          style={screenStyles.createBodyInput}
        />
      ) : null}
      {error ? <Text style={screenStyles.formError}>{error}</Text> : null}
      <PrimaryButton
        label={saving ? 'Saving...' : type === 'Save Link' ? 'Save Bookmark' : 'Save Note'}
        onPress={() => void save()}
      />
      <Pressable onPress={() => router.back()} style={screenStyles.cancelButton}>
        <Text style={screenStyles.cancelText}>Cancel</Text>
      </Pressable>
    </Page>
  );
}

export function MenuScreen() {
  const items = [
    { label: 'Home', icon: 'home', path: '/(tabs)' },
    { label: 'Notes', icon: 'notes', path: '/(tabs)/notes' },
    { label: 'Bookmarks', icon: 'bookmarks', path: '/(tabs)/bookmarks' },
    { label: 'Search', icon: 'search', path: '/(tabs)/search' },
    { label: 'Knowledge Graph', icon: 'graph', path: '/knowledge-graph' },
    { label: 'Settings', icon: 'settings', path: '/(tabs)/settings' },
  ] as const;

  return (
    <View style={screenStyles.menuOverlay}>
      <Pressable onPress={() => router.back()} style={screenStyles.menuBackdrop} />
      <View style={screenStyles.menuDrawer}>
        <View style={screenStyles.menuBrand}>
          <Text style={screenStyles.menuLogo}>🧠</Text>
          <View>
            <Text style={screenStyles.menuBrandName}>Second Brain</Text>
            <Text style={screenStyles.menuVersion}>v1.0.0</Text>
          </View>
        </View>
        {items.map((item, index) => (
          <Pressable
            key={item.label}
            onPress={() => router.replace(item.path)}
            style={[screenStyles.menuItem, index === 0 && screenStyles.menuItemActive]}
          >
            <Icon name={item.icon} size={19} color={index === 0 ? colors.purple : colors.ink} />
            <Text style={[screenStyles.menuLabel, index === 0 && screenStyles.menuLabelActive]}>{item.label}</Text>
          </Pressable>
        ))}
        <View style={screenStyles.menuDivider} />
        <Pressable onPress={() => router.replace('/')} style={screenStyles.menuItem}>
          <Icon name="logout" size={18} color={colors.ink} />
          <Text style={screenStyles.menuLabel}>Log Out</Text>
        </Pressable>
      </View>
    </View>
  );
}

const screenStyles = StyleSheet.create({
  welcome: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 38,
    overflow: 'hidden',
  },
  welcomeGlow: {
    position: 'absolute',
    width: 400,
    height: 400,
    borderRadius: 200,
    top: -225,
    backgroundColor: '#F0EBFF',
  },
  welcomeMain: {
    alignItems: 'center',
    marginTop: -40,
  },
  logoCircle: {
    height: 112,
    width: 112,
    borderRadius: 56,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.lavender,
    marginBottom: 20,
  },
  logoEmoji: {
    fontSize: 56,
  },
  brandName: {
    color: colors.ink,
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: -0.8,
  },
  welcomeTagline: {
    color: colors.muted,
    fontSize: 14,
    marginTop: 10,
  },
  welcomeActions: {
    width: '100%',
    gap: 8,
    marginTop: 50,
    zIndex: 2,
  },
  signInButton: {
    alignItems: 'center',
    padding: 14,
  },
  signInText: {
    color: colors.purple,
    fontWeight: '700',
    fontSize: 13,
  },
  welcomeWaveA: {
    position: 'absolute',
    width: '150%',
    height: 140,
    bottom: -88,
    left: '-20%',
    borderRadius: 100,
    backgroundColor: '#F0E9FF',
    transform: [{ rotate: '-8deg' }],
  },
  welcomeWaveB: {
    position: 'absolute',
    width: '140%',
    height: 115,
    bottom: -84,
    right: '-20%',
    borderRadius: 100,
    backgroundColor: '#E6DCFF',
    transform: [{ rotate: '9deg' }],
  },
  pageTitle: {
    marginTop: 10,
    marginBottom: 18,
  },
  title: {
    color: colors.ink,
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
  subtitle: {
    color: colors.muted,
    fontSize: 13,
    marginTop: 5,
  },
  chipRow: {
    paddingVertical: 4,
    paddingBottom: 12,
  },
  greeting: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 20,
  },
  greetingTitle: {
    color: colors.ink,
    fontSize: 19,
    fontWeight: '800',
  },
  greetingSub: {
    color: colors.ink,
    fontSize: 12,
    marginTop: 3,
  },
  menuButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingVertical: 14,
    borderRadius: 18,
    backgroundColor: '#F0EBFF',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
  },
  statIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statGlyph: {
    color: colors.purple,
    fontSize: 17,
    fontWeight: '700',
  },
  statValue: {
    color: colors.ink,
    fontSize: 17,
    fontWeight: '800',
  },
  statLabel: {
    color: colors.muted,
    fontSize: 10,
  },
  statDivider: {
    height: 52,
    width: StyleSheet.hairlineWidth,
    backgroundColor: '#D9D0F1',
  },
  activityCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    paddingHorizontal: 12,
    shadowColor: '#211347',
    shadowOpacity: 0.045,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 1,
  },
  activityRow: {
    minHeight: 73,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    gap: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  activityIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activityEmoji: {
    fontSize: 19,
  },
  activityCopy: {
    flex: 1,
  },
  rowTitle: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: '700',
  },
  rowDescription: {
    color: colors.muted,
    fontSize: 11,
    marginTop: 4,
  },
  rowTime: {
    color: colors.muted,
    fontSize: 10,
    marginTop: 3,
  },
  graphBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 15,
    padding: 14,
    borderRadius: 15,
    backgroundColor: '#F0EBFF',
  },
  graphBannerIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  graphBannerCopy: {
    flex: 1,
    marginLeft: 11,
  },
  graphBannerTitle: {
    color: colors.ink,
    fontSize: 12,
    fontWeight: '700',
  },
  graphBannerText: {
    color: colors.muted,
    fontSize: 10,
    marginTop: 3,
  },
  graphArrow: {
    color: colors.purple,
    fontSize: 25,
    marginLeft: 5,
  },
  fab: {
    position: 'absolute',
    right: 24,
    bottom: 18,
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.purple,
    elevation: 5,
    shadowColor: colors.purple,
    shadowOpacity: 0.28,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
  },
  quickTasks: {
    marginTop: 4,
  },
  taskInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 6,
    paddingLeft: 13,
    borderRadius: 13,
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderWidth: 1,
  },
  taskInput: {
    flex: 1,
    color: colors.ink,
    fontSize: 12,
    paddingVertical: 8,
  },
  taskAdd: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.purple,
  },
  taskList: {
    marginTop: 8,
  },
  taskRow: {
    minHeight: 43,
    alignItems: 'center',
    flexDirection: 'row',
    paddingVertical: 7,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
    gap: 10,
  },
  taskCheck: {
    height: 19,
    width: 19,
    borderRadius: 6,
    borderColor: '#C8C4D5',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  taskCheckDone: {
    backgroundColor: colors.purple,
    borderColor: colors.purple,
  },
  taskText: {
    flex: 1,
    fontSize: 12,
    color: colors.ink,
  },
  taskTextDone: {
    color: colors.muted,
    textDecorationLine: 'line-through',
  },
  taskHint: {
    color: colors.faint,
    fontSize: 9,
  },
  emptyTasks: {
    color: colors.muted,
    fontSize: 11,
    paddingVertical: 12,
  },
  homeContent: {
    paddingTop: 2,
    paddingBottom: 90,
  },
  listCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    paddingLeft: 14,
    paddingRight: 13,
    marginTop: 3,
  },
  noteListRow: {
    minHeight: 79,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    borderBottomColor: colors.line,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  noteListCopy: {
    flex: 1,
  },
  pin: {
    color: colors.purple,
    fontSize: 22,
    fontWeight: '900',
  },
  bookmarkList: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    paddingHorizontal: 12,
    marginTop: 4,
  },
  bookmarkRow: {
    minHeight: 77,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  bookmarkThumb: {
    width: 48,
    height: 48,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bookmarkEmoji: {
    fontSize: 23,
  },
  bookmarkCopy: {
    flex: 1,
  },
  searchBox: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 13,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#E2DDF3',
    backgroundColor: colors.surface,
  },
  searchInput: {
    flex: 1,
    color: colors.ink,
    fontSize: 13,
    paddingVertical: 10,
  },
  searchResults: {
    marginTop: 6,
  },
  searchResultRow: {
    minHeight: 50,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  profileCard: {
    minHeight: 84,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 13,
    borderRadius: 16,
    backgroundColor: colors.surface,
    marginBottom: 17,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.purple,
  },
  avatarText: {
    color: colors.surface,
    fontSize: 23,
    fontWeight: '600',
  },
  profileCopy: {
    flex: 1,
    marginLeft: 12,
  },
  profileName: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: '700',
  },
  chevron: {
    color: colors.muted,
    fontSize: 23,
  },
  settingsList: {
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    borderRadius: 15,
  },
  settingRow: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderBottomColor: colors.line,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  settingIcon: {
    width: 22,
    color: colors.ink,
    textAlign: 'center',
    fontSize: 17,
  },
  settingTitle: {
    flex: 1,
    color: colors.ink,
    fontSize: 12,
    fontWeight: '600',
  },
  settingDetail: {
    color: colors.muted,
    fontSize: 10,
  },
  toggle: {
    width: 37,
    height: 22,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.purple,
  },
  toggleKnob: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.surface,
    alignSelf: 'flex-end',
    marginRight: 3,
  },
  logoutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 22,
    paddingHorizontal: 8,
    paddingVertical: 12,
  },
  logoutText: {
    color: colors.ink,
    fontSize: 12,
    fontWeight: '600',
  },
  graphPage: {
    flex: 1,
  },
  graphDescription: {
    color: colors.muted,
    fontSize: 12,
    marginBottom: 6,
  },
  graphCanvas: {
    height: 400,
    position: 'relative',
    overflow: 'hidden',
    marginHorizontal: -10,
  },
  graphNode: {
    position: 'absolute',
    width: 96,
    height: 82,
    borderRadius: 41,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ translateX: -48 }],
    paddingHorizontal: 5,
  },
  graphNodeText: {
    color: colors.ink,
    fontSize: 10,
    fontWeight: '600',
    textAlign: 'center',
  },
  graphNodeCategory: {
    color: colors.muted,
    fontSize: 8,
    marginTop: 3,
  },
  detailTitle: {
    color: colors.ink,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '800',
    letterSpacing: -0.5,
    marginBottom: 15,
  },
  detailTitleInput: {
    color: colors.ink,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '800',
    letterSpacing: -0.5,
    marginBottom: 12,
    paddingVertical: 4,
  },
  categoryInput: {
    alignSelf: 'flex-start',
    color: colors.purple,
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 14,
    minWidth: 120,
    paddingVertical: 4,
  },
  pinAction: {
    alignSelf: 'flex-start',
    paddingVertical: 10,
    marginBottom: 8,
  },
  pinActionText: {
    color: colors.purple,
    fontSize: 12,
    fontWeight: '700',
  },
  detailContentInput: {
    minHeight: 280,
    color: colors.ink,
    fontSize: 14,
    lineHeight: 22,
    padding: 14,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    marginBottom: 15,
  },
  formError: {
    color: '#B42318',
    fontSize: 12,
    marginBottom: 12,
  },
  deleteText: {
    color: '#B42318',
    fontSize: 12,
    fontWeight: '700',
  },
  articleText: {
    color: colors.ink,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 15,
  },
  createPage: {
    flexGrow: 1,
    paddingBottom: 18,
  },
  createSubtitle: {
    color: colors.muted,
    fontSize: 12,
    marginBottom: 16,
  },
  createOptions: {
    gap: 9,
    marginBottom: 16,
  },
  createOption: {
    minHeight: 62,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  createOptionSelected: {
    borderColor: '#D8CCFF',
    backgroundColor: '#FCFAFF',
  },
  createOptionIcon: {
    width: 38,
    height: 38,
    textAlign: 'center',
    textAlignVertical: 'center',
    overflow: 'hidden',
    borderRadius: 12,
    fontSize: 19,
    backgroundColor: colors.lavender,
  },
  createOptionTitle: {
    color: colors.ink,
    fontSize: 12,
    fontWeight: '700',
  },
  createOptionSubtitle: {
    color: colors.muted,
    fontSize: 10,
    marginTop: 3,
  },
  createTitleInput: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: '700',
    padding: 14,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    marginBottom: 10,
  },
  createBodyInput: {
    minHeight: 120,
    color: colors.ink,
    fontSize: 12,
    padding: 14,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    marginBottom: 15,
  },
  cancelButton: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 5,
  },
  cancelText: {
    color: colors.purple,
    fontSize: 12,
    fontWeight: '700',
  },
  menuOverlay: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'rgba(24, 19, 40, 0.35)',
  },
  menuBackdrop: {
    flex: 1,
  },
  menuDrawer: {
    width: '82%',
    maxWidth: 340,
    backgroundColor: colors.surface,
    paddingHorizontal: 17,
    paddingTop: 56,
  },
  menuBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingBottom: 24,
  },
  menuLogo: {
    fontSize: 36,
  },
  menuBrandName: {
    color: colors.ink,
    fontSize: 16,
    fontWeight: '800',
  },
  menuVersion: {
    color: colors.muted,
    fontSize: 10,
    marginTop: 3,
  },
  menuItem: {
    minHeight: 43,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 10,
    borderRadius: 10,
    marginBottom: 3,
  },
  menuItemActive: {
    backgroundColor: '#F0EBFF',
  },
  menuLabel: {
    color: colors.ink,
    fontSize: 12,
    fontWeight: '600',
  },
  menuLabelActive: {
    color: colors.purple,
  },
  menuDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.line,
    marginVertical: 14,
  },
});
