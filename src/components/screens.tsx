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
import { router } from 'expo-router';
import Task from '../infra/models/Task';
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

const notes = [
  {
    title: 'Python Best Practices',
    category: 'Programming',
    excerpt: 'Clean code, better performance...',
    updated: '2h ago',
    icon: '💻',
    tint: '#F6E8D6',
  },
  {
    title: 'Productivity Tips',
    category: 'Personal',
    excerpt: 'Small habits, big changes...',
    updated: '1d ago',
    icon: '🌱',
    tint: '#E8F4E9',
  },
  {
    title: 'Project Ideas',
    category: 'Ideas',
    excerpt: 'AI-powered learning app...',
    updated: '2d ago',
    icon: '✨',
    tint: '#EEE8FF',
  },
  {
    title: 'Travel Bucket List',
    category: 'Personal',
    excerpt: 'Japan, Iceland, New Zealand...',
    updated: '3d ago',
    icon: '🗺️',
    tint: '#E5F0F7',
  },
  {
    title: 'Book Summary: Atomic Habits',
    category: 'Reading',
    excerpt: 'Key takeaways and notes...',
    updated: '4d ago',
    icon: '📚',
    tint: '#F8E8E8',
  },
];

const bookmarks = [
  { title: 'React Native Best Practices', url: 'https://reactnative.dev', category: 'Tech', icon: '⚛️', tint: '#E4F4FB' },
  { title: 'The Future of AI', url: 'https://openai.com', category: 'Read Later', icon: '🤖', tint: '#E9EEFF' },
  { title: 'Design Systems Made Easy', url: 'https://www.figma.com', category: 'Design', icon: '🎨', tint: '#F5E9FF' },
  { title: 'Productivity Tools for Developers', url: 'https://notion.so', category: 'Read Later', icon: '🧰', tint: '#F4EEE5' },
];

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
  tasks: database.get<Task>('tasks').query(),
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

  const addTask = async () => {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) return;

    await database.write(async () => {
      await database.get<Task>('tasks').create((task) => {
        task.title = trimmedTitle;
        task.isDone = false;
      });
    });
    setTitle('');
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
      <ObservedTaskList database={database} />
    </View>
  );
}

export function HomeScreen() {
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
          <Text style={screenStyles.greetingTitle}>Hello, Alex 👋</Text>
          <Text style={screenStyles.greetingSub}>Your knowledge hub</Text>
        </View>
      </View>
      <View style={screenStyles.statsCard}>
        <Stat icon="▤" value="128" label="Notes" tint="#EEE8FF" />
        <View style={screenStyles.statDivider} />
        <Stat icon="▮" value="42" label="Bookmarks" tint="#EEE8FF" />
        <View style={screenStyles.statDivider} />
        <Stat icon="✦" value="12" label="Day Streak" tint="#FFF0DB" />
      </View>
      <SectionHeading
        title="Recent Activity"
        action="See all →"
        onAction={() => router.push('/(tabs)/notes')}
      />
      <View style={screenStyles.activityCard}>
        <ActivityRow
          title="Python Best Practices"
          description="Clean code, better performance..."
          time="2h ago"
          icon="📄"
          tint="#FFF0DB"
          onPress={() => router.push('/note')}
        />
        <ActivityRow
          title="Machine Learning Guide"
          description="Neural networks and more..."
          time="3h ago"
          icon="🔖"
          tint="#EEE8FF"
          onPress={() => router.push('/note')}
        />
        <ActivityRow
          title="Travel Bucket List"
          description="Japan, Iceland, New Zealand..."
          time="1d ago"
          icon="🗺️"
          tint="#E4F2FA"
          onPress={() => router.push('/note')}
        />
      </View>
      <Pressable style={screenStyles.graphBanner} onPress={() => router.push('/knowledge-graph')}>
        <View style={screenStyles.graphBannerIcon}><Icon name="graph" color={colors.purple} /></View>
        <View style={screenStyles.graphBannerCopy}>
          <Text style={screenStyles.graphBannerTitle}>Explore your knowledge graph</Text>
          <Text style={screenStyles.graphBannerText}>See how your ideas connect</Text>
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

export function NotesScreen() {
  const [filter, setFilter] = useState('All');
  const categories = ['All', 'Personal', 'Work', 'Ideas'];
  const visibleNotes = filter === 'All' ? notes : notes.filter((note) => note.category === filter);

  return (
    <Page>
      <Header
        title="Notes"
        right={
          <>
            <IconButton name="search" onPress={() => router.push('/(tabs)/search')} />
            <IconButton name="filter" onPress={() => setFilter(filter === 'All' ? 'Work' : 'All')} />
          </>
        }
      />
      <HorizontalChips options={categories} selected={filter} onSelect={setFilter} />
      <View style={screenStyles.listCard}>
        {visibleNotes.map((note, index) => (
          <Pressable key={note.title} onPress={() => router.push('/note')} style={screenStyles.noteListRow}>
            <View style={screenStyles.noteListCopy}>
              <Text style={screenStyles.rowTitle}>{note.title}</Text>
              <Text numberOfLines={1} style={screenStyles.rowDescription}>{note.excerpt}</Text>
              <Text style={screenStyles.rowTime}>{note.updated}</Text>
            </View>
            {index === 0 ? <Text style={screenStyles.pin}>•</Text> : null}
            {note.title === 'Travel Bucket List' ? (
              <View style={[screenStyles.smallPreview, { backgroundColor: note.tint }]}>
                <Text style={screenStyles.smallPreviewEmoji}>{note.icon}</Text>
              </View>
            ) : <Icon name="more" size={20} color={colors.faint} />}
          </Pressable>
        ))}
      </View>
      <Pressable accessibilityRole="button" onPress={() => router.push('/create')} style={screenStyles.fab}>
        <Icon name="plus" size={28} color={colors.surface} />
      </Pressable>
    </Page>
  );
}

export function BookmarksScreen() {
  const [filter, setFilter] = useState('All');
  const categories = ['All', 'Read Later', 'Tech', 'Design'];
  const visibleBookmarks = filter === 'All' ? bookmarks : bookmarks.filter((item) => item.category === filter);

  return (
    <Page>
      <Header
        title="Bookmarks"
        right={
          <>
            <IconButton name="search" onPress={() => router.push('/(tabs)/search')} />
            <IconButton name="filter" onPress={() => setFilter(filter === 'All' ? 'Tech' : 'All')} />
          </>
        }
      />
      <HorizontalChips options={categories} selected={filter} onSelect={setFilter} />
      <View style={screenStyles.bookmarkList}>
        {visibleBookmarks.map((item) => (
          <Pressable key={item.title} onPress={() => router.push('/note')} style={screenStyles.bookmarkRow}>
            <View style={[screenStyles.bookmarkThumb, { backgroundColor: item.tint }]}>
              <Text style={screenStyles.bookmarkEmoji}>{item.icon}</Text>
            </View>
            <View style={screenStyles.bookmarkCopy}>
              <Text style={screenStyles.rowTitle}>{item.title}</Text>
              <Text style={screenStyles.rowDescription}>{item.url}</Text>
            </View>
            <Icon name="more" size={20} color={colors.faint} />
          </Pressable>
        ))}
      </View>
      <Pressable accessibilityRole="button" onPress={() => router.push('/create')} style={screenStyles.fab}>
        <Icon name="plus" size={28} color={colors.surface} />
      </Pressable>
    </Page>
  );
}

export function SearchScreen() {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('Notes');
  const searchItems = [...notes.map((item) => item.title), ...bookmarks.map((item) => item.title)];
  const matches = query.trim()
    ? searchItems.filter((item) => item.toLowerCase().includes(query.trim().toLowerCase()))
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
      <HorizontalChips options={['Notes', 'Bookmarks', 'Tags']} selected={filter} onSelect={setFilter} />
      {query ? (
        <View style={screenStyles.searchResults}>
          <SectionHeading title={matches.length ? 'Results' : 'No results'} />
          {matches.map((item) => (
            <Pressable key={item} onPress={() => router.push('/note')} style={screenStyles.searchResultRow}>
              <Text style={screenStyles.rowTitle}>{item}</Text>
              <Icon name="back" size={18} color={colors.faint} />
            </Pressable>
          ))}
        </View>
      ) : (
        <>
          <SectionHeading title="Recent Searches" action="Clear all" />
          <View style={screenStyles.recentSearches}>
            {['python', 'productivity', 'design inspiration'].map((term) => (
              <Pressable key={term} onPress={() => setQuery(term)} style={screenStyles.recentSearchRow}>
                <Text style={screenStyles.clockIcon}>◷</Text>
                <Text style={screenStyles.recentSearchText}>{term}</Text>
              </Pressable>
            ))}
          </View>
          <SectionHeading title="Suggested topics" />
          <View style={screenStyles.topicGrid}>
            {['Learning', 'Ideas', 'Reading', 'Projects'].map((topic) => (
              <Pressable key={topic} onPress={() => setQuery(topic.toLowerCase())} style={screenStyles.topicCard}>
                <Text style={screenStyles.topicEmoji}>{topic === 'Learning' ? '🧠' : topic === 'Ideas' ? '✨' : topic === 'Reading' ? '📚' : '🚀'}</Text>
                <Text style={screenStyles.topicName}>{topic}</Text>
              </Pressable>
            ))}
          </View>
        </>
      )}
    </Page>
  );
}

export function SettingsScreen() {
  const rows = [
    { icon: '♧', title: 'Sync Status', detail: 'Up to date', green: true },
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
        <View style={screenStyles.avatar}><Text style={screenStyles.avatarText}>A</Text></View>
        <View style={screenStyles.profileCopy}>
          <Text style={screenStyles.profileName}>Alex Johnson</Text>
          <Text style={screenStyles.rowDescription}>alex@example.com</Text>
        </View>
        <Text style={screenStyles.chevron}>›</Text>
      </Pressable>
      <View style={screenStyles.settingsList}>
        {rows.map((row) => (
          <Pressable key={row.title} style={screenStyles.settingRow}>
            <Text style={screenStyles.settingIcon}>{row.icon}</Text>
            <Text style={screenStyles.settingTitle}>{row.title}</Text>
            {row.green ? <Text style={screenStyles.syncStatus}>● Up to date</Text> : null}
            {row.detail && !row.green ? <Text style={screenStyles.settingDetail}>{row.detail}</Text> : null}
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

export function KnowledgeGraphScreen() {
  return (
    <Page contentStyle={screenStyles.graphPage}>
      <Header title="Knowledge Graph" onBack={() => router.back()} />
      <Text style={screenStyles.graphDescription}>Ideas become more powerful when they connect.</Text>
      <View style={screenStyles.graphCanvas}>
        <View style={[screenStyles.graphLine, { left: '50%', top: 135, width: 110, transform: [{ rotate: '-31deg' }] }]} />
        <View style={[screenStyles.graphLine, { left: '42%', top: 183, width: 115, transform: [{ rotate: '29deg' }] }]} />
        <View style={[screenStyles.graphLine, { left: '50%', top: 230, width: 105, transform: [{ rotate: '90deg' }] }]} />
        <View style={[screenStyles.graphLine, { left: '24%', top: 168, width: 93, transform: [{ rotate: '-6deg' }] }]} />
        <GraphNode label="Machine\nLearning" style={{ left: '51%', top: 26 }} tint="#EEE8FF" />
        <GraphNode label="Data Science" style={{ right: '2%', top: 133 }} tint="#E8F3FF" />
        <GraphNode label="Python" style={{ left: '50%', top: 154 }} tint={colors.purple} current />
        <GraphNode label="Programming" style={{ left: '5%', top: 167 }} tint="#F0E9FF" />
        <GraphNode label="Web\nDevelopment" style={{ left: '50%', top: 286 }} tint="#E9E5FF" />
        <View style={screenStyles.graphLegend}>
          <Text style={screenStyles.legendCurrent}>●</Text><Text style={screenStyles.legendText}>Current Note</Text>
          <Text style={screenStyles.legendRelated}>●</Text><Text style={screenStyles.legendText}>Related Note</Text>
        </View>
      </View>
    </Page>
  );
}

function GraphNode({
  label,
  style,
  tint,
  current = false,
}: {
  label: string;
  style: object;
  tint: string;
  current?: boolean;
}) {
  return (
    <View style={[screenStyles.graphNode, style, { backgroundColor: tint }, current && screenStyles.graphNodeCurrent]}>
      <Text style={[screenStyles.graphNodeText, current && screenStyles.graphNodeTextCurrent]}>{label}</Text>
    </View>
  );
}

export function NoteDetailScreen() {
  const [checked, setChecked] = useState([true, true, false, false]);
  const checklist = [
    'Follow PEP 8 style guide',
    'Use meaningful variable names',
    'Write docstrings',
    'Keep functions small',
  ];

  return (
    <Page>
      <Header
        onBack={() => router.back()}
        right={
          <>
            <IconButton name="share" onPress={() => {}} />
            <IconButton name="more" onPress={() => {}} />
          </>
        }
      />
      <View style={screenStyles.detailTags}>
        <Chip label="Work" selected />
        <Chip label="Programming" />
      </View>
      <Text style={screenStyles.detailTitle}>Python Best Practices</Text>
      <View style={screenStyles.heroImage}>
        <Text style={screenStyles.heroEmoji}>💻</Text>
        <Text style={screenStyles.heroCaption}>PYTHON · CLEAN CODE</Text>
      </View>
      <Text style={screenStyles.articleText}>
        Here are some essential Python best practices to write clean, efficient and maintainable code:
      </Text>
      <View style={screenStyles.checklist}>
        {checklist.map((item, index) => (
          <Pressable
            key={item}
            onPress={() => setChecked((current) => current.map((value, i) => (i === index ? !value : value)))}
            style={screenStyles.checklistRow}
          >
            <View style={[screenStyles.checkbox, checked[index] && screenStyles.checkboxChecked]}>
              {checked[index] ? <Icon name="check" size={12} color={colors.surface} /> : null}
            </View>
            <Text style={screenStyles.checklistText}>{item}</Text>
          </Pressable>
        ))}
      </View>
      <View style={screenStyles.editorToolbar}>
        {['B', 'I', '☷', '☑', '◎', '↗'].map((tool) => (
          <Pressable key={tool} style={screenStyles.editorTool}><Text style={screenStyles.editorToolText}>{tool}</Text></Pressable>
        ))}
      </View>
    </Page>
  );
}

export function CreateScreen() {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [type, setType] = useState('New Note');

  return (
    <Page contentStyle={screenStyles.createPage}>
      <Header title="Create New" onBack={() => router.back()} />
      <Text style={screenStyles.createSubtitle}>Capture something worth remembering.</Text>
      <View style={screenStyles.createOptions}>
        {[
          { title: 'New Note', subtitle: 'Write a note', icon: '📝' },
          { title: 'Save Link', subtitle: 'Add a bookmark', icon: '🔗' },
          { title: 'Upload File', subtitle: 'Images, PDFs, more', icon: '📁' },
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
        placeholder={type === 'Save Link' ? 'Paste a link' : 'Give it a title'}
        placeholderTextColor={colors.faint}
        style={screenStyles.createTitleInput}
      />
      <TextInput
        value={body}
        onChangeText={setBody}
        placeholder="Start writing..."
        placeholderTextColor={colors.faint}
        multiline
        textAlignVertical="top"
        style={screenStyles.createBodyInput}
      />
      <PrimaryButton
        label={type === 'Save Link' ? 'Save Bookmark' : type === 'Upload File' ? 'Choose File' : 'Save Note'}
        onPress={() => router.back()}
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
  smallPreview: {
    width: 42,
    height: 42,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallPreviewEmoji: {
    fontSize: 22,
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
  recentSearches: {
    gap: 17,
    paddingTop: 5,
  },
  recentSearchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  clockIcon: {
    color: colors.muted,
    fontSize: 17,
  },
  recentSearchText: {
    color: colors.ink,
    fontSize: 13,
  },
  topicGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  topicCard: {
    width: '48%',
    minHeight: 88,
    padding: 14,
    borderRadius: 15,
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderWidth: 1,
  },
  topicEmoji: {
    fontSize: 22,
  },
  topicName: {
    color: colors.ink,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 8,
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
  syncStatus: {
    color: colors.green,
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
  graphLine: {
    position: 'absolute',
    height: 2,
    backgroundColor: '#D8CCFF',
    transformOrigin: 'left',
  },
  graphNode: {
    position: 'absolute',
    width: 83,
    height: 68,
    borderRadius: 35,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ translateX: -41 }],
  },
  graphNodeCurrent: {
    width: 69,
    height: 69,
    borderRadius: 35,
  },
  graphNodeText: {
    color: colors.ink,
    fontSize: 10,
    fontWeight: '600',
    textAlign: 'center',
  },
  graphNodeTextCurrent: {
    color: colors.surface,
    fontWeight: '800',
    fontSize: 12,
  },
  graphLegend: {
    position: 'absolute',
    left: 16,
    bottom: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendCurrent: {
    color: colors.purple,
    fontSize: 13,
  },
  legendRelated: {
    color: '#C2B2FF',
    fontSize: 17,
    marginLeft: 10,
  },
  legendText: {
    color: colors.muted,
    fontSize: 9,
  },
  detailTags: {
    flexDirection: 'row',
    marginLeft: -8,
    marginBottom: 9,
  },
  detailTitle: {
    color: colors.ink,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '800',
    letterSpacing: -0.5,
    marginBottom: 15,
  },
  heroImage: {
    height: 190,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: '#D8C8B2',
  },
  heroEmoji: {
    fontSize: 78,
  },
  heroCaption: {
    position: 'absolute',
    left: 13,
    bottom: 12,
    color: colors.surface,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  articleText: {
    color: colors.ink,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 15,
  },
  checklist: {
    marginTop: 12,
    gap: 11,
  },
  checklistRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  checkbox: {
    height: 17,
    width: 17,
    borderRadius: 5,
    borderColor: '#C9C4D7',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: colors.purple,
    borderColor: colors.purple,
  },
  checklistText: {
    color: colors.ink,
    fontSize: 12,
  },
  editorToolbar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 24,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
  },
  editorTool: {
    width: 36,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editorToolText: {
    color: colors.muted,
    fontSize: 15,
    fontWeight: '700',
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
