import 'react-native-get-random-values';
import { Buffer } from 'buffer';
global.Buffer = global.Buffer || Buffer;

import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import CheckInScreen from './src/screens/CheckInScreen';
import ReflectionScreen from './src/screens/ReflectionScreen';
import HistoryScreen from './src/screens/HistoryScreen';
import BadgesScreen from './src/screens/BadgesScreen';
import { Colors } from './src/theme/colors';

const Tab = createBottomTabNavigator();

export default function App() {
  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={{
          headerShown: false,
          tabBarStyle: { backgroundColor: Colors.card, borderTopColor: Colors.border },
          tabBarActiveTintColor: Colors.accent,
          tabBarInactiveTintColor: Colors.textSecondary,
        }}
      >
        <Tab.Screen name="Check-In" component={CheckInScreen} />
        <Tab.Screen name="Reflection" component={ReflectionScreen} />
        <Tab.Screen name="History" component={HistoryScreen} />
        <Tab.Screen name="Badges" component={BadgesScreen} />
      </Tab.Navigator>
    </NavigationContainer>
  );
}
