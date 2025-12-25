import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import * as Notifications from 'expo-notifications';

import { useHabits } from './src/hooks/useHabits';
import { useHabitTracking } from './src/hooks/useHabitTracking';

import HabitsScreen from './src/components/screens/HabitsScreen';
import CalendarScreen from './src/components/screens/CalendarScreen';
import TrackingScreen from './src/components/screens/TrackingScreen';
import InsightsScreen from './src/components/screens/InsightsScreen';

const Tab = createBottomTabNavigator();

export default function App() {
    const { habits, addHabit, updateHabit, deleteHabit } = useHabits();
    const {
        progressByDate,
        toggleHabitForDate,
        saveDayNote,
        tracking,
        sessions,
        totalSeconds,
        selectHabitToTrack,
        startTimer,
        pauseTimer,
        stopAndSaveTimer,
        resumeLastTimer,
    } = useHabitTracking();

    // Set up notification handler
    useEffect(() => {
        Notifications.setNotificationHandler({
            handleNotification: async () => ({
                shouldShowAlert: true,
                shouldPlaySound: true,
                shouldSetBadge: false,
                shouldShowBanner: true,
                shouldShowList: true,
            }),
        });
    }, []);

    return (
        <SafeAreaProvider>
            <StatusBar style="auto" />
            <NavigationContainer>
                <Tab.Navigator
                    screenOptions={({ route }) => ({
                        headerShown: true,
                        tabBarIcon: ({ focused, color, size }) => {
                            let iconName: any = 'list';

                            if (route.name === 'Habits') {
                                iconName = focused ? 'list' : 'list-outline';
                            } else if (route.name === 'Calendar') {
                                iconName = focused ? 'calendar' : 'calendar-outline';
                            } else if (route.name === 'Track') {
                                iconName = focused ? 'timer' : 'timer-outline';
                            } else if (route.name === 'Insights') {
                                iconName = focused ? 'bar-chart' : 'bar-chart-outline';
                            }

                            return <Ionicons name={iconName} size={size} color={color} />;
                        },
                        tabBarActiveTintColor: '#18181b',
                        tabBarInactiveTintColor: 'gray',
                    })}
                >
                    <Tab.Screen name="Habits">
                        {() => (
                            <HabitsScreen
                                habits={habits}
                                addHabit={addHabit}
                                updateHabit={updateHabit}
                                deleteHabit={deleteHabit}
                                toggleHabitForDate={toggleHabitForDate}
                                progressByDate={progressByDate}
                            />
                        )}
                    </Tab.Screen>

                    <Tab.Screen name="Calendar">
                        {() => (
                            <CalendarScreen
                                habits={habits}
                                progressByDate={progressByDate}
                                toggleHabitForDate={toggleHabitForDate}
                                saveDayNote={saveDayNote}
                            />
                        )}
                    </Tab.Screen>

                    <Tab.Screen name="Track">
                        {() => (
                            <TrackingScreen
                                habits={habits}
                                tracking={tracking}
                                sessions={sessions}
                                totalSeconds={totalSeconds}
                                selectHabitToTrack={selectHabitToTrack}
                                startTimer={startTimer}
                                pauseTimer={pauseTimer}
                                stopAndSaveTimer={stopAndSaveTimer}
                                resumeLastTimer={resumeLastTimer}
                                toggleHabitForDate={toggleHabitForDate}
                            />
                        )}
                    </Tab.Screen>

                    <Tab.Screen name="Insights">
                        {() => (
                            <InsightsScreen
                                habits={habits}
                                progressByDate={progressByDate}
                                sessions={sessions}
                            />
                        )}
                    </Tab.Screen>

                </Tab.Navigator>
            </NavigationContainer>
        </SafeAreaProvider>
    );
}
