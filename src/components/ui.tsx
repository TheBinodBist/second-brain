import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

export const colors = {
  background: '#FBFAFF',
  surface: '#FFFFFF',
  purple: '#6538F5',
  purpleDark: '#4F29D8',
  lavender: '#F1ECFF',
  lavenderStrong: '#E8DEFF',
  ink: '#1C1B2A',
  muted: '#79778B',
  faint: '#A7A4B5',
  line: '#ECEAF3',
  green: '#34B879',
  orange: '#F2A64A',
  blue: '#4AA8E8',
};

const iconGlyphs: Record<string, string> = {
  home: '⌂',
  notes: '▤',
  bookmarks: '▮',
  search: '⌕',
  settings: '⚙',
  menu: '☰',
  bell: '♧',
  back: '‹',
  more: '⋮',
  share: '↗',
  filter: '☷',
  plus: '+',
  close: '×',
  graph: '⌘',
  download: '↓',
  upload: '↑',
  help: '?',
  logout: '↪',
  user: '●',
  check: '✓',
};

export function Icon({
  name,
  size = 22,
  color = colors.ink,
}: {
  name: keyof typeof iconGlyphs;
  size?: number;
  color?: string;
}) {
  return (
    <Text style={{ color, fontSize: size, lineHeight: size + 2, fontWeight: '600' }}>
      {iconGlyphs[name]}
    </Text>
  );
}

export function Page({
  children,
  scroll = true,
  contentStyle,
}: {
  children: ReactNode;
  scroll?: boolean;
  contentStyle?: object;
}) {
  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      {scroll ? (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.pageContent, contentStyle]}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.pageContent, styles.flex, contentStyle]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

export function IconButton({
  name,
  onPress,
  color = colors.ink,
}: {
  name: keyof typeof iconGlyphs;
  onPress: () => void;
  color?: string;
}) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.iconButton}>
      <Icon name={name} color={color} />
    </Pressable>
  );
}

export function Header({
  title,
  onBack,
  right,
}: {
  title?: string;
  onBack?: () => void;
  right?: ReactNode;
}) {
  return (
    <View style={styles.header}>
      {onBack ? (
        <IconButton name="back" onPress={onBack} />
      ) : (
        <View style={styles.headerSpacer} />
      )}
      {title ? <Text style={styles.headerTitle}>{title}</Text> : <View style={styles.headerSpacer} />}
      <View style={styles.headerRight}>{right}</View>
    </View>
  );
}

export function Chip({
  label,
  selected = false,
  onPress,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
}) {
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      onPress={onPress}
      style={[styles.chip, selected && styles.chipSelected]}
    >
      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text>
    </Pressable>
  );
}

export function SectionHeading({
  title,
  action,
  onAction,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.sectionHeading}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {action ? (
        <Pressable onPress={onAction} hitSlop={8}>
          <Text style={styles.linkText}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function PrimaryButton({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.primaryButton}>
      <Text style={styles.primaryButtonText}>{label}</Text>
    </Pressable>
  );
}

type TabBarProps = {
  state: {
    index: number;
    routes: { key: string; name: string }[];
  };
  navigateToTab: (routeKey: string) => void;
};

export function AppTabBar({ state, navigateToTab }: TabBarProps) {
  const insets = useSafeAreaInsets();
  const tabs: Record<string, { label: string; icon: keyof typeof iconGlyphs }> = {
    index: { label: 'Home', icon: 'home' },
    notes: { label: 'Notes', icon: 'notes' },
    bookmarks: { label: 'Bookmarks', icon: 'bookmarks' },
    search: { label: 'Search', icon: 'search' },
    settings: { label: 'Settings', icon: 'settings' },
  };

  return (
    <View style={[styles.tabBar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      {state.routes.map((route, index) => {
        const tab = tabs[route.name];
        if (!tab) return null;
        const focused = state.index === index;

        return (
          <Pressable
            accessibilityRole="button"
            accessibilityState={focused ? { selected: true } : {}}
            accessibilityLabel={tab.label}
            key={route.key}
            onPress={() => navigateToTab(route.key)}
            style={styles.tabItem}
          >
            <Icon name={tab.icon} size={20} color={focused ? colors.purple : colors.muted} />
            <Text style={[styles.tabLabel, focused && styles.tabLabelSelected]}>{tab.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  pageContent: {
    paddingHorizontal: 22,
    paddingTop: 10,
    paddingBottom: 28,
  },
  header: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  headerSpacer: {
    width: 40,
  },
  headerTitle: {
    color: colors.ink,
    fontSize: 17,
    fontWeight: '700',
  },
  headerRight: {
    minWidth: 40,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 8,
  },
  iconButton: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 19,
  },
  chip: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    marginRight: 8,
    borderRadius: 18,
    backgroundColor: '#F1EFF6',
  },
  chipSelected: {
    backgroundColor: colors.purple,
  },
  chipText: {
    color: colors.ink,
    fontSize: 12,
    fontWeight: '600',
  },
  chipTextSelected: {
    color: colors.surface,
  },
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 25,
    marginBottom: 12,
  },
  sectionTitle: {
    color: colors.ink,
    fontSize: 16,
    fontWeight: '700',
  },
  linkText: {
    color: colors.purple,
    fontSize: 12,
    fontWeight: '700',
  },
  primaryButton: {
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: colors.purple,
    paddingHorizontal: 22,
    shadowColor: colors.purple,
    shadowOpacity: 0.18,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 3,
  },
  primaryButtonText: {
    color: colors.surface,
    fontSize: 14,
    fontWeight: '700',
  },
  tabBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingTop: 8,
    paddingHorizontal: 4,
    borderTopColor: colors.line,
    borderTopWidth: StyleSheet.hairlineWidth,
    backgroundColor: colors.surface,
  },
  tabItem: {
    minWidth: 58,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1,
    paddingVertical: 2,
  },
  tabLabel: {
    color: colors.muted,
    fontSize: 9,
    fontWeight: '600',
  },
  tabLabelSelected: {
    color: colors.purple,
  },
});
