import { DatabaseProvider } from "@nozbe/watermelondb/react";
import { Stack } from "expo-router";
import { database } from "../infra/db";

export default function RootLayout() {
  return (
    <DatabaseProvider database={database}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="create" options={{ presentation: "modal" }} />
        <Stack.Screen name="menu" options={{ presentation: "modal" }} />
      </Stack>
    </DatabaseProvider>
  );
}
