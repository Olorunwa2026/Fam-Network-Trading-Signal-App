import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import { Platform } from "react-native";
import { api } from "./api";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function registerForPushNotifications() {
  if (!Device.isDevice) {
    console.warn("Push notifications require a physical device");
    return null;
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== "granted") {
    console.warn("Push notification permission not granted");
    return null;
  }

  const token = await Notifications.getExpoPushTokenAsync();
  console.log("Expo Push Token:", token.data);

  try {
    await api.registerFcmToken(token.data);
  } catch (err) {
    console.error("Failed to register FCM token:", err);
  }

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("trading-signals", {
      name: "Trading Signals",
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#1e40af",
    });
  }

  return token.data;
}

export function addNotificationListeners(
  onReceive: (notification: Notifications.Notification) => void,
  onInteraction: (notification: Notifications.Notification) => void
) {
  const receivedSubscription = Notifications.addNotificationReceivedListener(onReceive);
  const responseSubscription = Notifications.addNotificationResponseReceivedListener(onInteraction);

  return () => {
    receivedSubscription.remove();
    responseSubscription.remove();
  };
}
