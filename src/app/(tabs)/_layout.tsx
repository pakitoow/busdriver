import { Tabs } from 'expo-router';

import { TabBar } from '@/components/navigation/tab-bar';
import { TabBarProvider } from '@/components/navigation/tab-bar-context';
import { Icon } from '@/components/ui';
import { UnreadProvider, useUnread } from '@/providers/unread-provider';

export default function TabsLayout() {
  return (
    <UnreadProvider>
      <TabBarProvider>
        <TabsNavigator />
      </TabBarProvider>
    </UnreadProvider>
  );
}

function TabsNavigator() {
  const unread = useUnread();

  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{ headerShown: false, animation: 'shift' }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Accueil',
          tabBarIcon: ({ color }) => <Icon name="home" color={color} />,
        }}
      />
      <Tabs.Screen
        name="planning"
        options={{
          title: 'Planning',
          tabBarIcon: ({ color }) => <Icon name="calendar" color={color} />,
        }}
      />
      <Tabs.Screen
        name="trajet"
        options={{
          title: 'Trajet',
          tabBarIcon: ({ color }) => <Icon name="navigation" color={color} />,
        }}
      />
      <Tabs.Screen
        name="messages"
        options={{
          title: 'Messages',
          tabBarBadge: unread.count > 0 ? unread.count : undefined,
          tabBarIcon: ({ color }) => <Icon name="message-square" color={color} />,
        }}
        // Opening the conversation reads the depot messages.
        listeners={{ focus: () => void unread.markAllRead() }}
      />
      <Tabs.Screen
        name="profil"
        options={{ title: 'Profil', tabBarIcon: ({ color }) => <Icon name="user" color={color} /> }}
      />
    </Tabs>
  );
}
