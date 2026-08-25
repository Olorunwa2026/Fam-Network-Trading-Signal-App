import { useEffect } from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { AuthProvider, useAuth } from "./src/context/AuthContext";
import LoginScreen from "./src/screens/LoginScreen";
import RegisterScreen from "./src/screens/RegisterScreen";
import FeedScreen from "./src/screens/FeedScreen";
import SignalDetailScreen from "./src/screens/SignalDetailScreen";
import SettingsScreen from "./src/screens/SettingsScreen";
import { registerForPushNotifications, addNotificationListeners } from "./src/services/notifications";
import { connectSocket, disconnectSocket } from "./src/services/socket";
import { api } from "./src/services/api";
import { View, Text, ActivityIndicator } from "react-native";

const Stack = createNativeStackNavigator();

function AuthStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Register" component={RegisterScreen} />
    </Stack.Navigator>
  );
}

function AppStack() {
  const { user } = useAuth();

  useEffect(() => {
    registerForPushNotifications();

    if (api.isAuthenticated()) {
      const socket = connectSocket(api["accessToken"]!);

      const cleanup = addNotificationListeners(
        (notification) => {
          console.log("Notification received:", notification);
        },
        (notification) => {
          console.log("Notification tapped:", notification);
        }
      );

      return () => {
        cleanup();
        disconnectSocket();
      };
    }
  }, []);

  return (
    <Stack.Navigator>
      <Stack.Screen
        name="Feed"
        component={FeedScreen}
        options={{ title: "Signals", headerTitleStyle: { fontWeight: "700" } }}
      />
      <Stack.Screen
        name="SignalDetail"
        component={SignalDetailScreen}
        options={{ title: "Signal Detail", headerTitleStyle: { fontWeight: "700" } }}
      />
      <Stack.Screen
        name="Settings"
        component={SettingsScreen}
        options={{ title: "Settings", headerTitleStyle: { fontWeight: "700" } }}
      />
    </Stack.Navigator>
  );
}

function RootNavigator() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  return user ? <AppStack /> : <AuthStack />;
}

export default function App() {
  return (
    <AuthProvider>
      <NavigationContainer>
        <RootNavigator />
      </NavigationContainer>
    </AuthProvider>
  );
}
