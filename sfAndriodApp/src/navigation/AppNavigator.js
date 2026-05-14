import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useAuth } from '../context/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import { View, ActivityIndicator } from 'react-native';

// Auth
import LoginScreen from '../screens/LoginScreen';

// Employee screens
import EmployeeDashboard      from '../screens/Employee/DashboardScreen';
import TaskListScreen         from '../screens/Employee/TaskListScreen';
import AttendanceReportScreen from '../screens/Employee/AttendanceReportScreen';
import LeaveReportScreen      from '../screens/Employee/LeaveReportScreen';
import ProfileScreen          from '../screens/Employee/ProfileScreen';

// Stack-only Employee screens (accessible from Profile)
import TaskReportScreen    from '../screens/Employee/TaskReportScreen';
import EmployeeInfoScreen  from '../screens/Employee/EmployeeInfoScreen';
import NotificationScreen  from '../screens/Employee/NotificationScreen';

// Admin
import AdminPlaceholderScreen from '../screens/Admin/AdminPlaceholderScreen';

const Stack = createStackNavigator();
const Tab   = createBottomTabNavigator();

/* ─────────────────── Employee Bottom Tabs ─────────────────── */
const EmployeeTabs = () => (
  <Tab.Navigator
    screenOptions={{
      tabBarActiveTintColor: '#4f46e5',
      tabBarInactiveTintColor: '#94a3b8',
      tabBarStyle: {
        height: 62,
        paddingBottom: 8,
        paddingTop: 6,
        borderTopWidth: 1,
        borderTopColor: '#f1f5f9',
        backgroundColor: '#fff',
      },
      tabBarLabelStyle: { fontSize: 10, fontWeight: '700' },
      headerStyle: { backgroundColor: '#fff', shadowColor: 'transparent', elevation: 0, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
      headerTitleStyle: { fontWeight: '800', color: '#1e293b', fontSize: 16 },
    }}
  >
    <Tab.Screen
      name="Dashboard"
      component={EmployeeDashboard}
      options={{
        title: 'Workforce',
        tabBarLabel: 'Home',
        headerShown: false,
        tabBarIcon: ({ color, size }) => <Ionicons name="grid-outline" color={color} size={size} />,
      }}
    />
    <Tab.Screen
      name="Tasks"
      component={TaskListScreen}
      options={{
        title: 'Daily Tasks',
        tabBarLabel: 'Tasks',
        tabBarIcon: ({ color, size }) => <Ionicons name="clipboard-outline" color={color} size={size} />,
      }}
    />
    <Tab.Screen
      name="Attendance"
      component={AttendanceReportScreen}
      options={{
        title: 'My Attendance',
        tabBarLabel: 'Attend.',
        tabBarIcon: ({ color, size }) => <Ionicons name="calendar-outline" color={color} size={size} />,
      }}
    />
    <Tab.Screen
      name="Leaves"
      component={LeaveReportScreen}
      options={{
        title: 'Leave Records',
        tabBarLabel: 'Leaves',
        tabBarIcon: ({ color, size }) => <Ionicons name="leaf-outline" color={color} size={size} />,
      }}
    />
    <Tab.Screen
      name="Profile"
      component={ProfileScreen}
      options={{
        title: 'Account',
        tabBarLabel: 'Profile',
        tabBarIcon: ({ color, size }) => <Ionicons name="person-outline" color={color} size={size} />,
      }}
    />
  </Tab.Navigator>
);

/* ─────────────────── Employee Stack (tabs + modal screens) ─────────────────── */
const EmployeeStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="EmployeeTabs" component={EmployeeTabs} />
    <Stack.Screen
      name="TaskReport"
      component={TaskReportScreen}
      options={{
        headerShown: true,
        title: 'Task History',
        headerStyle: { backgroundColor: '#fff', elevation: 0, shadowOpacity: 0, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
        headerTitleStyle: { fontWeight: '800', color: '#1e293b', fontSize: 16 },
        headerTintColor: '#4f46e5',
      }}
    />
    <Stack.Screen
      name="EmployeeInfo"
      component={EmployeeInfoScreen}
      options={{
        headerShown: true,
        title: 'My Profile',
        headerStyle: { backgroundColor: '#fff', elevation: 0, shadowOpacity: 0, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
        headerTitleStyle: { fontWeight: '800', color: '#1e293b', fontSize: 16 },
        headerTintColor: '#4f46e5',
      }}
    />
  </Stack.Navigator>
);

/* ─────────────────── Admin Stack ─────────────────── */
const AdminStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="AdminHome" component={AdminPlaceholderScreen} />
  </Stack.Navigator>
);

/* ─────────────────── Root Navigator ─────────────────── */
const AppNavigator = () => {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' }}>
        <ActivityIndicator size="large" color="#4f46e5" />
      </View>
    );
  }

  const isAdmin = user?.role === 'admin' || user?.role === 'Admin';

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {user ? (
          isAdmin ? (
            <Stack.Screen name="Admin" component={AdminStack} />
          ) : (
            <Stack.Screen name="Employee" component={EmployeeStack} />
          )
        ) : (
          <Stack.Screen name="Login" component={LoginScreen} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default AppNavigator;
